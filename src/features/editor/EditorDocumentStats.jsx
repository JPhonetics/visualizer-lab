import { useSyncExternalStore } from "react"

export default function EditorDocumentStats({ session, language }) {
    const document = useSyncExternalStore(session.subscribe, () => session.getState(language).doc)
    return (
        <footer className="editor-count-footer" aria-label="Active document counts">
            <div className="pane-count editor-document-stats">
                <span>{document.lines.toLocaleString()} {document.lines === 1 ? "line" : "lines"}</span>
                <span>{document.length.toLocaleString()} {document.length === 1 ? "character" : "characters"}</span>
            </div>
        </footer>
    )
}
