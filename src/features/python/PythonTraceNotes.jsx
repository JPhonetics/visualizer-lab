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

export default function PythonTraceNotes({ trace, presentation, lesson, onSeek, showObservations }) {
    const [collapsed, setCollapsed] = useState(false)
    const estimate = trace ? lesson : null
    const missingEstimate = trace ? "Not estimated" : "—"
    const run = showObservations ? trace : null
    const visits = run ? Object.entries(run.visits) : []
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
                    <button className="python-complexity-toggle" type="button" aria-expanded={!collapsed}
                        aria-controls="python-complexity-content" onClick={() => setCollapsed(current => !current)}>
                        Complexity <span aria-hidden="true">›</span>
                    </button>
                </h2>
                <div id="python-complexity-content" className="python-complexity-content" hidden={collapsed}>
                    <dl className="python-complexity-values">
                        <div>
                            <dt>Time</dt>
                            <dd>{estimate ? <><code>{estimate.time}</code> <small>{estimate.timeLabel ?? "Worst-case time"}</small></> : missingEstimate}</dd>
                        </div>
                        <div>
                            <dt>Space</dt>
                            <dd>{estimate ? <><code>{estimate.space}</code> <small>Extra space</small></> : missingEstimate}</dd>
                        </div>
                    </dl>
                    {estimate && <>
                        <p>{estimate.input}</p>
                        <p>{estimate.reason}</p>
                    </>}
                    {trace && !estimate &&
                        <p>Big O depends on how the algorithm grows as inputs get larger. For edited code, use the run metrics to investigate the work it does.</p>}
                    <div className="python-observations">
                        <h3>Metrics{run?.limited ? " (partial run)" : ""}</h3>
                        <dl className="python-metrics">
                            {metrics.map(([label, value]) => (
                                <div key={label}><dt>{label}</dt><dd>{value ?? "—"}</dd></div>
                            ))}
                        </dl>
                        {trace && !run && <p className="python-muted">Metrics appear after you reveal the final step.</p>}
                        {run?.executionMs != null && <p className="python-muted">
                            Time and peak Python memory include recording overhead. Measurements begin after Python loads.
                        </p>}
                        {run?.comparison && !run.limited && run.steps.at(-1).event === "finish" && (
                            <RunComparison previous={run.comparison} current={lineEvents} call={run.call} />
                        )}
                        {visits.length > 0 && <ul className="python-visit-chart" aria-label="Visits per source line">
                            {visits.map(([line, count]) => (
                                <li key={line}>
                                    <button type="button" onClick={() => onSeek(Math.max(0, presentation.indices.findIndex(raw => run.steps[raw].line === Number(line))))}>
                                        <span>Line {line}</span><span className="python-visit-track" aria-hidden="true"><span style={{ width: `${count / mostVisited * 100}%` }} /></span>
                                        <span>{count}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>}
                        {run && <p className="python-muted">Line visits count how often Python reaches each source line. Compare inputs to see how the recorded work grows.</p>}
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
                                    <span>
                                        <strong>{stepTitle(raw, position)}</strong>
                                        {step.line > 0 && <small>Line {step.line}</small>}
                                    </span>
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
