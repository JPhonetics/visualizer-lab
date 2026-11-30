import { useEffect, useId, useRef, useState } from "react"

import Button from "../../components/ui/Button.jsx"
import FontSizeControl from "./FontSizeControl.jsx"

function ToolIcon({ type }) {
    const size = type === "format" ? 24 : 28
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {type === "format" ? (
            <path d="M10 5h11M10 10h8M10 15h11M10 20h8M3 6l-2 6 2 6M6 6l2 6-2 6" />
        ) : type === "size" ? (
            <path d="m2 20 5-16 5 16M4 14h6M15 7h7M18.5 3.5v7M15 17h7" />
        ) : (
            <>
                <circle cx="12" cy="12" r="11" fill="currentColor" stroke="none" />
                <path d="M12 10v7M12 6.5v.1" stroke="var(--color-surface)" strokeWidth="3" />
            </>
        )}
    </svg>
}

// Help uses a native modal; text size uses a zoom-style nonmodal popover.
// Both change presentation/help only and never replace editor documents.
export default function EditorTools({ fontSize, onFontSizeChange }) {
    const [active, setActive] = useState(null)
    const dialog = useRef(null)
    const titleId = useId()
    useEffect(() => {
        if (active && !dialog.current.open) dialog.current.showModal()
        else if (!active && dialog.current.open) dialog.current.close()
    }, [active])
    return (
        <>
            <Button className="icon-button editor-tool-button" aria-label="Format code (coming later)" title="Format code — coming later" disabled><ToolIcon type="format" /></Button>
            <FontSizeControl fontSize={fontSize} onFontSizeChange={onFontSizeChange}><ToolIcon type="size" /></FontSizeControl>
            <Button className="icon-button editor-tool-button" aria-label="Editor help" title="Help and keyboard shortcuts" aria-haspopup="dialog" onClick={() => setActive("help")}><ToolIcon type="help" /></Button>
            <dialog className="editor-tools-dialog" ref={dialog} aria-labelledby={titleId} onClose={() => setActive(null)}>
                <div className="editor-tools-dialog-heading">
                    <h2 id={titleId}>Editor help</h2>
                    <Button className="icon-button" aria-label="Close editor settings" title="Close" onClick={() => setActive(null)}>×</Button>
                </div>
                <>
                    <h3>Editing and keyboard shortcuts</h3>
                    <ul>
                        <li><kbd>Ctrl/Cmd + ]</kbd> indents selected lines by four spaces; <kbd>Ctrl/Cmd + [</kbd> outdents.</li>
                        <li><kbd>Tab</kbd> and <kbd>Shift + Tab</kbd> move focus out of the editor. Arrow keys switch language tabs when a tab is focused.</li>
                        <li><kbd>Ctrl/Cmd + Z</kbd> undoes. Redo uses <kbd>Ctrl + Y</kbd> on Windows/Linux or <kbd>Cmd + Shift + Z</kbd> on Mac.</li>
                        <li><kbd>Ctrl/Cmd + F</kbd> opens Find and Replace in the active language.</li>
                    </ul>
                    <h3>Saving your work</h3>
                    <p>Current Work autosaves in this browser after a short pause. Save updates its linked saved copy, or creates one the first time. Save As creates another named copy.</p>
                    <p>Work is local to this browser and site. Clearing site data removes it. The whole library is limited to about 2 MB of text. Another workspace tab can pause saving to prevent overwrites; copy unsaved code before refreshing a conflicted tab.</p>
                    <h3>Preview and templates</h3>
                    <p>Preview updates after typing. Reload Preview reruns your code without clearing the editor. CSS toggles the CSS editor layer; JS off blocks all Preview scripts.</p>
                    <p>Templates replace Current Work after confirmation and preserve saved copies. Standalone Preview is a fixed snapshot; refreshing it needs the original workspace to stay open and unrefreshed.</p>
                    <p>Text size changes only the editor, and is remembered in this browser. Format code is not available yet.</p>
                </>
            </dialog>
        </>
    )
}
