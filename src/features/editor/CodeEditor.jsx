import { EditorView, panels } from "@codemirror/view"
import { useEffect, useRef } from "react"

import { searchPanelLayout, wordWrapLayout } from "./editorSession.js"
import FloatingSearchPanel from "./FloatingSearchPanel.jsx"

import "./editor.css"

// React owns the mount point; CodeMirror owns its DOM and transactions. Every
// transaction is retained in the session. The project controller batches source
// persistence separately; selection-only transactions do not schedule saves.
function CodeEditor({ language, session, fontSize = 15, wordWrap, viewRef, onGutterWidthChange }) {
    const containerRef = useRef(null)
    const searchContainerRef = useRef(null)
    const lineContainerRef = useRef(null)

    useEffect(() => {
        const state = session.getState(language).update({
            effects: searchPanelLayout.reconfigure(panels({
                topContainer: searchContainerRef.current,
                bottomContainer: lineContainerRef.current,
            })),
        }).state
        const view = new EditorView({
            parent: containerRef.current,
            state,
            dispatchTransactions(transactions, editor) {
                editor.update(transactions)
                session.setState(language, editor.state)
            },
        })

        viewRef.current = view
        const gutter = view.dom.querySelector(".cm-gutters")
        // The line-number gutter grows as the document gains digits.
        const measureGutter = () => onGutterWidthChange(gutter.getBoundingClientRect().width)
        measureGutter()
        const observer = new ResizeObserver(measureGutter)
        observer.observe(gutter)
        return () => {
            observer.disconnect()
            // A session outlives its view and must not keep the old panel DOM.
            session.setState(language, view.state.update({ effects: searchPanelLayout.reconfigure([]) }).state)
            viewRef.current = null
            view.destroy()
        }
    }, [language, session, viewRef, onGutterWidthChange])

    // CSS changes need a fresh measurement without rebuilding the view/history.
    useEffect(() => { viewRef.current?.requestMeasure() }, [fontSize, viewRef])

    useEffect(() => {
        viewRef.current?.dispatch({
            effects: wordWrapLayout.reconfigure(wordWrap ? EditorView.lineWrapping : []),
        })
    }, [language, session, viewRef, wordWrap])

    return (
        <div className="code-editor" style={{ "--editor-font-size": `${fontSize}px` }}>
            <div className="code-editor-mount" ref={containerRef} />
            <FloatingSearchPanel editorRef={containerRef} panelContainerRef={searchContainerRef} viewRef={viewRef} kind="search" />
            <FloatingSearchPanel editorRef={containerRef} panelContainerRef={lineContainerRef} viewRef={viewRef} kind="line" />
        </div>
    )
}

export default CodeEditor
