import { useId, useRef } from "react"

import Button from "../../components/ui/Button.jsx"
import CloseIcon from "../../components/ui/CloseIcon.jsx"

export default function EditorHelp() {
    const dialog = useRef(null)
    const titleId = useId()

    return (
        <>
            <Button className="icon-button" aria-label="Editor help" title="Help and keyboard shortcuts" aria-haspopup="dialog" onClick={() => dialog.current.showModal()}>
                <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.8" />
                    <path d="M9.5 9a2.6 2.6 0 1 1 4.2 2.1c-1.1.8-1.7 1.2-1.7 2.4m0 3v.01" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
            </Button>
            <dialog className="workspace-info-dialog" ref={dialog} aria-labelledby={titleId}>
                <div className="workspace-info-dialog-heading">
                    <h2 id={titleId}>Editor help</h2>
                    <Button className="icon-button" aria-label="Close editor settings" title="Close" onClick={() => dialog.current.close()}><CloseIcon /></Button>
                </div>
                <h3>Editing and keyboard shortcuts</h3>
                <ul>
                    <li><kbd>Ctrl/Cmd + ]</kbd> indents selected lines by four spaces; <kbd>Ctrl/Cmd + [</kbd> outdents.</li>
                    <li><kbd>Tab</kbd> and <kbd>Shift + Tab</kbd> move focus out of the editor. Arrow keys switch language tabs when a tab is focused.</li>
                    <li><kbd>Ctrl/Cmd + Z</kbd> undoes. Redo uses <kbd>Ctrl + Y</kbd> on Windows/Linux or <kbd>Cmd + Shift + Z</kbd> on Mac.</li>
                    <li><kbd>Ctrl/Cmd + F</kbd> opens Find and Replace. <kbd>Ctrl/Cmd + Alt + G</kbd> jumps to a line in the active language.</li>
                </ul>
                <h3>Saving your work</h3>
                <p>Current Work autosaves in this browser after a short pause. Save updates its linked saved copy, or creates one the first time. Save As creates another named copy.</p>
                <p>Work is local to this browser and site. Clearing site data removes it. The whole library is limited to about 2 MB of text. Another workspace tab can pause saving to prevent overwrites; copy unsaved code before refreshing a conflicted tab.</p>
                <h3>Preview and templates</h3>
                <p>Preview updates after typing. Reload reruns your code without clearing the editor. CSS toggles the CSS editor layer; JS off blocks all Preview scripts.</p>
                <p>Templates replace Current Work after confirmation and preserve saved copies. Standalone Preview is a fixed snapshot; refreshing it needs the original workspace to stay open and unrefreshed.</p>
                <p>Text size changes only the editor, and is remembered in this browser. Format code is not available yet.</p>
            </dialog>
        </>
    )
}
