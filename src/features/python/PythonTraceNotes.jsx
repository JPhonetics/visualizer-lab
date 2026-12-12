import { useEffect, useRef, useState } from "react"

import { describeTraceStep } from "./explainTrace.js"

function RunComparison({ previous, current, call }) {
    const largest = Math.max(1, previous.visits, current)
    return (
        <section className="python-run-comparison" aria-label="Compare inputs">
            <h3>Compare inputs</h3>
            <dl>
                {[{ label: "Previous run:", ...previous }, { label: "This run:", call, visits: current }].map(run => (
                    <div key={run.label}>
                        <dt>{run.label} <code>{run.call.trim() || "Top-level code"}</code></dt>
                        <dd><span className="python-visit-track" aria-hidden="true"><span style={{ width: `${run.visits / largest * 100}%` }} /></span>
                            <span>{run.visits} line visits</span>
                        </dd>
                    </div>
                ))}
            </dl>
        </section>
    )
}

function formatElapsed(ms) {
    if (ms < 0.01) return "< 0.01 ms"
    if (ms < 1000) return `${ms.toLocaleString(undefined, { maximumFractionDigits: 2 })} ms`
    return `${(ms / 1000).toLocaleString(undefined, { maximumFractionDigits: 2 })} s`
}

function formatMemory(bytes) {
    if (bytes < 1024) return `${bytes.toLocaleString()} B`
    const [divisor, unit] = bytes < 1024 ** 2 ? [1024, "KiB"] : [1024 ** 2, "MiB"]
    return `${(bytes / divisor).toLocaleString(undefined, { maximumFractionDigits: 1 })} ${unit}`
}

const growthLabels = {
    "O(1)": "Constant",
    "O(log n)": "Logarithmic",
    "O(n)": "Linear",
    "O(k)": "Linear",
    "O(v)": "Linear",
    "O(n²)": "Quadratic",
    "O(n + q)": "Linear in both inputs",
    "O(v + e)": "Linear in vertices and edges",
    "O(n × m)": "Product of input sizes",
}

function ComplexityValue({ value }) {
    const label = growthLabels[value.replace(/ extra$/, "")]
    return <><code>{value}</code>{label && <> <small>· {label}</small></>}</>
}

function inputSize(trace, lesson) {
    if (!trace || !lesson?.inputSizes) return null
    const entry = trace.steps.find(step => step.event === "call" && step.stack[0]?.name === trace.entry)
    const values = new Map(entry?.stack[0].variables.filter(variable => variable.parameter)
        .map(({ name, value }) => [name, value]))
    const dimensions = lesson.inputSizes.map(([parameter, symbol, unit]) => {
        const value = values.get(parameter)
        const count = unit === "integer" ? (value?.type === "int" ? Number(value.text) : undefined) : value?.size
        return { symbol, unit, count }
    })
    if (dimensions.some(({ count }) => !Number.isSafeInteger(count) || count < 0)) return null

    const format = ({ count, unit }) => unit === "integer" ? String(count) : `${count} ${unit}${count === 1 ? "" : "s"}`
    const sizes = lesson.id === "pairs" ? dimensions.map(({ count }) => count).join(" × ") + " items"
        : dimensions.map(format).join(", ")
    const variables = dimensions.map(({ symbol, count }) => `${symbol} = ${count}`).join(", ")
    return dimensions[0].unit === "integer" ? variables : `${sizes} (${variables})`
}

function lineVisitPositions(steps, indices) {
    const positions = new Map()
    let position = 0
    steps.forEach((step, rawIndex) => {
        // Folded imports and the merged return belong to the next displayed step.
        while (position < indices.length - 1 && indices[position] < rawIndex) position++
        if (step.event !== "line") return
        const line = String(step.line)
        const visits = positions.get(line) ?? []
        visits.push(position)
        positions.set(line, visits)
    })
    return positions
}

