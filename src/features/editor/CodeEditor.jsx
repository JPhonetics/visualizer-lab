import { foldedRanges, unfoldEffect } from "@codemirror/language"
import { EditorView, panels } from "@codemirror/view"
import { useEffect, useRef, useSyncExternalStore } from "react"

import { searchPanelLayout, setBoxModelMatches, setExecutionLine, wordWrapLayout } from "./editorSession.js"
import FloatingSearchPanel from "./FloatingSearchPanel.jsx"

import "./editor.css"

// React owns the mount point; CodeMirror owns its DOM and transactions. Every
// transaction is retained in the session. The project controller batches source
// persistence separately; selection-only transactions do not schedule saves.
function CodeEditor({ language, session, fontSize = 15, wordWrap, viewRef, traceLine = null, traceCallLine = null }) {
    const containerRef = useRef(null)
    const searchContainerRef = useRef(null)
    const lineContainerRef = useRef(null)
    const highlights = useSyncExternalStore(session.subscribeSourceHighlights, session.getSourceHighlights)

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
                if (transactions.some(transaction => transaction.isUserEvent("select"))) {
                    session.selectSource(language, editor.state.selection.main)
                }
            },
        })

        // Clicking on the existing caret need not dispatch a selection transaction.
        function selectAtCaret(event) {
            const selection = view.state.selection.main
            if (event.button !== 0 || !selection.empty) return
            const pos = view.posAtCoords({ x: event.clientX, y: event.clientY })
            if (pos === selection.from) session.selectSource(language, selection)
        }
        view.contentDOM.addEventListener("click", selectAtCaret)
        viewRef.current = view
        return () => {
            // A session outlives its view and must not keep the old panel DOM.
            session.setState(language, view.state.update({ effects: searchPanelLayout.reconfigure([]) }).state)
            viewRef.current = null
            view.contentDOM.removeEventListener("click", selectAtCaret)
            view.destroy()
        }
    }, [language, session, viewRef])

    // CSS changes need a fresh measurement without rebuilding the view/history.
    useEffect(() => { viewRef.current?.requestMeasure() }, [fontSize, viewRef])

    useEffect(() => {
        viewRef.current?.dispatch({
            effects: wordWrapLayout.reconfigure(wordWrap ? EditorView.lineWrapping : []),
        })
    }, [language, session, viewRef, wordWrap])

    useEffect(() => {
        const view = viewRef.current
        if (!view || session.getSourceHighlights() !== highlights) return
        const matches = highlights[language] ?? []
        const effects = [setBoxModelMatches.of(matches)]
        const first = matches[0]
        if (first && highlights.language !== language) {
            foldedRanges(view.state).between(first.from, first.from, (from, to) => {
                if (from <= first.from && first.from < to) effects.push(unfoldEffect.of({ from, to }))
            })
            effects.push(EditorView.scrollIntoView(first.from, { y: "nearest" }))
        }
        view.dispatch({ effects })
    }, [highlights, language, session, viewRef])

    useEffect(() => {
        if (language !== "python") return
        const view = viewRef.current
        if (!view) return
        const from = traceLine > 0 && traceLine <= view.state.doc.lines ? view.state.doc.line(traceLine).from : null
        const callFrom = traceCallLine > 0 && traceCallLine <= view.state.doc.lines ? view.state.doc.line(traceCallLine).from : null
        const effects = [setExecutionLine.of({ from, callFrom })]
        if (from !== null) {
            foldedRanges(view.state).between(from, from, (start, end) => {
                if (start <= from && from < end) effects.push(unfoldEffect.of({ from: start, to: end }))
            })
            effects.push(EditorView.scrollIntoView(from, { y: "nearest" }))
        }
        view.dispatch({ effects })
    }, [language, session, traceLine, traceCallLine, viewRef])

    return (
        <div className="code-editor" style={{ "--editor-font-size": `${fontSize}px` }}>
            <div className="code-editor-mount" ref={containerRef} />
            <FloatingSearchPanel editorRef={containerRef} panelContainerRef={searchContainerRef} viewRef={viewRef} kind="search" />
            <FloatingSearchPanel editorRef={containerRef} panelContainerRef={lineContainerRef} viewRef={viewRef} kind="line" />
        </div>
    )
}

export default CodeEditor
