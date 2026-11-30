import { useRef, useState, useSyncExternalStore } from "react"

import Button from "../../components/ui/Button.jsx"
import ProjectEditTime from "./ProjectEditTime.jsx"
import { downloadProjectFile, MAX_PROJECT_FILE_BYTES, parseProjectFile } from "./projectFile.js"
import ProjectIcon from "./ProjectIcon.jsx"
import ProjectName from "./ProjectName.jsx"
import SaveAsForm from "./SaveAsForm.jsx"
import SavedProjects from "./SavedProjects.jsx"

// Project edits use inline fields; destructive replacement still asks for confirmation.
export default function ProjectControls({ children, projects, search = "", onSearchChange, savedWorkExpanded = true, onToggleSavedWork }) {
    const state = useSyncExternalStore(projects.subscribe, projects.getSnapshot)
    const [savingAs, setSavingAs] = useState(null)
    const saveAsButton = useRef(null)
    const [reordering, setReordering] = useState(false)
    const savedHeading = useRef(null)
    const importInput = useRef(null)
    const [readingFile, setReadingFile] = useState(false)
    const [fileError, setFileError] = useState("")
    const saved = state.saved.filter(project => project.name.toLowerCase().includes(search.trim().toLowerCase()))
    const currentSavedIndex = state.saved.findIndex(project => project.id === state.draft.savedId)
    const confirmReplace = (prompt = "Replace Current Work?") => window.confirm(`${prompt} Use Save or Save As first if you want to keep it. This also resets undo history.`)

    async function importFile(event) {
        const input = event.currentTarget
        const file = input.files[0]
        input.value = ""
        if (!file) return
        setFileError("")
        setReadingFile(true)
        try {
            if (file.size > MAX_PROJECT_FILE_BYTES) throw new Error("The project file is too large.")
            const project = parseProjectFile(await file.text())
            if (!confirmReplace("Replace Current Work with the imported project? Its JavaScript can run in Live Preview.")) return
            if (projects.importProject(project)) setSavingAs(null)
            else setFileError("Import failed. Current Work is unchanged. Check the project saving status.")
        } catch (error) {
            setFileError(error.message)
        } finally {
            setReadingFile(false)
        }
    }

    function exportProject(project) {
        setFileError("")
        try {
            downloadProjectFile(project)
        } catch (error) {
            setFileError(`Could not export the project. ${error.message}`)
        }
    }
    return (
        <>
            {children}
            <div className="sidebar-work-area">
                <section className="sidebar-section project-controls" aria-labelledby="current-work-heading">
                    <div className="project-section-heading">
                        <h2 id="current-work-heading" className="screen-reader-only">Current Work</h2>
                        <div className="project-actions current-work-file-actions">
                            <Button className="project-icon-button" aria-label="New work" title="New work" onClick={() => { if (confirmReplace() && projects.newWork()) setSavingAs(null) }}><ProjectIcon type="new" /></Button>
                            <Button className="project-icon-button" aria-label="Import JSON" title="Import a Visualizer Lab project JSON file" aria-describedby="current-work-file-help" disabled={readingFile} onClick={() => importInput.current.click()}><ProjectIcon type="import" /></Button>
                            <Button className="project-icon-button" aria-label="Export JSON" title="Download Current Work as a Visualizer Lab project JSON file" aria-describedby="current-work-file-help" onClick={() => exportProject({ name: state.draft.name, sources: projects.getSession().getSnapshot() })}><ProjectIcon type="export" /></Button>
                        </div>
                        <input ref={importInput} type="file" accept=".json,application/json" aria-label="Project file" hidden onChange={importFile} />
                    </div>
                    <div className="current-project-row">
                        <div className="numbered-project-name">
                            {currentSavedIndex >= 0 && <span className="project-order-number" title="Linked Saved Work row">{currentSavedIndex + 1}.</span>}
                            <ProjectName key={state.sessionRevision} name={state.draft.name} label="Rename current work" onRename={projects.renameDraft} />
                        </div>
                        <div className="project-actions">
                            <Button className="project-icon-button" aria-label="Save" title={state.draft.savedId ? "Save changes to the opened copy" : "Save Current Work as a new saved copy"} onClick={() => projects.save()}><ProjectIcon type="save" /></Button>
                            <Button ref={saveAsButton} className="project-icon-button" aria-label="Save As" title="Save As a new copy" onClick={() => setSavingAs(state.sessionRevision)}><ProjectIcon type="saveAs" /></Button>
                        </div>
                        <ProjectEditTime value={state.draft.updatedAt} />
                    </div>
                    <p id="current-work-file-help" className="project-storage-note">Import a Visualizer Lab .json file or export this draft as a backup.</p>
                    {savingAs !== null && savingAs === state.sessionRevision && <SaveAsForm name={state.draft.name} onSave={projects.saveCopy} onClose={() => { setSavingAs(null); requestAnimationFrame(() => saveAsButton.current?.focus()) }} />}
                    {state.error && <p className="project-status" aria-label="Project save status" role="alert">{state.message}</p>}
                    {state.error && state.canRetry && <Button onClick={() => projects.retry()}>Retry saving</Button>}
                    {fileError && <p className="project-status" role="alert" aria-label="Project file status">{fileError}</p>}
                </section>
                <div className="sidebar-search-area">
                    <input className="sidebar-search" type="search" placeholder="Search saved work" aria-label="Search saved work" disabled={reordering} value={search} onChange={event => onSearchChange(event.target.value)} />
                </div>
                <section className={`sidebar-section project-controls saved-work-section${savedWorkExpanded ? "" : " saved-work-collapsed"}`} aria-labelledby="saved-work-heading">
                    <div className="project-section-heading">
                        <h2 id="saved-work-heading"><Button ref={savedHeading} className="section-heading-toggle" aria-expanded={savedWorkExpanded} aria-controls="saved-work-content" onClick={() => { setReordering(false); onToggleSavedWork() }}>Saved Work</Button></h2>
                        <div className="project-actions">
                        {savedWorkExpanded && <Button className="project-icon-button" aria-label="Reorder saved work" aria-pressed={reordering} disabled={!!search || state.saved.length < 2} title={search ? "Clear search to reorder all saved work" : reordering ? "Finish reordering" : "Reorder saved work"} onClick={() => setReordering(value => !value)}><ProjectIcon type="reorder" /></Button>}

                        </div>
                    </div>
                    <div id="saved-work-content" className="saved-work-content" hidden={!savedWorkExpanded}>
                    {saved.length === 0 && <p className="sidebar-placeholder">{state.saved.length ? "No matching saved work." : "No saved work yet."}</p>}
                    <SavedProjects projects={projects} saved={saved} allSaved={state.saved} reordering={reordering} onExport={exportProject} onOpen={id => { if (confirmReplace() && projects.open(id)) setSavingAs(null) }} onDelete={project => { if (window.confirm(`Delete saved copy “${project.name}”? Current Work is kept.`) && projects.remove(project.id)) savedHeading.current?.focus() }} />
                    </div>
                </section>
            </div>
        </>
    )
}