export default function PythonTraceNotes({ trace, presentation, index, lesson, onSeek, showObservations }) {
    const [collapsed, setCollapsed] = useState(false)
    const [selectedVisit, setSelectedVisit] = useState(null)
    const estimate = trace ? lesson : null
    const size = inputSize(trace, lesson)
    const missingEstimate = trace ? "Not estimated" : "—"
    const run = showObservations ? trace : null
    const visits = run ? Object.entries(run.visits) : []
    const positions = run ? lineVisitPositions(run.steps, presentation.indices) : null
    const currentLine = selectedVisit && selectedVisit.run === run && selectedVisit.index === index
        ? selectedVisit.line : String(run?.steps[presentation.indices[index]]?.line)
    const mostVisited = Math.max(1, ...visits.map(([, count]) => count))
    const lineEvents = visits.reduce((total, [, count]) => total + count, 0)
    const metrics = [
        ["Execution time", run && (run.executionMs == null ? "Unavailable" : formatElapsed(run.executionMs))],
        ["Peak Python memory", run && (run.peakPythonBytes == null ? "Unavailable" : formatMemory(run.peakPythonBytes))],
        ["Line visits", run && lineEvents],
        ["Function calls", run?.calls],
        ["Peak active calls", run?.peakStack],
    ]

    return (
        <div className="python-notes">
            <section id="python-complexity-panel" className="python-notes-card python-complexity"
                data-collapsed={collapsed || undefined} aria-labelledby="python-complexity-title">
                <h2 id="python-complexity-title">
                    <button className="python-detail-toggle" type="button" aria-expanded={!collapsed}
                        aria-controls="python-complexity-content" onClick={() => setCollapsed(current => !current)}>
                        Complexity <span aria-hidden="true">›</span>
                    </button>
                </h2>
                <div id="python-complexity-content" className="python-complexity-content" hidden={collapsed}>
                    <dl className="python-complexity-values">
                        <div>
                            <dt>Time</dt>
                            <dd data-populated={Boolean(estimate) || undefined}>{estimate ? <ComplexityValue value={estimate.time} /> : missingEstimate}</dd>
                        </div>
                        <div>
                            <dt>Space</dt>
                            <dd data-populated={Boolean(estimate) || undefined}>{estimate ? <ComplexityValue value={estimate.space} /> : missingEstimate}</dd>
                        </div>
                        <div>
                            <dt>Input size</dt>
                            <dd data-populated={Boolean(size) || undefined}>{size ?? "—"}</dd>
                        </div>
                    </dl>
                    {trace && <div className="python-complexity-estimate">
                        {estimate ? <>
                            <p>{estimate.input}</p>
                            <p>{estimate.reason}</p>
                            {estimate.timeLabel && <p className="python-muted">{estimate.timeLabel}.</p>}
                        </> :
                            <p>Big O depends on how the algorithm grows as inputs get larger. For edited code, use the run metrics to investigate the work it does.</p>}
                    </div>}
                    <div className="python-observations">
                        {run?.limited && <p className="python-muted">Measurements reflect a partial run.</p>}
                        <dl className="python-metrics" aria-label="Run metrics">
                            {metrics.map(([label, value]) => (
                                <div key={label}>
                                    <dt>{label}</dt>
                                    <dd data-populated={value != null && value !== "Unavailable" || undefined}>{value ?? "—"}</dd>
                                </div>
                            ))}
                        </dl>
                        {trace && !run && <div className="python-metric-notes python-muted">
                            <p>Metrics appear after you reveal the final step.</p>
                        </div>}
                        {run?.comparison && !run.limited && run.steps.at(-1).event === "finish" && (
                            <RunComparison previous={run.comparison} current={lineEvents} call={run.call} />
                        )}
                        {visits.length > 0 && <ul className="python-visit-chart" aria-label="Visits per source line">
                            {visits.map(([line, count]) => {
                                const linePositions = positions.get(line)
                                const current = line === currentLine ? linePositions.indexOf(index) : -1
                                const counter = current < 0 ? count : `${current + 1} of ${count}`
                                return <li key={line}>
                                    <button type="button" aria-current={current >= 0 ? "step" : undefined}
                                        aria-label={`Line ${line}, ${current < 0 ? `${count} ${count === 1 ? "visit" : "visits"}` : `visit ${counter}`}`} onClick={() => {
                                            const next = linePositions[(current + 1) % linePositions.length]
                                            setSelectedVisit({ run, line, index: next })
                                            onSeek(next)
                                        }}>
                                        <span>Line {line}</span><span className="python-visit-track" aria-hidden="true"><span style={{ width: `${count / mostVisited * 100}%` }} /></span>
                                        <span>{count}</span>
                                    </button>
                                </li>
                            })}
                        </ul>}
                    </div>
                </div>
            </section>
        </div>
    )
}

export function PythonSteps({ trace, index, presentation, onSeek, visibleThrough }) {
    const timeline = useRef(null)

    useEffect(() => {
        scrollToStep(timeline.current, index)
    }, [index, trace])

    function stepTitle(raw, position) {
        if (presentation.starting && position === 0) return "Starting point"
        if (presentation.mergedReturn && trace.steps[raw].event === "finish") return "Return the result"
        return describeTraceStep(trace, raw, visibleThrough != null)
    }

    function stepNumber(position) {
        if (presentation.starting && position === 0) return "→"
        return position + (presentation.starting ? 0 : 1)
    }

    const currentRaw = presentation?.indices[index]
    const currentTitle = trace && stepTitle(currentRaw, index)
    const currentLine = trace?.steps[currentRaw]?.line

    return (
        <section className="python-notes-card python-timeline-card" aria-label="Steps">
            {trace ? <details className="python-steps-list" open onToggle={event => {
                if (event.currentTarget.open) scrollToStep(timeline.current, index)
            }}>
                <summary>
                    <span className="python-steps-current">
                        <span className="python-step-number">{stepNumber(index)}</span>
                        <span className="python-steps-current-title">{currentTitle}</span>
                    </span>
                    {currentLine > 0 && <span className="python-step-line-number">Line {currentLine}</span>}
                </summary>
                <ol ref={timeline} className="python-timeline">
                    {presentation.indices.slice(0, visibleThrough == null ? undefined : visibleThrough + 1).map((raw, position) => {
                        const step = trace.steps[raw]
                        return (
                            <li key={position}>
                                <button type="button" aria-current={position === index ? "step" : undefined} onClick={() => onSeek(position)}>
                                    <span className="python-step-number">{stepNumber(position)}</span>
                                    <strong className="python-timeline-title">{stepTitle(raw, position)}</strong>
                                    {step.line > 0 && <small>Line {step.line}</small>}
                                </button>
                            </li>
                        )
                    })}
                </ol>
            </details> : <p className="python-muted">Run the code to see its steps.</p>}
        </section>
    )
}

function scrollToStep(list, index) {
    const item = list?.children[index]
    if (!item || !list.clientHeight) return
    const bounds = list.getBoundingClientRect()
    const row = item.getBoundingClientRect()
    if (row.top < bounds.top) list.scrollTop += row.top - bounds.top
    else if (row.bottom > bounds.bottom) list.scrollTop += row.bottom - bounds.bottom
}
