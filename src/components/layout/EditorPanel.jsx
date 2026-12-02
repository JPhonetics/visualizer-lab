import { isolateHistory } from "@codemirror/commands"
import { useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react"

import CodeEditor from "../../features/editor/CodeEditor.jsx"
import EditorCommandBar, { editorCommandCount } from "../../features/editor/EditorCommandBar.jsx"
import formatEditorSource from "../../features/editor/formatEditorSource.js"
import useLocalStorageState from "../../hooks/useLocalStorageState.js"
import Button from "../ui/Button.jsx"
import Panel from "./Panel.jsx"

// ==============================
// EDITOR PANEL
// ==============================

/*
    Summary:
    EditorPanel contains the code-editing side of Visualizer Lab.

    The current foundation provides tabs for:

    HTML
    CSS
    JavaScript

    CodeMirror renders the active workspace-owned document.
    Preview subscribes separately to session source changes.

    EditorPanel does NOT own whether the entire Editor is
    collapsed.

    AppShell owns that workspace-level state and passes an
    onCollapse callback into this component.

    Key concepts:

    Local state
    -> activeLanguage belongs specifically to EditorPanel.

    Props
    -> onCollapse lets EditorPanel request a workspace-level
       layout change without owning that layout state.

    Event handlers
    -> language tab buttons update the active editor.

    Used by:
    AppShell.jsx

    Uses:
    Button.jsx
    Panel.jsx

    See:
    AppShell.jsx
    -> owns Editor / Preview layout and collapse state.

    CollapsedPanelRail.jsx
    -> replaces EditorPanel while Editor is collapsed.

    src/styles/app-shell.css
    -> folder tabs and lightweight collapse control styling.
*/


const LANGUAGES = ["html", "css", "javascript"]

function useCompactEditorTools(headerRef) {
    const [compact, setCompact] = useState(false)
    useLayoutEffect(() => {
        const element = headerRef.current
        function update() {
            if (!element.clientWidth) return
            const style = getComputedStyle(element)
            const button = parseFloat(style.getPropertyValue("--workspace-icon-button-size"))
            const gap = parseFloat(style.getPropertyValue("--workspace-control-gap"))
            const available = element.clientWidth - parseFloat(style.paddingInlineStart) - parseFloat(style.paddingInlineEnd)
            const count = editorCommandCount
            setCompact(available < count * button + (count - 1) * gap)
        }
        update()
        const observer = new ResizeObserver(update)
        observer.observe(element)
        return () => observer.disconnect()
    }, [headerRef])
    return compact
}

function EditorDocumentStats({ session, language }) {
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

function EditorPanel({
    onCollapse,
    session,
}) {

    // ==============================
    // ACTIVE LANGUAGE
    // ==============================

    /*
        activeLanguage determines which editor tab is selected.

        Current options:

        html
        css
        javascript

        This is temporary working state and currently resets to
        HTML when the application reloads.
    */
    const [activeLanguage, setActiveLanguage] =
        useState("html")
    const sourceHighlights = useSyncExternalStore(session.subscribeSourceHighlights, session.getSourceHighlights)


    const [storedFontSize, setFontSize] = useLocalStorageState("visualizerLab.editorFontSize", 15)
    const fontSize = Number.isInteger(storedFontSize) && storedFontSize >= 10 && storedFontSize <= 24 ? storedFontSize : 15
    const tabsId = useId()
    const tabRefs = useRef({})
    const viewRef = useRef(null)
    const [wordWrap, setWordWrap] = useState(false)
    const [toolsOpen, setToolsOpen] = useState(true)
    const toolsId = `${tabsId}-tools`
    const headerRef = useRef(null)
    const compactTools = useCompactEditorTools(headerRef)
    const [formatting, setFormatting] = useState(false)
    const [formatStatus, setFormatStatus] = useState(null)

    async function handleFormat() {
        const view = viewRef.current
        if (!view || formatting) return
        const { doc, selection } = view.state
        const source = doc.toString()
        if (!source.trim()) {
            view.focus()
            return
        }

        setFormatting(true)
        setFormatStatus(null)
        view.focus()
        try {
            const { formatted, cursorOffset } = await formatEditorSource(activeLanguage, source, selection.main.head)
            if (viewRef.current !== view) return
            // Lazy-loaded formatting must never overwrite newer edits or move a newer selection.
            if (view.state.doc !== doc || !view.state.selection.eq(selection)) {
                setFormatStatus({ language: activeLanguage, message: "The editor changed. Click Format code to try again." })
                return
            }
            if (formatted !== source) {
                view.dispatch({
                    changes: { from: 0, to: doc.length, insert: formatted },
                    selection: { anchor: Math.max(0, Math.min(cursorOffset, formatted.length)) },
                    annotations: isolateHistory.of("full"),
                    scrollIntoView: view.hasFocus,
                })
            }
        } catch {
            if (viewRef.current === view) {
                setFormatStatus({ language: activeLanguage, message: "Could not format this code. Check its syntax and try again." })
            }
        } finally {
            setFormatting(false)
        }
    }

    function handleTabKeyDown(event, language) {
        const index = LANGUAGES.indexOf(language)
        let nextIndex

        switch (event.key) {
            case "ArrowRight":
                nextIndex = (index + 1) % LANGUAGES.length
                break
            case "ArrowLeft":
                nextIndex = (index + LANGUAGES.length - 1) % LANGUAGES.length
                break
            case "Home":
                nextIndex = 0
                break
            case "End":
                nextIndex = LANGUAGES.length - 1
                break
            default:
                return
        }

        event.preventDefault()
        const nextLanguage = LANGUAGES[nextIndex]
        setActiveLanguage(nextLanguage)
        tabRefs.current[nextLanguage]?.focus()
    }


    // ==============================
    // EDITOR HEADER
    // ==============================

    const toolsProps = { viewRef, fontSize, onFontSizeChange: setFontSize, wordWrap,
        onWordWrapToggle: () => setWordWrap(value => !value), onFormat: handleFormat, formatting }
    const wrench = (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M14.7 6.3 17.5 9l4-4A6 6 0 0 1 14 13l-7.5 7.5a2.1 2.1 0 0 1-3-3L11 10a6 6 0 0 1 8-7.5l-4.3 3.8Z" />
        </svg>
    )
    const editorHeader = (
        <div ref={headerRef} className="editor-header-layout">

            {/* ==============================
                LANGUAGE TABS
                ============================== */}

            <div
                className="editor-tabs"
                role="tablist"
                aria-label="Editor language"
            >
                {LANGUAGES.map((language) => (
                    <Button
                        key={language}
                        ref={(node) => { tabRefs.current[language] = node }}
                        id={`${tabsId}-${language}-tab`}
                        className={`editor-tab ${activeLanguage === language ? "active" : ""}`}
                        data-box-model-match={sourceHighlights[language].length > 0 || undefined}
                        aria-description={sourceHighlights[language].length > 0 ? "Contains Box Model matches" : undefined}
                        role="tab"
                        aria-selected={activeLanguage === language}
                        aria-controls={`${tabsId}-${language}-panel`}
                        tabIndex={activeLanguage === language ? 0 : -1}
                        onClick={() => setActiveLanguage(language)}
                        onKeyDown={(event) => handleTabKeyDown(event, language)}
                    >
                        {language === "javascript" ? "JavaScript" : language.toUpperCase()}
                    </Button>
                ))}
            </div>


            {/* ==============================
                EDITOR ACTIONS
                ============================== */}

            <div className="panel-controls editor-header-actions">

                {compactTools ? <EditorCommandBar compact triggerIcon={wrench} {...toolsProps} /> : (
                    <Button className="icon-button editor-tools-toggle" aria-label="Editor tools" title={toolsOpen ? "Hide editor tools" : "Show editor tools"} aria-expanded={toolsOpen}
                        aria-controls={toolsOpen ? toolsId : undefined} onClick={() => setToolsOpen(open => !open)}>{wrench}</Button>
                )}

                {/*
                    Editor collapses toward the left side of the
                    workspace.

                    ‹ therefore shows the direction the panel will
                    move when this control is clicked.

                    Once collapsed, the rail reverses the arrow to:

                    ›

                    because that is the direction Editor expands.
                */}
                <Button
                    className="panel-collapse-button"
                    title="Collapse Editor"
                    aria-label="Collapse Editor"
                    onClick={onCollapse}
                >
                    ‹
                </Button>

            </div>

        </div>
    )


    return (
        <Panel
            header={editorHeader}
            className="editor-panel"
        >
            {!compactTools && toolsOpen && <EditorCommandBar id={toolsId} {...toolsProps} />}
            {formatStatus?.language === activeLanguage && <p className="editor-format-status" role="status">{formatStatus.message}</p>}
            {LANGUAGES.map((language) => (
                <div
                    key={language}
                    id={`${tabsId}-${language}-panel`}
                    className="editor-language-panel"
                    role="tabpanel"
                    aria-labelledby={`${tabsId}-${language}-tab`}
                    hidden={activeLanguage !== language}
                >
                    {activeLanguage === language && (
                        <CodeEditor language={language} session={session} fontSize={fontSize} wordWrap={wordWrap} viewRef={viewRef} />
                    )}
                </div>
            ))}
            <EditorDocumentStats session={session} language={activeLanguage} />
        </Panel>
    )
}

export default EditorPanel
