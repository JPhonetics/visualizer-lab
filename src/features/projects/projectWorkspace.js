import createUuid from "../../utils/createUuid.js"
import createEditorSession from "../editor/editorSession.js"
import { findTemplate } from "../templates/templateCatalog.js"
import { emptyProjectRecord, parseProjectRecord, PROJECTS_KEY, validName, validProjectNote, writeProjectRecord } from "./projectStorage.js"

// Owns persisted text and session replacement, independently of Sidebar collapse.
// Undo history stays in memory; opening/new work starts a fresh editor history.
export default function createProjectWorkspace({ getStorage = () => window.localStorage, delay = 300 } = {}) {
    let storage, raw = null, blocked = false, message = "Current Work is saved in this browser."
    let record = emptyProjectRecord()
    try {
        storage = getStorage()
        raw = storage.getItem(PROJECTS_KEY)
        record = parseProjectRecord(raw)
    } catch (error) {
        blocked = true
        message = `${error.message} Editing is still available, but saving is disabled.`
    }
    let session = createEditorSession(record.draft.sources)
    let timer, unsubscribe, connected = false
    const listeners = new Set()
    let snapshot = { ...record, message, error: blocked, pending: false, canRetry: !blocked, sessionRevision: 0 }
    const emit = (changes) => {
        snapshot = { ...snapshot, ...changes }
        for (const listener of listeners) listener()
    }
    function capture() {
        const sources = session.getSnapshot()
        const edited = ["html", "css", "javascript"].some(language => sources[language] !== record.draft.sources[language])
        record = { ...record, draft: { ...record.draft, sources,
            updatedAt: edited ? new Date().toISOString() : record.draft.updatedAt,
            autoSaved: edited ? true : record.draft.autoSaved,
        } }
    }
    function persist(next = record) {
        clearTimeout(timer)
        if (blocked) return false
        try {
            raw = writeProjectRecord(storage, raw, next)
            record = next
            emit({ ...record, error: false, pending: false, canRetry: true, message: "Current Work is saved in this browser." })
            return true
        } catch (error) {
            emit({ error: true, pending: true, message: `Not saved: ${error.message}` })
            return false
        }
    }
    function changed() {
        capture()
        clearTimeout(timer)
        if (blocked) return
        if (!snapshot.pending) emit({ pending: true, message: "Saving Current Work…" })
        timer = setTimeout(() => persist(), delay)
    }
    function bindSession() {
        unsubscribe?.()
        unsubscribe = session.subscribe(changed)
    }
    function replaceDraft(draft) {
        const next = { ...record, draft }
        // Never replace the editor until the new draft has been safely written.
        if (!persist(next)) return false
        session = createEditorSession(draft.sources)
        if (connected) bindSession()
        emit({ ...record, sessionRevision: snapshot.sessionRevision + 1 })
        return true
    }
    const api = {
        getSnapshot: () => snapshot,
        getSession: () => session,
        getDraftNote() {
            const { savedId, note } = record.draft
            return savedId ? record.saved.find(project => project.id === savedId)?.note : note
        },
        subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener) },
        connect() {
            connected = true
            bindSession()
            const flush = () => { if (snapshot.pending) { capture(); persist() } }
            const onVisibility = () => { if (document.visibilityState === "hidden") flush() }
            const onStorage = (event) => {
                if (event.key !== PROJECTS_KEY && event.key !== null) return
                try {
                    if (!storage || storage.getItem(PROJECTS_KEY) === raw) return
                    clearTimeout(timer)
                    blocked = true
                    emit({ error: true, canRetry: false, message: "Work changed in another tab. Saving is paused. Copy your current code before refreshing to load that version." })
                } catch {
                    clearTimeout(timer)
                    blocked = true
                    emit({ error: true, canRetry: false, message: "Browser storage is unavailable. Saving is paused; keep a copy of your code before leaving." })
                }
            }
            window.addEventListener("pagehide", flush)
            window.addEventListener("storage", onStorage)
            document.addEventListener("visibilitychange", onVisibility)
            return () => {
                flush()
                clearTimeout(timer)
                unsubscribe?.()
                connected = false
                window.removeEventListener("pagehide", flush)
                window.removeEventListener("storage", onStorage)
                document.removeEventListener("visibilitychange", onVisibility)
            }
        },
        renameDraft(name) {
            if (!validName(name)) return false
            capture()
            return persist({ ...record, draft: { ...record.draft, name: name.trim(), updatedAt: new Date().toISOString(), autoSaved: false } })
        },
        retry() { capture(); return persist() },
        save() {
            return record.draft.savedId ? api.saveChanges() : api.saveCopy()
        },
        saveCopy(name = record.draft.name) {
            if (!validName(name)) return false
            capture()
            try {
                const id = createUuid()
                if (!id) throw new Error("UUID generation is unavailable")
                const project = { name: name.trim(), sources: record.draft.sources, note: api.getDraftNote(), id, updatedAt: new Date().toISOString() }
                return persist({ ...record, draft: { ...record.draft, note: undefined, name: project.name, savedId: project.id, updatedAt: project.updatedAt, autoSaved: false }, saved: [project, ...record.saved] })
            } catch {
                emit({ error: true, canRetry: false, message: "Could not create a saved copy in this browser. Current Work remains available." })
                return false
            }
        },
        saveChanges() {
            capture()
            const id = record.draft.savedId
            if (!id || !record.saved.some(project => project.id === id)) return false
            const updatedAt = new Date().toISOString()
            const { name, sources } = record.draft
            return persist({
                ...record,
                draft: { ...record.draft, updatedAt, autoSaved: false },
                saved: record.saved.map(project => project.id === id ? { ...project, name, sources, updatedAt } : project),
            })
        },
        open(id) {
            const project = record.saved.find(item => item.id === id)
            return project ? replaceDraft({ name: project.name, savedId: project.id, updatedAt: project.updatedAt, sources: project.sources }) : false
        },
        loadTemplate(id) {
            const template = findTemplate(id)
            return template ? replaceDraft({ name: template.name, sources: { ...template.sources }, savedId: null, updatedAt: new Date().toISOString() }) : false
        },
        importProject(project) {
            return replaceDraft({ ...project, savedId: null, updatedAt: new Date().toISOString() })
        },
        newWork() { return replaceDraft(emptyProjectRecord().draft) },
        saveNote(id, note) {
            if (!validProjectNote(note) || !record.saved.some(project => project.id === id)) return false
            capture()
            return persist({ ...record, saved: record.saved.map(project =>
                project.id === id ? { ...project, note: note?.trim() ? note : undefined } : project,
            ) })
        },
        renameSaved(id, name) {
            if (!validName(name)) return false
            capture()
            const metadata = { name: name.trim(), updatedAt: new Date().toISOString() }
            return persist({ ...record,
                draft: record.draft.savedId === id ? { ...record.draft, ...metadata, autoSaved: false } : record.draft,
                saved: record.saved.map(project => project.id === id ? { ...project, ...metadata } : project),
            })
        },
        move(id, targetId) {
            const from = record.saved.findIndex(project => project.id === id)
            const to = record.saved.findIndex(project => project.id === targetId)
            if (from < 0 || to < 0 || from === to) return false
            capture()
            const saved = [...record.saved]
            const [project] = saved.splice(from, 1)
            saved.splice(to, 0, project)
            return persist({ ...record, saved })
        },
        remove(id) {
            return api.removeMany([id])
        },
        removeMany(ids) {
            const selected = new Set(ids)
            const saved = record.saved.filter(project => !selected.has(project.id))
            if (saved.length === record.saved.length) return false
            capture()
            return persist({ ...record,
                draft: selected.has(record.draft.savedId) ? { ...record.draft, savedId: null } : record.draft,
                saved,
            })
        },
    }
    return api
}
