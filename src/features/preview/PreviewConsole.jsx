import { useId, useLayoutEffect, useRef, useState } from "react"

import Button from "../../components/ui/Button.jsx"

const levels = new Set(["log", "info", "warn", "error", "debug"])
const maxEntries = 200

export default function PreviewConsole({ frameRef, isJsEnabled }) {
    const [expanded, setExpanded] = useState(false)
    const [entries, setEntries] = useState([])
    const listId = useId()
    const nextId = useRef(0)
    const outputRef = useRef(null)
    const followOutput = useRef(true)

    useLayoutEffect(() => {
        if (!isJsEnabled) return
        function receive(event) {
            if (event.origin !== "null" || event.source !== frameRef.current?.contentWindow) return
            const { type, level, text } = event.data ?? {}
            if (type !== "visualizer-preview-console" || !levels.has(level) || typeof text !== "string" || text.length > 4000) return
            const entry = { id: nextId.current++, level, text }
            setEntries(current => [...current.slice(-(maxEntries - 1)), entry])
        }
        window.addEventListener("message", receive)
        return () => window.removeEventListener("message", receive)
    }, [frameRef, isJsEnabled])

    useLayoutEffect(() => {
        const output = outputRef.current
        if (expanded && followOutput.current) output.scrollTop = output.scrollHeight
    }, [entries, expanded])

    const errorCount = entries.filter(entry => entry.level === "error").length
    return (
        <section className="preview-console" aria-label="Preview console" data-expanded={expanded || undefined}>
            <div className="preview-console-header">
                <Button className="preview-console-toggle" aria-expanded={expanded} aria-controls={listId} onClick={() => setExpanded(value => !value)}>
                    <span aria-hidden="true">{expanded ? "▾" : "▸"}</span>
                    Console
                </Button>
                {errorCount > 0 && <span className="preview-console-error-count">{errorCount} {errorCount === 1 ? "error" : "errors"}</span>}
                {expanded && <Button className="preview-console-clear" disabled={!entries.length} onClick={() => {
                    followOutput.current = true
                    setEntries([])
                }}>Clear</Button>}
            </div>
            <div ref={outputRef} className="preview-console-output" id={listId} role="log" aria-label="Console output" tabIndex={expanded ? 0 : undefined} hidden={!expanded} onScroll={event => {
                const output = event.currentTarget
                followOutput.current = output.scrollHeight - output.scrollTop - output.clientHeight < 2
            }}>
                {!entries.length && <p>{isJsEnabled ? "No console messages yet." : "Preview JavaScript is off."}</p>}
                {entries.length > 0 && <ol>
                    {entries.map(({ id, level, text }) => <li key={id} data-level={level}>
                        <span>{level}</span><code>{text}</code>
                    </li>)}
                </ol>}
            </div>
        </section>
    )
}
