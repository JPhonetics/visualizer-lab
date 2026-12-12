import { useId, useRef, useState } from "react"

import Button from "../../components/ui/Button.jsx"
import CloseIcon from "../../components/ui/CloseIcon.jsx"
import { PlayIcon, QuizIcon, ResetIcon, RunIcon } from "../python/PythonControlIcons.jsx"

function HelpControl({ icon: Icon, label, children }) {
    return <div className="workspace-help-control">
        <h4><Icon />{label}</h4>
        <p>{children}</p>
    </div>
}

const pythonHelpSections = [
    { label: "Editor", heading: "Write and run code", content: <>
        <p>To run a function, add a call below its definition. For example, <code>running_total([3, 5, 2, 8])</code>.</p>
        <div className="workspace-help-controls">
            <HelpControl icon={RunIcon} label="Run">Runs your code and records its steps. The first run needs an internet connection to load Python.</HelpControl>
            <HelpControl icon={ResetIcon} label="Reset">Clears the current run and its results. Your code stays in the Editor.</HelpControl>
            <HelpControl icon={QuizIcon} label="Quiz">Predict what a step will do, then select <strong>Check prediction</strong> or <strong>Show answer</strong>. You can also guess the return value when prompted.</HelpControl>
        </div>
        <section className="workspace-help-topic">
            <h4>Editing tools</h4>
            <p>Use the lower toolbar to adjust text size and wrap, indent or comment lines, find and replace text, or jump to a line. Your draft is saved in this browser.</p>
        </section>
        <section className="workspace-help-topic">
            <h4>If a run stops</h4>
            <p>Read the error message and check the highlighted line. If you reach the run limit, try a smaller input or check whether the loop can finish.</p>
        </section>
    </> },
    { label: "Explanation", heading: "Read the current line", content: <>
        <p>After you run code, the Editor highlights the selected line. <strong>Explanation</strong> describes what that line does and how its Python syntax works.</p>
        <p>Look under <strong>What this means</strong> for the values in this run. For example, <code>total += number</code> adds the current <code>number</code> to <code>total</code>. The explanation shows the actual numbers used on that step.</p>
        <p>Drag the divider to resize this panel or select its heading to collapse it.</p>
    </> },
    { label: "Execution", heading: "Follow the steps", content: <>
        <p>Use <strong>Next</strong> or <strong>Back</strong>, or choose a step from the list. Select the current step in the list header to collapse or reopen it.</p>
        <div className="workspace-help-controls">
            <HelpControl icon={PlayIcon} label="Play">Advances through the recorded steps automatically. <strong>Pause</strong> stops on the current step.</HelpControl>
            <HelpControl icon={ResetIcon} label="Restart walkthrough">Goes back to the first recorded step. Select <strong>Run</strong> in the Editor to record new steps.</HelpControl>
        </div>
        <section className="workspace-help-topic">
            <h4>Terminal output and return values</h4>
            <p><code>print()</code> writes to Terminal output. <code>return</code> sends a value back to the caller. You can see that value in the return step.</p>
        </section>
    </> },
    { label: "Call Stack", heading: "What is the call stack?", content: <>
        <p>When one function calls another, it waits for that call to finish. <strong>Call Stack &amp; Variables</strong> shows the waiting calls above the one running now. Open a call to see its arguments and variables.</p>
        <p>A highlighted card shows a value created or updated on the selected step. Select a step number on a card to jump to a step that changed it.</p>
        <p>When two values have the same displayed address, they refer to the same object. Try <strong>Shared list</strong> to see what happens when two names share a list and one name points to a copy.</p>
    </> },
    { label: "Complexity", heading: "How do I read Big O?", content: <>
        <p><strong>Complexity</strong> helps you think about what happens as the input gets bigger. <strong>Time</strong> describes how the work grows. <strong>Space</strong> describes how the extra memory grows.</p>
        <p>For Running total, <strong>Input size</strong> shows that <code>n</code> is 4 for the default list. The loop visits each item once, so its time grows linearly, <code>O(n)</code>. Its extra space stays about the same as the list grows, <code>O(1)</code> · Constant.</p>
        <section className="workspace-help-topic">
            <h4>Worst-case time</h4>
            <p>Most templates show how the work grows for the inputs that take the most work at each input size. For Linear search, the worst case checks every item because the target is last or missing. Templates labeled <strong>Expected time</strong> use an average under the stated assumptions.</p>
        </section>
        <section className="workspace-help-topic">
            <h4>Run metrics</h4>
            <p>Line visits count how often Python reaches a line. Click a line in the visit list to step through each visit, then wrap back to the first. Run the same template with different inputs to compare how much work it records.</p>
            <p>Execution time and peak Python memory include the work of recording the steps. Measurement starts after Python loads.</p>
        </section>
    </> },
    { label: "Templates", heading: "Try an example", content: <>
        <p>Choose a template to load its code into the Editor. Hover over, focus, or tap the information icon beside its name to see what it teaches and where it’s used. Copy any code you want to keep before switching templates.</p>
        <p>Start with <strong>Running total</strong>. Run it once, then use <strong>Example inputs</strong> to choose a different list. The picker updates the function call in the Editor. Select <strong>Run</strong> again to see what changed.</p>
    </> },
]

