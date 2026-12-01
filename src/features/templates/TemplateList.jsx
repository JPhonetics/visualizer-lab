import { useEffect, useId, useRef, useState } from "react"

import Button from "../../components/ui/Button.jsx"
import { templateCatalog } from "./templateCatalog.js"

// Templates replace only the draft via the project's existing safe write path.
export default function TemplateList({ projects, search = "", onLoaded }) {
    const [feedback, setFeedback] = useState(null)
    const [pendingTemplate, setPendingTemplate] = useState(null)
    const confirmation = useRef(null)
    const titleId = useId()
    const descriptionId = useId()
    const query = search.trim().toLowerCase()
    const templates = templateCatalog.filter(template => `${template.name} ${template.description}`.toLowerCase().includes(query))

    useEffect(() => {
        if (pendingTemplate && !confirmation.current.open) confirmation.current.showModal()
        else if (!pendingTemplate && confirmation.current.open) confirmation.current.close()
    }, [pendingTemplate])

    function load() {
        const template = pendingTemplate
        if (!template) return
        confirmation.current.close()
        setPendingTemplate(null)
        const loaded = projects.loadTemplate(template.id)
        if (loaded) onLoaded?.()
        setFeedback(loaded ? null : "Template was not loaded. Current Work is unchanged. Check the saving error in Current Work.")
    }
    return (
        <>
            {templates.length === 0 && <p className="sidebar-placeholder">No matching templates.</p>}
            <ul className="template-list" aria-label="Starter templates">
                {templates.map(template => (
                    <li key={template.id}>
                        <Button className="template-load-button" aria-label={`Load ${template.name}`} aria-describedby={`template-${template.id}-description`} title={template.description} onClick={() => setPendingTemplate(template)}>
                            <strong>{template.name}</strong>
                            <span id={`template-${template.id}-description`}>{template.description}</span>
                        </Button>
                    </li>
                ))}
            </ul>
            {feedback && <p className="template-feedback" role="alert" aria-label="Template loading">{feedback}</p>}
            <dialog
                ref={confirmation}
                className="template-confirm-dialog"
                role="alertdialog"
                aria-labelledby={titleId}
                aria-describedby={descriptionId}
                onClose={(event) => { event.stopPropagation(); setPendingTemplate(null) }}
            >
                <h2 id={titleId}>Replace Current Work?</h2>
                <p><strong>{pendingTemplate?.name}</strong> will replace all three Current Work documents and their undo history.</p>
                <p id={descriptionId}>Use Save or Save As first if you want to keep the current version. Saved Projects will not be changed.</p>
                <div className="template-confirm-actions">
                    <Button onClick={() => setPendingTemplate(null)}>Keep Current Work</Button>
                    <Button onClick={load}>Load template</Button>
                </div>
            </dialog>
        </>
    )
}
