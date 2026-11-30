import { EditorView } from "@codemirror/view"
import { useEffect, useRef } from "react"

import "./editor.css"

// React owns the mount point; CodeMirror owns its DOM and transactions. Every
// transaction is retained in the session. The project controller batches source
// persistence separately; selection-only transactions do not schedule saves.
function CodeEditor({ language, session, fontSize = 15 }) {
    const containerRef = useRef(null)
    const viewRef = useRef(null)

    useEffect(() => {
        const view = new EditorView({
            parent: containerRef.current,
            state: session.getState(language),
            dispatchTransactions(transactions, editor) {
                editor.update(transactions)
                session.setState(language, editor.state)
            },
        })

        viewRef.current = view
        return () => { viewRef.current = null; view.destroy() }
    }, [language, session])

    // CSS changes need a fresh measurement without rebuilding the view/history.
    useEffect(() => { viewRef.current?.requestMeasure() }, [fontSize])

    return <div className="code-editor" ref={containerRef} style={{ "--editor-font-size": `${fontSize}px` }} />
}

export default CodeEditor
