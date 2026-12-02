import { useId, useLayoutEffect, useRef, useState } from "react"

import Button from "../../components/ui/Button.jsx"

const levels = new Set(["log", "info", "warn", "error", "debug"])
const maxEntries = 200
const minSize = 10
const maxSize = 40
const clampSize = value => Math.max(minSize, Math.min(maxSize, Math.round(value)))

export default function PreviewConsole({ frameRef, isJsEnabled }) {
    const [expanded, setExpanded] = useState(false)
    const [size, setSize] = useState(100 / 3)
    const [entries, setEntries] = useState([])
    const listId = useId()
    const nextId = useRef(0)
    const outputRef = useRef(null)
    const followOutput = useRef(true)
    const consoleRef = useRef(null)
    const resize = useRef(null)

    useLayoutEffect(() => () => {
        if (resize.current) cancelAnimationFrame(resize.current.frame)
    }, [])

    function startResize(event) {
        if (event.button !== 0 || resize.current) return
        const height = consoleRef.current.parentElement.clientHeight
        if (!height) return
        resize.current = { id: event.pointerId, height, startY: event.clientY, next: size, frame: 0 }
        event.currentTarget.setPointerCapture(event.pointerId)
    }

    function moveResize(event) {
        const drag = resize.current
        if (drag?.id !== event.pointerId) return
        drag.next = clampSize(size + (drag.startY - event.clientY) / drag.height * 100)
        if (drag.frame) return
        const handle = event.currentTarget
        drag.frame = requestAnimationFrame(() => {
            drag.frame = 0
            displaySize(handle, drag.next)
        })
    }

    function displaySize(handle, value) {
        consoleRef.current.style.setProperty("--preview-console-size", `${value}%`)
        handle.setAttribute("aria-valuenow", Math.round(value))
    }

    function finishResize(event) {
        const drag = resize.current
        if (drag?.id !== event.pointerId) return
        cancelAnimationFrame(drag.frame)
        resize.current = null
        displaySize(event.currentTarget, drag.next)
        setSize(drag.next)
    }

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
    }, [entries, expanded, size])

    const errorCount = entries.filter(entry => entry.level === "error").length
    return (
        <section ref={consoleRef} className="preview-console" aria-label="Preview console" data-expanded={expanded || undefined}
            style={{ "--preview-console-size": `${size}%` }}>
            {expanded && <div className="preview-console-resize" role="separator" aria-label="Resize Preview console"
                aria-orientation="horizontal" aria-controls={listId} aria-valuemin={minSize} aria-valuemax={maxSize} aria-valuenow={Math.round(size)} tabIndex={0}
                onPointerDown={startResize} onPointerMove={moveResize} onLostPointerCapture={finishResize}
                onKeyDown={event => {
                    const next = { ArrowUp: size + 1, ArrowDown: size - 1, Home: minSize, End: maxSize }[event.key]
                    if (next === undefined) return
                    event.preventDefault()
                    setSize(clampSize(next))
                }} />}
            <div className={expanded ? "preview-console-header" : "preview-console-header pane-count"}>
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
