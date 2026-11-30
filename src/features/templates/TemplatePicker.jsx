import { useEffect, useId, useRef, useState } from "react"

import Button from "../../components/ui/Button.jsx"
import TemplateList from "./TemplateList.jsx"

// Native dialog supplies modal focus containment, Escape and focus restoration.
// Search is local to this picker; choosing a starter uses the existing safe load.
export default function TemplatePicker({ projects }) {
    const [open, setOpen] = useState(false)
    const [search, setSearch] = useState("")
    const dialog = useRef(null)
    const searchInput = useRef(null)
    const id = useId()

    useEffect(() => {
        if (open) {
            dialog.current.showModal()
            searchInput.current.focus()
        } else if (dialog.current.open) {
            dialog.current.close()
        }
    }, [open])

    return (
        <>
            <Button className="project-icon-button" aria-label="Templates" title="Browse starter templates" aria-haspopup="dialog" aria-controls={id} onClick={() => { setSearch(""); setOpen(true) }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3" y="3" width="7" height="7" rx="1" />
                    <rect x="14" y="3" width="7" height="7" rx="1" />
                    <rect x="3" y="14" width="7" height="7" rx="1" />
                    <rect x="14" y="14" width="7" height="7" rx="1" />
                </svg>
            </Button>
            <dialog id={id} ref={dialog} className="template-picker-dialog" aria-labelledby={`${id}-title`} onClose={() => setOpen(false)}>
                <div className="template-picker-heading">
                    <h2 id={`${id}-title`}>Choose a template</h2>
                    <Button className="icon-button" aria-label="Close templates" title="Close templates" onClick={() => setOpen(false)}>×</Button>
                </div>
                <input ref={searchInput} className="sidebar-search" type="search" aria-label="Search templates" placeholder="Search templates" value={search} onChange={event => setSearch(event.target.value)} />
                <div className="templates-content">
                    {open && <TemplateList projects={projects} search={search} onLoaded={() => setOpen(false)} />}
                </div>
            </dialog>
        </>
    )
}
