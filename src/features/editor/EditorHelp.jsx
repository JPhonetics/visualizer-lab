import { useId, useRef } from "react"

import Button from "../../components/ui/Button.jsx"
import CloseIcon from "../../components/ui/CloseIcon.jsx"

export default function EditorHelp({ language } = {}) {
    const dialog = useRef(null)
    const titleId = useId()
    const isPython = language === "python"
    const title = isPython ? "Python help" : "Editor help"

    return (
        <>
            <Button className="icon-button editor-help-trigger" aria-label={title} title={isPython ? title : "Help and keyboard shortcuts"} aria-haspopup="dialog" onClick={() => dialog.current.showModal()}>
                <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.8" />
                    <path d="M9.5 9a2.6 2.6 0 1 1 4.2 2.1c-1.1.8-1.7 1.2-1.7 2.4m0 3v.01" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
            </Button>
            <dialog className="workspace-info-dialog" ref={dialog} aria-labelledby={titleId}>
                <div className="workspace-info-dialog-heading">
                    <h2 id={titleId}>{title}</h2>
                    <Button className="icon-button" aria-label={isPython ? "Close Python help" : "Close editor help"} title="Close" onClick={() => dialog.current.close()}><CloseIcon /></Button>
                </div>
                {isPython ? <>
                    <h3>Run Python</h3>
                    <p>Choose a template or write code in the Editor. Select <strong>Run</strong>, then pick a step in Execution or use the playback controls. <strong>Call Stack & Variables</strong> shows the active calls and their values.</p>
                    <h3>What is the call stack?</h3>
                    <p>When one function calls another, it waits for that call to finish. The call stack shows the waiting calls above the one running now. Open a call to see the values inside it.</p>
                    <h3>How do I read Big O?</h3>
                    <p>Imagine giving the same code more items. Time complexity describes how its work grows. Extra space describes how much more memory it needs while it runs.</p>
                    <p><code>O(1)</code> stays roughly steady. <code>O(n)</code> grows with the number of items. <code>O(log n)</code> grows slowly when each step cuts the problem down by a fixed fraction.</p>
                    <h3>Quiz</h3>
                    <p>Turn on <strong>Quiz</strong> to predict what Python will do before new values are revealed. Check your guess one step at a time or save a guess for the final return value.</p>
                </> : <>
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
                </>}
            </dialog>
        </>
    )
}
