import { useEffect, useRef, useState, useSyncExternalStore } from "react"

import { PythonWorkspace } from "../features/python/PythonWorkspace.jsx"
import Panel from "../components/layout/Panel.jsx"
import TopBar from "../components/layout/TopBar.jsx"
import Button from "../components/ui/Button.jsx"
import CloseIcon from "../components/ui/CloseIcon.jsx"
import { getPopupGap, placePopup } from "../components/ui/popupSpacing.js"
import CodeEditor from "../features/editor/CodeEditor.jsx"
import EditorDocumentStats from "../features/editor/EditorDocumentStats.jsx"
import EditorCommandBar from "../features/editor/EditorCommandBar.jsx"
import createEditorSession from "../features/editor/editorSession.js"
import { presentationSteps } from "../features/python/explainTrace.js"
import { lessonForSource, lessonSource, pythonLessonGroups, pythonLessons } from "../features/python/lessons.js"
import PythonPrediction from "../features/python/PythonPrediction.jsx"
import { canPredict } from "../features/python/pythonPractice.js"
import PythonTraceNotes, { PythonSteps } from "../features/python/PythonTraceNotes.jsx"
import PythonTracePanel, { TrackedValues } from "../features/python/PythonTracePanel.jsx"
import { runPythonTrace } from "../features/python/runPythonTrace.js"

import "../features/python/python.css"

const draftKey = "visualizerLab.pythonDraft.v1"
const firstLesson = pythonLessons[0]

function pythonLiteral(value) {
    if (value === null) return "None"
    if (typeof value === "boolean") return value ? "True" : "False"
    if (Array.isArray(value)) return `[${value.map(pythonLiteral).join(", ")}]`
    if (typeof value === "object") return `{${Object.entries(value).map(([key, item]) =>
        `${pythonLiteral(key)}: ${pythonLiteral(item)}`).join(", ")}}`
    return JSON.stringify(value)
}

function appendCall(source, call) {
    return call.trim() ? source.trimEnd() + "\n\n" + call.trim() : source
}

function readDraft() {
    try {
        const draft = JSON.parse(localStorage.getItem(draftKey))
        if (typeof draft?.source === "string") {
            if (typeof draft.call === "string") return appendCall(draft.source, draft.call)
            if (typeof draft.entry === "string") {
                let call = draft.entry.trim() ? `${draft.entry.trim()}()` : ""
                try {
                    if (call && draft.args?.trim()) {
                        const args = JSON.parse(draft.args)
                        const inputs = Array.isArray(args) ? args.map(pythonLiteral).join(", ") : `**${pythonLiteral(args)}`
                        call = `${draft.entry.trim()}(${inputs})`
                    }
                } catch { /* Keep the old source even if the old arguments were invalid. */ }
                return appendCall(draft.source, call)
            }
            return draft.source
        }
    } catch {
        // A missing or inaccessible local draft opens the first lesson.
    }
    return lessonSource(firstLesson)
}

function TemplateInfo({ template }) {
    const trigger = useRef(null)
    const tooltip = useRef(null)
    const closeTimer = useRef(null)
    const id = `example-help-${template.id}`

    useEffect(() => () => clearTimeout(closeTimer.current), [])

    function show() {
        clearTimeout(closeTimer.current)
        const popup = tooltip.current
        if (!popup.matches(":popover-open")) popup.showPopover()

        const bounds = trigger.current.getBoundingClientRect()
        const gap = getPopupGap()
        const fitsOnRight = bounds.right + gap + popup.offsetWidth <= document.documentElement.clientWidth - gap
        placePopup(popup, bounds.right + gap, fitsOnRight ? bounds.top : bounds.bottom + gap)
    }

    function scheduleClose() {
        clearTimeout(closeTimer.current)
        closeTimer.current = setTimeout(() => {
            if (document.activeElement !== trigger.current && tooltip.current?.matches(":popover-open")) {
                tooltip.current.hidePopover()
            }
        }, 160)
    }

    return <>
        <button ref={trigger} className="python-example-info" type="button" aria-label={`About ${template.label}`}
            aria-describedby={id} onMouseEnter={show} onMouseLeave={scheduleClose} onFocus={show} onBlur={scheduleClose} onClick={show}>i</button>
        <div ref={tooltip} className="python-example-help" id={id} role="tooltip" popover="auto"
            onMouseEnter={() => clearTimeout(closeTimer.current)} onMouseLeave={scheduleClose}>
            <p><strong>What it does</strong>{template.summary}</p>
            <p><strong>Why use it</strong>{template.benefit}</p>
            <p><strong>Real-world example</strong>{template.useCase}</p>
        </div>
    </>
}

