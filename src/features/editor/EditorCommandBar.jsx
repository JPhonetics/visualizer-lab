import { indentLess, indentMore, toggleComment } from "@codemirror/commands"

import Button from "../../components/ui/Button.jsx"

const commands = [
    { label: "Indent", run: indentMore, path: "M3 4h18M3 20h18M12 9h9m-9 6h9M3 12h5m-2-2 2 2-2 2" },
    { label: "Outdent", run: indentLess, path: "M3 4h18M3 20h18M12 9h9m-9 6h9M8 12H3m2-2-2 2 2 2" },
    { label: "Toggle comment", run: toggleComment, path: "M21 15a2 2 0 0 1-2 2H9l-5 4V5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2ZM8 8h9m-9 4h6" },
]

export default function EditorCommandBar({ viewRef }) {
    return (
        <div className="editor-command-bar">
            <div className="editor-command-actions" role="group" aria-label="Editor commands">
                {commands.map(({ label, run, path }) => (
                    <Button key={label} className="icon-button" aria-label={label} title={label} onClick={() => {
                        const view = viewRef.current
                        if (!view) return
                        // Keep editing at the selection the command just acted on.
                        run(view)
                        view.focus()
                    }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d={path} />
                        </svg>
                    </Button>
                ))}
            </div>
            <p id="frontend-editor-note" className="editor-stage-note">Current Work saves locally. Preview updates after a short pause.</p>
        </div>
    )
}
