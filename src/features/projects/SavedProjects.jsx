import { useId, useRef, useState } from "react"

import Button from "../../components/ui/Button.jsx"
import ProjectEditTime from "./ProjectEditTime.jsx"
import ProjectIcon from "./ProjectIcon.jsx"
import ProjectName from "./ProjectName.jsx"
import { MAX_PROJECT_NOTE_LENGTH } from "./projectStorage.js"

function positionActions(event) {
    const trigger = event.currentTarget
    const popover = trigger.popoverTargetElement
    const { top, right, bottom } = trigger.getBoundingClientRect()
    // The top-layer popover stays outside the list's overflow clipping.
    const above = window.innerHeight - bottom < 48
    popover.style.right = `${Math.max(4, Math.min(window.innerWidth - right, window.innerWidth - 72))}px`
    popover.style.top = above ? "auto" : `${bottom + 4}px`
    popover.style.bottom = above ? `${window.innerHeight - top + 4}px` : "auto"
}

function closeActions(event) {
    const popover = event.currentTarget.parentElement
    popover.hidePopover()
    popover.previousElementSibling.focus()
}

// Stored array order defines display numbers. Reordering never changes project IDs
// or edit timestamps. Native drag/drop and explicit keyboard buttons share a move.
export default function SavedProjects({ projects, saved, allSaved, activeId, reordering, bulkSelection, onToggleSelection, onOpen, onDelete, onExport }) {
    const draggedId = useRef(null)
    const pressedControl = useRef(false)
    const [announcement, setAnnouncement] = useState("")
    const [draggingId, setDraggingId] = useState(null)
    const [dropId, setDropId] = useState(null)
    const [movedId, setMovedId] = useState(null)
    const actionsPrefix = useId()
    const noteDialog = useRef(null)
    const noteHeadingId = useId()
    const [noteProject, setNoteProject] = useState(null)
    const [note, setNote] = useState("")
    const [noteError, setNoteError] = useState(false)
    const rows = useRef(new Map())
    function openNote(project) {
        setNoteProject(project)
        setNote(project.note ?? "")
        setNoteError(false)
        noteDialog.current.showModal()
    }
    function clearDrag() {
        draggedId.current = null
        setDraggingId(null)
        setDropId(null)
    }
    function move(project, target) {
        if (target && projects.move(project.id, target.id)) {
            setMovedId(project.id)
            setAnnouncement(`${project.name}: ${allSaved.indexOf(project) + 1} → ${allSaved.indexOf(target) + 1}.`)
            requestAnimationFrame(() => {
                const row = rows.current.get(project.id)
                row?.scrollIntoView({ block: "nearest", inline: "nearest" })
                // Moving a DOM row can lose focus, or disable the pressed boundary
                // arrow. Keep keyboard users on the moved tile.
                if (row && (!row.contains(document.activeElement) || document.activeElement.disabled)) row.focus({ preventScroll: true })
            })
        }
    }
    return (
        <>
            {reordering && <p className="project-reorder-help">Drag a tile or use the up/down buttons to reorder</p>}
            <p className="screen-reader-only" role="status" aria-label="Saved project order" aria-atomic="true">{reordering && draggingId && dropId && draggingId !== dropId
                ? `Drop at position ${allSaved.findIndex(project => project.id === dropId) + 1}`
                : announcement}</p>
            <ol className={`saved-projects${reordering ? " is-reordering" : ""}`} aria-label="Saved projects list" tabIndex={0} onScroll={event => event.currentTarget.querySelector(":popover-open")?.hidePopover()}>
                {saved.map(project => {
                    const index = allSaved.findIndex(item => item.id === project.id)
                    const dropSide = draggingId && dropId === project.id && draggingId !== project.id
                        ? allSaved.findIndex(item => item.id === draggingId) > index ? "before" : "after"
                        : null
                    const rowClass = reordering ? [draggingId === project.id && "is-dragging", movedId === project.id && "is-moved", dropSide && `is-drop-${dropSide}`].filter(Boolean).join(" ") : ""
                    const actionsId = `${actionsPrefix}-${index}`
                    const hasNote = Boolean(project.note?.trim())
                    const noteAction = hasNote ? "Edit note" : "Add note"
                    return (
                        <li key={project.id} ref={node => { if (node) rows.current.set(project.id, node); else rows.current.delete(project.id) }} className={rowClass} aria-current={project.id === activeId || undefined} tabIndex={reordering ? 0 : undefined} aria-label={reordering ? project.name : undefined} draggable={reordering} onPointerDownCapture={event => { pressedControl.current = !!event.target.closest("button") }} onDragStart={event => {
                            // Arrow buttons retain their own interaction inside a draggable tile.
                            if (!reordering || pressedControl.current) { event.preventDefault(); return }
                            draggedId.current = project.id
                            setDraggingId(project.id)
                            setMovedId(null)
                            event.dataTransfer.effectAllowed = "move"
                            event.dataTransfer.setData("text/plain", project.id)
                        }} onDragEnd={clearDrag} onDragOver={event => { if (reordering && draggedId.current) { event.preventDefault(); event.dataTransfer.dropEffect = "move"; setDropId(project.id) } }} onDrop={event => {
                            if (!reordering || !draggedId.current) return
                            event.preventDefault()
                            const dragged = allSaved.find(item => item.id === draggedId.current)
                            if (dragged) move(dragged, project)
                            clearDrag()
                        }}>
                            <div className="saved-project-details">
                                <div className="numbered-project-name">
                                    <span className="project-order-number">{index + 1}.</span>
                                    {reordering ? <span className="project-name" title={project.name}>{project.name}</span> : <ProjectName name={project.name} label={`Rename ${project.name}`} onRename={name => projects.renameSaved(project.id, name)} />}
                                </div>
                                <ProjectEditTime value={project.updatedAt} showStatus={false} />
                            </div>
                            {bulkSelection ? <label className="project-bulk-check">
                                <input type="checkbox" aria-label={`Select ${project.name}`} checked={bulkSelection.has(project.id)} onChange={() => onToggleSelection(project.id)} />
                            </label> : <div className="project-actions">
                                {reordering ? <>
                                    <Button className="project-icon-button" aria-label={`Move ${project.name} to top`} title="Move to top" disabled={index === 0} onClick={() => move(project, allSaved[0])}><ProjectIcon type="top" /></Button>
                                    <Button className="project-icon-button" aria-label={`Move ${project.name} up`} title="Move up" disabled={index === 0} onClick={() => move(project, allSaved[index - 1])}><ProjectIcon type="up" /></Button>
                                    <Button className="project-icon-button" aria-label={`Move ${project.name} down`} title="Move down" disabled={index === allSaved.length - 1} onClick={() => move(project, allSaved[index + 1])}><ProjectIcon type="down" /></Button>
                                </> : <>
                                    <Button className={`project-icon-button${hasNote ? " project-note-present" : ""}`} title={noteAction} aria-label={`${noteAction} for ${project.name}`} aria-haspopup="dialog" onClick={() => openNote(project)}><ProjectIcon type="note" /></Button>
                                    <Button className="project-icon-button" title={`Open ${project.name}`} aria-label={`Open ${project.name}`} onClick={() => onOpen(project.id)}><ProjectIcon type="open" /></Button>
                                    <Button className="project-icon-button" title="More project actions" aria-label={`More actions for ${project.name}`} popoverTarget={actionsId} onClick={positionActions}><ProjectIcon type="more" /></Button>
                                    <div id={actionsId} popover="auto" className="saved-project-extra-actions" aria-label={`Actions for ${project.name}`} role="group">
                                        <Button className="project-icon-button" aria-label={`Export JSON for ${project.name}`} title="Export this project (.json)" onClick={event => { closeActions(event); onExport(project) }}><ProjectIcon type="export" /></Button>
                                        <Button className="project-icon-button project-delete-button" aria-label={`Delete ${project.name}`} title="Delete this saved project" onClick={event => { closeActions(event); onDelete(project) }}><ProjectIcon type="delete" /></Button>
                                    </div>
                                </>}
                            </div>}
                        </li>
                    )
                })}
            </ol>
            <dialog ref={noteDialog} className="workspace-info-dialog project-note-dialog" aria-labelledby={noteHeadingId}>
                <h2 id={noteHeadingId}>Note for {noteProject?.name}</h2>
                <form onSubmit={event => {
                    event.preventDefault()
                    if (projects.saveNote(noteProject.id, note)) noteDialog.current.close()
                    else setNoteError(true)
                }}>
                    <label>
                        Project note
                        <textarea rows={5} maxLength={MAX_PROJECT_NOTE_LENGTH} value={note} onChange={event => setNote(event.target.value)} />
                    </label>
                    {noteError && <p role="alert">The note could not be saved.</p>}
                    <div className="bulk-project-delete-actions">
                        <Button onClick={() => noteDialog.current.close()}>Cancel</Button>
                        <Button type="submit">Save note</Button>
                    </div>
                </form>
            </dialog>
        </>
    )
}