export default function PythonPage() {
    const [session, setSession] = useState(() => createEditorSession({ python: readDraft() }))
    const [result, setResult] = useState(null)
    const [index, setIndex] = useState(0)
    const [fontSize, setFontSize] = useState(15)
    const [wordWrap, setWordWrap] = useState(false)
    const [playing, setPlaying] = useState(false)
    const [practice, setPractice] = useState(false)
    const [furthestStep, setFurthestStep] = useState(0)
    const [predictions, setPredictions] = useState({})
    const [predictionAttempt, setPredictionAttempt] = useState(0)
    const [returnGuess, setReturnGuess] = useState(null)
    const [status, setStatus] = useState("")
    const [error, setError] = useState("")
    const viewRef = useRef(null)
    const visualizationRef = useRef(null)
    const pending = useRef(null)
    const { python: source } = useSyncExternalStore(session.subscribe, session.getSnapshot)
    const lesson = lessonForSource(source)
    const scenarioSource = lesson && [lesson.call, ...(lesson.scenarios ?? []).map(scenario => scenario.call)]
        .some(call => source.trim() === lessonSource(lesson, call).trim())
    const trace = result?.source === source ? result : null
    const presentation = trace ? presentationSteps(trace) : null
    const rawIndex = presentation?.indices[index]
    const step = trace?.steps[rawIndex]
    const length = presentation?.indices.length ?? 0
    const finalStep = index === length - 1
    const finalAnswer = trace?.steps.at(-1)?.result
    const practiceReturn = practice && canPredict(finalAnswer)
    const revealed = raw => Object.hasOwn(predictions, raw) || (raw === trace?.steps.length - 1 && returnGuess !== null)
    const conceal = practice && step && !revealed(rawIndex)
        && !["error", "limit", "exception"].includes(step.event)
        && (step.event !== "finish" || Boolean(step.result))
    const returnRevealed = trace && revealed(trace.steps.length - 1)
    const runStatus = result && !trace ? "Code changed. Run again to update the trace." : ""

    useEffect(() => {
        document.title = "Python - Visualizer Lab"
        return () => pending.current?.abort()
    }, [])

    useEffect(() => {
        try { localStorage.setItem(draftKey, JSON.stringify({ source })) }
        catch { /* The draft can still be edited while storage is unavailable. */ }
    }, [source])

    useEffect(() => {
        if (!playing || !trace || index >= length - 1) return
        const timeout = setTimeout(() => {
            setIndex(index + 1)
            if (index + 1 === length - 1) setPlaying(false)
        }, 2000)
        return () => clearTimeout(timeout)
    }, [index, length, playing, trace])

    function clearPredictions() {
        setPredictionAttempt(attempt => attempt + 1)
        setFurthestStep(0)
        setPredictions({})
        setReturnGuess(null)
    }

    function togglePractice() {
        setPlaying(false)
        setIndex(0)
        clearPredictions()
        setPractice(current => !current)
    }

    function clearRun() {
        pending.current?.abort()
        pending.current = null
        setResult(null)
        setIndex(0)
        setPlaying(false)
        setStatus("")
        setError("")
        clearPredictions()
    }

    function chooseScenario(scenario) {
        if (!scenarioSource) return
        const view = viewRef.current
        if (!view) return
        const from = source.indexOf(lesson.source.trim()) + lesson.source.trim().length
        setPlaying(false)
        setError("")
        view.dispatch({ changes: { from, to: source.length, insert: "\n\n" + scenario.call } })
    }

    function loadLesson(id) {
        const next = pythonLessons.find(item => item.id === id)
        if (!next) return
        if (source.trim() && !scenarioSource && !trace?.lessonId && !window.confirm("Replace your current Python draft with this example?")) return
        clearRun()
        setSession(createEditorSession({ python: lessonSource(next) }))
    }

    async function run() {
        const previous = result
        clearRun()
        if (!source.trim()) {
            setError("Enter some Python code before running.")
            return
        }
        if (source.length > 20000) {
            setError("This workspace supports 20,000 characters of Python code.")
            return
        }
        const controller = new AbortController()
        pending.current = controller
        setStatus("Loading Python…")
        try {
            const output = await runPythonTrace({ source }, {
                signal: controller.signal,
                onRunning: () => setStatus("Recording execution…"),
            })
            if (pending.current === controller) {
                const definition = (text, line) => text.split("\n").slice(0, line - 1).join("\n").trimEnd()
                const comparison = previous?.callLine && output.callLine && previous.entry === output.entry
                    && previous.call !== output.call
                    && definition(previous.source, previous.callLine) === definition(source, output.callLine)
                    && previous.steps.at(-1).event === "finish"
                    ? { call: previous.call, visits: Object.values(previous.visits).reduce((total, count) => total + count, 0) }
                    : null
                const lessonId = lesson?.entry === output.entry && lesson.source.trim() === definition(source, output.callLine).trim()
                    ? lesson.id : undefined
                setResult({ ...output, source, comparison, lessonId })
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
        const target = Math.max(0, Math.min(length - 1, next))
        setIndex(target)
        if (practice) setFurthestStep(current => Math.max(current, target))
    }

    return (
        <div className="app-shell python-page">
            <TopBar />
            <main className="python-main">
                <PythonWorkspace examples={
                    <div className="python-examples">
                        {scenarioSource && lesson.scenarios && <div className="python-scenarios">
                            <strong>Try different inputs</strong>
                            {lesson.scenarios.map(scenario => <Button key={scenario.label}
                                aria-pressed={source.trim() === lessonSource(lesson, scenario.call).trim()} onClick={() => chooseScenario(scenario)}>
                                {scenario.label}
                            </Button>)}
                        </div>}
                        {Object.entries(pythonLessonGroups).map(([group, examples]) => <details className="python-template-group" key={group} open>
                            <summary>{group}</summary>
                            {examples.map(item => <div className="python-example-option" key={item.id}>
                                <Button className="python-template-button" data-example={item.id} title={item.label}
                                    aria-current={lesson?.id === item.id || undefined} onClick={() => loadLesson(item.id)}>
                                    {item.label}
                                </Button>
                                <TemplateInfo template={item} />
                            </div>)}
                        </details>)}
                    </div>
                } editorControls={
                    <div className="python-editor-header panel-controls">
                        <Button className="icon-button python-quiz-toggle" aria-label="Quiz" aria-pressed={practice}
                            title={practice ? "Turn Quiz off" : "Turn Quiz on"} onClick={togglePractice}>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
                                strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M9 5H6a2 2 0 0 0-2 2v13a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V7a2 2 0 0 0-2-2h-3M9 13l2 2 4-4" />
                                <rect x="9" y="3" width="6" height="4" rx="1" />
                            </svg>
                        </Button>
                        {status
                            ? <Button className="icon-button" aria-label="Cancel" title="Cancel" onClick={clearRun}><CloseIcon /></Button>
                            : <Button className="icon-button" aria-label="Run" title="Run" onClick={run}>
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
                                    strokeLinejoin="round" aria-hidden="true"><path d="M8 5l12 7-12 7Z" /></svg>
                            </Button>}
                        <Button className="icon-button" aria-label="Reset" title="Reset" onClick={clearRun} disabled={!status && !result && !error}>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
                                strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M4 4v6h6M4.5 10a8 8 0 1 1 1 7" />
                            </svg>
                        </Button>
                    </div>
                } editor={<>
                        {practiceReturn && !finalStep && (!returnRevealed || returnGuess !== null) &&
                            <div className="python-return-setup">
                                <PythonPrediction key={predictionAttempt} heading="Predict the return"
                                    prompt="What do you think the function will return?" locked={returnGuess !== null} onSubmit={setReturnGuess} />
                            </div>}
                        <Panel className="editor-panel python-editor-panel">
                            <EditorCommandBar language="python" viewRef={viewRef} fontSize={fontSize} onFontSizeChange={setFontSize}
                                wordWrap={wordWrap} onWordWrapToggle={() => setWordWrap(current => !current)} />
                            <div className="editor-language-panel">
                                <CodeEditor language="python" session={session} viewRef={viewRef} fontSize={fontSize} wordWrap={wordWrap} traceLine={step?.line} traceCallLine={presentation?.starting && index === 0 ? trace.callLine : null} />
                            </div>
                            <EditorDocumentStats session={session} language="python" />
                            {runStatus && <p className="python-run-status" role="status">{runStatus}</p>}
                            {error && <p className="python-run-status python-error" role="alert">{error}</p>}
                        </Panel>
                    </>} execution={<>
                        <section ref={visualizationRef} className="python-visualization" aria-label="Execution visualization">
                            <PythonTracePanel trace={trace} index={index} presentation={presentation} playing={playing} onSeek={seek} status={status}
                                onStartOver={() => {
                                    seek(0)
                                    clearPredictions()
                                }}
                                practice={practice} predictionAttempt={predictionAttempt} conceal={conceal} submission={finalStep ? (returnGuess ?? predictions[rawIndex]) : predictions[rawIndex]}
                                onPrediction={guess => setPredictions(current => ({ ...current, [rawIndex]: guess }))} onPlay={() => {
                                if (playing) setPlaying(false)
                                else {
                                    if (index === length - 1) setIndex(0)
                                    setPlaying(true)
                                }
                            }}>
                                <PythonSteps trace={trace} index={index} presentation={presentation} onSeek={seek}
                                    visibleThrough={practice ? furthestStep : null} />
                            </PythonTracePanel>
                        </section>
                    </>} notes={<PythonTraceNotes trace={trace} presentation={presentation} lesson={trace && trace.lessonId !== lesson?.id ? null : lesson} onSeek={seek}
                        showObservations={!practice || (finalStep && !conceal)} />}
                    tracking={trace ? <TrackedValues trace={trace} index={index} presentation={presentation} conceal={conceal} onSeek={seek} /> : null} />
            </main>
        </div>
    )
}
