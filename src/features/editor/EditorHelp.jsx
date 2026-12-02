import { useId, useRef } from "react"

import Button from "../../components/ui/Button.jsx"
import CloseIcon from "../../components/ui/CloseIcon.jsx"

export default function EditorHelp() {
    const dialog = useRef(null)
    const titleId = useId()

    return (
        <>
            <Button className="icon-button editor-help-trigger" aria-label="Editor help" title="Help and keyboard shortcuts" aria-haspopup="dialog" onClick={() => dialog.current.showModal()}>
                <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.8" />
                    <path d="M9.5 9a2.6 2.6 0 1 1 4.2 2.1c-1.1.8-1.7 1.2-1.7 2.4m0 3v.01" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
            </Button>
            <dialog className="workspace-info-dialog" ref={dialog} aria-labelledby={titleId}>
                <div className="workspace-info-dialog-heading">
                    <h2 id={titleId}>Editor help</h2>
                    <Button className="icon-button" aria-label="Close editor help" title="Close" onClick={() => dialog.current.close()}><CloseIcon /></Button>
                </div>
                <h3>How the three tabs work together</h3>
                <ol>
                    <li><strong>HTML</strong> adds elements. Try <code>{"<button id=\"demo\">Click me</button>"}</code>.</li>
                    <li><strong>CSS</strong> styles those elements. Try <code>{"#demo { color: purple; }"}</code>.</li>
                    <li><strong>JavaScript</strong> adds behavior. Try <code>{'document.querySelector("#demo").onclick = (event) => { event.currentTarget.textContent = "Hello!" }'}</code> and click the button in Preview.</li>
                </ol>
                <p>Preview updates after a short pause. Turn CSS or JS off to see what that layer contributes. Reload starts the Preview again from the current code.</p>
                <h3>Formatting and keyboard shortcuts</h3>
                <p><strong>Format code</strong> formats the active tab using four spaces per indentation level. Undo restores the original code in one step. Incomplete or invalid syntax can prevent formatting.</p>
                <p><strong>Word wrap</strong> fits long lines to the editor width without editing the code. Beside a line number, click <strong>−</strong> to fold a block or <strong>+</strong> to unfold it.</p>
                <ul>
                    <li><kbd>Ctrl/Cmd + ]</kbd> indents selected lines by four spaces; <kbd>Ctrl/Cmd + [</kbd> outdents.</li>
                    <li><kbd>Tab</kbd> and <kbd>Shift + Tab</kbd> move focus out of the editor. Arrow keys switch language tabs when a tab is focused.</li>
                    <li><kbd>Ctrl/Cmd + Z</kbd> undoes. Redo uses <kbd>Ctrl + Y</kbd> on Windows/Linux or <kbd>Cmd + Shift + Z</kbd> on Mac.</li>
                    <li><kbd>Ctrl/Cmd + F</kbd> opens Find and Replace. <kbd>Ctrl/Cmd + Alt + G</kbd> jumps to a line in the active language.</li>
                    <li>Fold or unfold the current block with <kbd>Ctrl + Shift + [</kbd> or <kbd>Ctrl + Shift + ]</kbd>. On Mac, use <kbd>Cmd + Option</kbd> with the bracket keys.</li>
                </ul>
                <h3>Saving your work</h3>
                <p>Current Work autosaves in this browser after a short pause. Save updates its linked saved copy, or creates one the first time. Save As creates another named copy.</p>
                <p>Work is local to this browser and site. Clearing site data removes it. Export a project as JSON to keep a backup you can import later. If another workspace tab pauses saving, copy unsaved code before refreshing.</p>
                <h3>Preview and templates</h3>
                <p>Templates replace Current Work after confirmation and preserve saved copies. Standalone Preview is a fixed snapshot; refreshing it needs the original workspace to stay open and unrefreshed.</p>
                <p>Text size changes only the editor and is remembered in this browser.</p>
            </dialog>
        </>
    )
}
