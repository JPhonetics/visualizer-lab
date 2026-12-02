import { useEffect, useRef, useState, useSyncExternalStore } from "react"

import Panel from "../components/layout/Panel.jsx"
import TopBar from "../components/layout/TopBar.jsx"
import Button from "../components/ui/Button.jsx"
import CodeEditor from "../features/editor/CodeEditor.jsx"
import createEditorSession from "../features/editor/editorSession.js"
import { matchingLesson, pythonLessons } from "../features/python/lessons.js"
import PythonTraceNotes from "../features/python/PythonTraceNotes.jsx"
import PythonTracePanel from "../features/python/PythonTracePanel.jsx"
import { runPythonTrace } from "../features/python/runPythonTrace.js"

import "../features/python/python.css"

const draftKey = "visualizerLab.pythonDraft.v1"
const firstLesson = pythonLessons[0]

function readDraft() {
    try {
        const draft = JSON.parse(localStorage.getItem(draftKey))
        if (["source", "entry", "args"].every(key => typeof draft?.[key] === "string")) return draft
    } catch {
        // A missing or inaccessible local draft opens the first lesson.
    }
    return firstLesson
}

export default function PythonPage() {
    const [initial] = useState(readDraft)
    const [session, setSession] = useState(() => createEditorSession({ python: initial.source }))
    const [entry, setEntry] = useState(initial.entry)
    const [args, setArgs] = useState(initial.args)
    const [selected, setSelected] = useState(() => matchingLesson(initial.source, initial.entry)?.id ?? firstLesson.id)
    const [result, setResult] = useState(null)
    const [index, setIndex] = useState(0)
    const [playing, setPlaying] = useState(false)
    const [status, setStatus] = useState("")
    const [error, setError] = useState("")
    const viewRef = useRef(null)
    const visualizationRef = useRef(null)
    const pending = useRef(null)
    const { python: source } = useSyncExternalStore(session.subscribe, session.getSnapshot)
    const lesson = matchingLesson(source, entry.trim())
    const trace = result?.source === source && result.entry === entry && result.args === args ? result : null
    const step = trace?.steps[index]
    const runStatus = result && !trace ? "Code or arguments changed. Run again to update the trace." : ""

    useEffect(() => {
        document.title = "Python - Visualizer Lab"
        return () => pending.current?.abort()
    }, [])

    useEffect(() => {
        try { localStorage.setItem(draftKey, JSON.stringify({ source, entry, args })) }
        catch { /* The draft can still be edited while storage is unavailable. */ }
    }, [source, entry, args])

    useEffect(() => {
        if (!playing || !trace || index >= trace.steps.length - 1) return
        const timeout = setTimeout(() => {
            setIndex(index + 1)
            if (index + 1 === trace.steps.length - 1) setPlaying(false)
        }, 950)
        return () => clearTimeout(timeout)
    }, [index, playing, trace])

    function clearRun() {
        pending.current?.abort()
        pending.current = null
        setResult(null)
        setIndex(0)
        setPlaying(false)
        setStatus("")
        setError("")
    }

    function changeInput(update, value) {
        setPlaying(false)
        setError("")
        update(value)
    }

    function loadLesson() {
        const next = pythonLessons.find(item => item.id === selected)
        if (!next) return
        if (source.trim() && !lesson && !window.confirm("Replace your current Python draft with this example?")) return
        clearRun()
        setSession(createEditorSession({ python: next.source }))
        setEntry(next.entry)
        setArgs(next.args)
    }

    async function run() {
        const comparison = result?.source === source && result.entry === entry && result.args !== args && !result.limited
            && result.steps.at(-1).event === "finish"
            ? { args: result.args, visits: Object.values(result.visits).reduce((total, count) => total + count, 0) }
            : null
        clearRun()
        let parameters
        try {
            if (!source.trim()) throw new Error("Enter some Python code before running.")
            if (source.length > 16000 || args.length > 4000) throw new Error("This workspace supports 16,000 characters of code and 4,000 characters of arguments.")
            if (entry.trim()) {
                parameters = JSON.parse(args.trim() || "[]")
                if (!parameters || typeof parameters !== "object") throw new Error("Enter arguments as a JSON list or object.")
            } else parameters = []
        } catch (problem) {
            setError(problem instanceof SyntaxError ? "Arguments must be valid JSON. Try [4] or {\"n\": 4}." : problem.message)
            return
        }
        const controller = new AbortController()
        pending.current = controller
        setStatus("Loading Python…")
        try {
            const output = await runPythonTrace({ source, entry: entry.trim(), args: parameters }, {
                signal: controller.signal,
                onRunning: () => setStatus("Recording execution…"),
            })
            if (pending.current === controller) {
                setResult({ ...output, source, entry, args, comparison })
                if (window.matchMedia("(max-width: 640px)").matches) {
                    visualizationRef.current?.scrollIntoView({ block: "start" })
                }
            }
        } catch (problem) {
            if (!controller.signal.aborted) setError(problem.message)
        } finally {
            if (pending.current === controller) {
                pending.current = null
                setStatus("")
            }
        }
    }

    function seek(next) {
        setPlaying(false)
        setIndex(Math.max(0, Math.min(trace.steps.length - 1, next)))
    }

    return (
        <div className="app-shell python-page">
            <TopBar />
            <main className="python-main">
                <div className="python-workspace">
                    <aside className="python-setup" aria-label="Python setup">
                        <h1>Python Visualizer</h1>
                        <label htmlFor="python-example">Example</label>
                        <div className="python-example-row">
                            <select id="python-example" value={selected} onChange={event => setSelected(event.target.value)}>
                                {pythonLessons.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
                            </select>
                            <Button onClick={loadLesson}>Load</Button>
                        </div>
                        {lesson && <p className="python-muted">{lesson.summary}</p>}
                        <label htmlFor="python-entry">Function to call</label>
                        <input id="python-entry" value={entry} onChange={event => changeInput(setEntry, event.target.value)} placeholder="Optional" spellCheck={false} />
                        <p className="python-muted">Leave blank to run the program from the top.</p>
                        <label htmlFor="python-args">Arguments <span className="python-muted">JSON</span></label>
                        <textarea id="python-args" value={args} onChange={event => changeInput(setArgs, event.target.value)} spellCheck={false}
                            disabled={!entry.trim()} rows={3} aria-describedby="python-args-help" />
                        <p className="python-muted" id="python-args-help">Use a list for positional arguments or an object for named arguments.</p>
                    </aside>
                    <Panel className="editor-panel python-editor-panel" header={
                        <div className="python-editor-header">
                            <h2>Python</h2>
                            <div className="panel-controls">
                                {status ? <Button onClick={clearRun}>Cancel</Button> : <Button variant="accent" onClick={run}>Run</Button>}
                                <Button onClick={clearRun} disabled={!status && !result && !error}>Reset</Button>
                            </div>
                        </div>
                    }>
                        <div className="editor-language-panel">
                            <CodeEditor language="python" session={session} viewRef={viewRef} traceLine={step?.line} />
                        </div>
                        {runStatus && <p className="python-run-status" role="status">{runStatus}</p>}
                        {error && <p className="python-run-status python-error" role="alert">{error}</p>}
                    </Panel>
                    <section ref={visualizationRef} className="python-visualization" aria-label="Execution visualization">
                        <PythonTracePanel trace={trace} index={index} playing={playing} onSeek={seek} status={status} onPlay={() => {
                            if (playing) setPlaying(false)
                            else {
                                if (index === trace.steps.length - 1) setIndex(0)
                                setPlaying(true)
                            }
                        }} />
                    </section>
                </div>
                <PythonTraceNotes trace={trace} index={index} lesson={lesson} onSeek={seek} />
            </main>
        </div>
    )
}
