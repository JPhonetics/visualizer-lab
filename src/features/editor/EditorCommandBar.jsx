import { indentLess, indentMore, redo, toggleComment, undo } from "@codemirror/commands"
import { useLayoutEffect, useRef, useState } from "react"

import Button from "../../components/ui/Button.jsx"
import ToolbarControlGroup from "../../components/ui/ToolbarControlGroup.jsx"
import ColorPicker from "./ColorPicker.jsx"
import { openFindAndReplace, openGoToLine } from "./editorPopupCommands.js"
import FormatCodeButton, { EditorTextSize } from "./EditorTools.jsx"

const commands = [
    { label: "Undo", run: undo, path: "M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" },
    { label: "Redo", run: redo, path: "m15 14 5-5-5-5m5 5H10a6 6 0 0 0 0 12h3" },
    { label: "Indent", run: indentMore, path: "M3 4h18M3 20h18M12 9h9m-9 6h9M3 12h5m-2-2 2 2-2 2" },
    { label: "Outdent", run: indentLess, path: "M3 4h18M3 20h18M12 9h9m-9 6h9M8 12H3m2-2-2 2 2 2" },
    { label: "Comment entire line", run: toggleComment, path: "M21 15a2 2 0 0 1-2 2H9l-5 4V5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2ZM8 8h9m-9 4h6" },
    { label: "Find and replace", run: openFindAndReplace, popup: "search", path: "M15.5 15.5 21 21M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM7 10h6" },
    { label: "Go to line", run: openGoToLine, popup: "line", path: "M4 5h16M4 12h7m-3-3 3 3-3 3M14 12h6M4 19h16" },
]

export default function EditorCommandBar({ id, viewRef, fontSize, onFontSizeChange, wordWrap, onWordWrapToggle, onFormat, formatting }) {
    const bar = useRef(null)
    const [compact, setCompact] = useState(false)
    useLayoutEffect(() => {
        const element = bar.current
        function update() {
            if (!element.clientWidth) return
            const style = getComputedStyle(element)
            const button = parseFloat(style.getPropertyValue("--workspace-icon-button-size"))
            const gap = parseFloat(style.getPropertyValue("--workspace-control-gap"))
            const available = element.clientWidth - parseFloat(style.paddingInlineStart) - parseFloat(style.paddingInlineEnd)
            const count = commands.length + 4
            setCompact(available < count * button + (count - 1) * gap)
        }
        update()
        const observer = new ResizeObserver(update)
        observer.observe(element)
        return () => observer.disconnect()
    }, [])

    return (
        <div ref={bar} className="editor-command-bar" id={id} data-compact={compact || undefined}>
            <div className="editor-command-buttons" role="group" aria-label="Editor commands">
                <ToolbarControlGroup compact={compact} label="More editor tools" align="end" keepOpenOn={'[aria-haspopup="dialog"]'}>
                    <EditorTextSize fontSize={fontSize} onFontSizeChange={onFontSizeChange} />
                    <Button className="icon-button editor-wrap-toggle" aria-label="Word wrap" aria-pressed={wordWrap} title={wordWrap ? "Turn word wrap off" : "Turn word wrap on"} onClick={onWordWrapToggle}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M3 5h18M3 11h14a4 4 0 0 1 0 8h-5m3-3-3 3 3 3M3 17h4" />
                        </svg>
                    </Button>
                    {commands.map(({ label, run, path, popup }) => (
                        <Button key={label} className="icon-button" aria-label={label} title={label} data-editor-popup={popup} onClick={() => {
                            const view = viewRef.current
                            if (!view) return
                            // Keep editing at the selection the command just acted on.
                            run(view)
                            if (!popup) view.focus()
                        }}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d={path} />
                            </svg>
                        </Button>
                    ))}
                    <FormatCodeButton onFormat={onFormat} formatting={formatting} />
                    <ColorPicker />
                </ToolbarControlGroup>
            </div>
        </div>
    )
}
