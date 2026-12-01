import { useRef, useState, useSyncExternalStore } from "react"

import Button from "../../components/ui/Button.jsx"
import ProjectEditTime from "./ProjectEditTime.jsx"
import { downloadProjectFile, MAX_PROJECT_FILE_BYTES, parseProjectFile } from "./projectFile.js"
import ProjectIcon from "./ProjectIcon.jsx"
import ProjectName from "./ProjectName.jsx"
import SaveAsForm from "./SaveAsForm.jsx"
import SavedProjects from "./SavedProjects.jsx"

// Project edits use inline fields; destructive replacement still asks for confirmation.
export default function ProjectControls({ projects, renderHeader, search = "", onSearchChange, savedWorkExpanded = true, onToggleSavedWork }) {
    const state = useSyncExternalStore(projects.subscribe, projects.getSnapshot)
    const [savingAs, setSavingAs] = useState(null)
    const saveAsButton = useRef(null)
    const [reordering, setReordering] = useState(false)
    const [bulkSelection, setBulkSelection] = useState(null)
    const bulkConfirm = useRef(null)
    const bulkCancel = useRef(null)
    const savedHeading = useRef(null)
    const importInput = useRef(null)
    const [readingFile, setReadingFile] = useState(false)
    const [fileError, setFileError] = useState("")
    const saved = state.saved.filter(project => project.name.toLowerCase().includes(search.trim().toLowerCase()))
    const selectedIds = state.saved.filter(project => bulkSelection?.has(project.id)).map(project => project.id)
    const confirmReplace = (prompt = "Replace Current Work?") => window.confirm(`${prompt} Use Save or Save As first if you want to keep it. This also resets undo history.`)

    function toggleProjectSelection(id) {
        setBulkSelection(previous => {
            const next = new Set(previous)
            if (next.has(id)) next.delete(id)
            else next.add(id)
            return next
        })
    }

    function exitBulkSelection() {
        setBulkSelection(null)
        savedHeading.current?.focus()
    }

    function deleteSelected() {
        bulkConfirm.current.close()
        if (projects.removeMany(selectedIds)) exitBulkSelection()
    }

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
            {renderHeader?.(<>
                <Button className="project-icon-button" aria-label="Start a new project" title="Start a new project" onClick={() => { if (confirmReplace() && projects.newWork()) setSavingAs(null) }}><ProjectIcon type="new" /></Button>
                <Button className="project-icon-button" aria-label="Import JSON" title="Import a Visualizer Lab project (.json)" disabled={readingFile} onClick={() => importInput.current.click()}><ProjectIcon type="import" /></Button>
                <Button className="project-icon-button" aria-label="Export JSON" title="Export the current project (.json)" onClick={() => exportProject({ name: state.draft.name, note: projects.getDraftNote(), sources: projects.getSession().getSnapshot() })}><ProjectIcon type="export" /></Button>
            </>)}
            <div className="sidebar-work-area">
                <section className="sidebar-section project-controls current-work-section" aria-labelledby="current-work-heading">
                    <h2 id="current-work-heading" className="screen-reader-only">Current Work</h2>
                    <input ref={importInput} type="file" accept=".json,application/json" aria-label="Project file" hidden onChange={importFile} />
                    <div className="current-project-row">
                        <ProjectName key={state.sessionRevision} name={state.draft.name} label="Rename current work" onRename={projects.renameDraft} />
                        <div className="project-actions">
                            <Button className="project-icon-button" aria-label="Save" title={state.draft.savedId ? "Save changes" : "Save this project"} onClick={() => projects.save()}><ProjectIcon type="save" /></Button>
                            <Button ref={saveAsButton} className="project-icon-button" aria-label="Save As" title="Save a copy" onClick={() => setSavingAs(state.sessionRevision)}><ProjectIcon type="saveAs" /></Button>
                        </div>
                        <ProjectEditTime value={state.draft.updatedAt} autoSaved={state.draft.autoSaved === true} />
                    </div>
                    {savingAs !== null && savingAs === state.sessionRevision && <SaveAsForm name={state.draft.name} onSave={projects.saveCopy} onClose={() => { setSavingAs(null); requestAnimationFrame(() => saveAsButton.current?.focus()) }} />}
                    {state.error && <p className="project-status" aria-label="Project save status" role="alert">{state.message}</p>}
                    {state.error && state.canRetry && <Button onClick={() => projects.retry()}>Retry saving</Button>}
                    {fileError && <p className="project-status" role="alert" aria-label="Project file status">{fileError}</p>}
                </section>
                <div className="sidebar-search-area">
                    <input className="sidebar-search" type="search" placeholder="Search saved projects" aria-label="Search saved projects" disabled={reordering} value={search} onChange={event => onSearchChange(event.target.value)} />
                </div>
                <section className={`sidebar-section project-controls saved-work-section${savedWorkExpanded ? "" : " saved-work-collapsed"}`} aria-labelledby="saved-work-heading">
                    <div className="project-section-heading">
                        <h2 id="saved-work-heading"><Button ref={savedHeading} className="section-heading-toggle" aria-expanded={savedWorkExpanded} aria-controls="saved-work-content" onClick={() => { setReordering(false); setBulkSelection(null); onToggleSavedWork() }}>Saved Projects</Button></h2>
                        <div className="project-actions">
                            {savedWorkExpanded && (bulkSelection ? <>
                                <Button className="project-icon-button project-delete-button" aria-label="Delete selected projects" title={`Delete selected projects (${selectedIds.length})`} disabled={selectedIds.length === 0} aria-haspopup="dialog" onClick={() => bulkConfirm.current.showModal()}><ProjectIcon type="delete" /></Button>
                                <Button ref={bulkCancel} className="project-icon-button" aria-label="Cancel selection" title="Cancel selection" onClick={exitBulkSelection}><ProjectIcon type="cancel" /></Button>
                            </> : <>
                                <Button className="project-icon-button" aria-label="Reorder saved projects" aria-pressed={reordering} disabled={!!search || state.saved.length < 2} title={search ? "Clear search to reorder all saved projects" : reordering ? "Finish reordering" : "Reorder"} onClick={() => setReordering(value => !value)}><ProjectIcon type="reorder" /></Button>
                                <Button className="project-icon-button project-delete-button" aria-label="Select projects to delete" title="Select projects to delete" disabled={reordering || state.saved.length === 0} onClick={() => {
                                    setBulkSelection(new Set())
                                    requestAnimationFrame(() => bulkCancel.current?.focus())
                                }}><ProjectIcon type="delete" /></Button>
                            </>)}
                        </div>
                    </div>
                    <div id="saved-work-content" className="saved-work-content" hidden={!savedWorkExpanded}>
                    {saved.length === 0 && <p className="sidebar-placeholder">{state.saved.length ? "No matching saved projects." : "No saved projects yet."}</p>}
                    {bulkSelection && <p className="screen-reader-only" role="status" aria-label="Project selection">{selectedIds.length} selected</p>}
                    <SavedProjects projects={projects} saved={saved} allSaved={state.saved} activeId={state.draft.savedId} reordering={reordering} bulkSelection={bulkSelection} onToggleSelection={toggleProjectSelection} onExport={exportProject} onOpen={id => { if (confirmReplace() && projects.open(id)) setSavingAs(null) }} onDelete={project => { if (window.confirm(`Delete saved copy “${project.name}”? Current Work is kept.`) && projects.remove(project.id)) savedHeading.current?.focus() }} />
                        <footer className="pane-count saved-project-count">{state.saved.length} saved {state.saved.length === 1 ? "project" : "projects"}</footer>
                    </div>
                    <dialog ref={bulkConfirm} className="workspace-info-dialog" role="alertdialog" aria-labelledby="bulk-project-delete-title" aria-describedby="bulk-project-delete-description">
                        <h2 id="bulk-project-delete-title">Delete selected projects?</h2>
                        <p id="bulk-project-delete-description">Permanently delete {selectedIds.length} saved {selectedIds.length === 1 ? "project" : "projects"}? Current Work will be kept.</p>
                        <div className="bulk-project-delete-actions">
                            <Button onClick={() => bulkConfirm.current.close()}>Cancel</Button>
                            <Button className="project-delete-button" onClick={deleteSelected}>Delete selected projects</Button>
                        </div>
                    </dialog>
                </section>
            </div>
        </>
    )
}