const frontendHelpSections = [
    { label: "Languages", heading: "How the three tabs work together", content: <>
        <p>Add each example to its matching editor tab, then click the button in Preview.</p>
        <ol className="workspace-help-examples">
            <li><strong>HTML</strong> adds the button.
                <pre><code>{'<button id="demo">Click me</button>'}</code></pre>
            </li>
            <li><strong>CSS</strong> gives the button purple text.
                <pre><code>{"#demo { color: purple; }"}</code></pre>
            </li>
            <li><strong>JavaScript</strong> changes the text when you click.
                <pre><code>{'const button = document.querySelector("#demo")\nbutton.onclick = () => {\n    button.textContent = "Hello!"\n}'}</code></pre>
            </li>
        </ol>
        <p>Change the text, color, or click response one at a time and see what happens.</p>
    </> },
    { label: "Editor", heading: "Formatting and keyboard shortcuts", content: <>
        <p><strong>Format code</strong> formats the active tab using four spaces per indentation level. Undo restores the original code in one step. Incomplete or invalid syntax can prevent formatting.</p>
        <p><strong>Word wrap</strong> fits long lines to the editor width without editing the code. Beside a line number, click <strong>−</strong> to fold a block or <strong>+</strong> to unfold it.</p>
        <p><strong>Text size</strong> applies to the Editor and is remembered in this browser. Use the toolbar to indent, comment, undo, find and replace text, or jump to a line.</p>
        <h4>Keyboard shortcuts</h4>
        <ul>
            <li><kbd>Ctrl/Cmd + ]</kbd> indents selected lines by four spaces. <kbd>Ctrl/Cmd + [</kbd> outdents.</li>
            <li><kbd>Tab</kbd> and <kbd>Shift + Tab</kbd> move focus out of the editor. Arrow keys switch language tabs when a tab is focused.</li>
            <li><kbd>Ctrl/Cmd + Z</kbd> undoes. Redo uses <kbd>Ctrl + Y</kbd> on Windows/Linux or <kbd>Cmd + Shift + Z</kbd> on Mac.</li>
            <li><kbd>Ctrl/Cmd + F</kbd> opens Find and Replace. <kbd>Ctrl/Cmd + Alt + G</kbd> jumps to a line in the active language.</li>
            <li>Fold or unfold the current block with <kbd>Ctrl + Shift + [</kbd> or <kbd>Ctrl + Shift + ]</kbd>. On Mac, use <kbd>Cmd + Option</kbd> with the bracket keys.</li>
        </ul>
    </> },
    { label: "Projects", heading: "Saving your work", content: <>
        <p>Your current project autosaves in this browser after a short pause. Save updates its linked saved copy, or creates one the first time. Save As creates another named copy.</p>
        <p>Templates replace the current project after confirmation and preserve saved copies. Export a project as JSON for a backup, and use <strong>Import JSON</strong> to open a Visualizer Lab project file.</p>
        <p>Work is local to this browser and site. Clearing site data removes it. If another workspace tab pauses saving, copy unsaved code before refreshing.</p>
    </> },
    { label: "Preview", heading: "Inspect and test the page", content: <>
        <p>Preview updates after a short pause. Toggle <strong>CSS</strong> or <strong>JS</strong> to see what each layer contributes. <strong>Reload</strong> restarts Preview with the current code.</p>
        <p>Switch between desktop, tablet, and phone widths to check your layout. <strong>Open in new tab</strong> shows a snapshot of your current code. Keep the original workspace open if you want to refresh that snapshot.</p>
        <p>Use <strong>Box Model</strong> to inspect an element and try spacing changes in Preview. To keep an adjustment, make it in your CSS.</p>
        <p>Open the <strong>Console</strong> to see JavaScript messages and errors from your page.</p>
    </> },
]

function HelpSections({ title, sections }) {
    const id = useId()
    const [active, setActive] = useState(0)

    function navigate(event) {
        const last = sections.length - 1
        const destinations = {
            ArrowLeft: active === 0 ? last : active - 1,
            ArrowRight: active === last ? 0 : active + 1,
            Home: 0,
            End: last,
        }
        const next = destinations[event.key]
        if (typeof next !== "number") return
        event.preventDefault()
        setActive(next)
        event.currentTarget.children[next].focus()
    }

    return <>
        <div className="workspace-help-tabs" role="tablist" aria-label={`${title} sections`} onKeyDown={navigate}>
            {sections.map(({ label }, index) =>
                <Button key={label} role="tab" id={`${id}-tab-${index}`} aria-selected={active === index}
                    aria-controls={`${id}-panel-${index}`} tabIndex={active === index ? 0 : -1}
                    onClick={() => setActive(index)}>{label}</Button>,
            )}
        </div>
        {sections.map(({ heading, content, label }, index) =>
            <section key={label} role="tabpanel" id={`${id}-panel-${index}`} aria-labelledby={`${id}-tab-${index}`}
                tabIndex={0} hidden={active !== index}>
                <h3>{heading}</h3>
                {content}
            </section>,
        )}
    </>
}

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
            <dialog className="workspace-info-dialog workspace-tabbed-help-dialog"
                ref={dialog} aria-labelledby={titleId}>
                <div className="workspace-info-dialog-heading">
                    <h2 id={titleId}>{title}</h2>
                    <Button className="icon-button" aria-label={isPython ? "Close Python help" : "Close editor help"} title="Close" onClick={() => dialog.current.close()}><CloseIcon /></Button>
                </div>
                <HelpSections key={title} title={title} sections={isPython ? pythonHelpSections : frontendHelpSections} />
            </dialog>
        </>
    )
}
