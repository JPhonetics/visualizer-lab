import { useEffect, useRef } from "react"

import { describeStep, explainStep } from "./explainTrace.js"

export default function PythonTraceNotes({ trace, index, lesson, onSeek }) {
    const timeline = useRef(null)
    useEffect(() => {
        const list = timeline.current
        const item = list?.children[index]
        if (!item) return
        const bounds = list.getBoundingClientRect()
        const row = item.getBoundingClientRect()
        if (row.top < bounds.top) list.scrollTop += row.top - bounds.top
        else if (row.bottom > bounds.bottom) list.scrollTop += row.bottom - bounds.bottom
    }, [index, trace])
    const visits = trace ? Object.entries(trace.visits) : []
    const mostVisited = Math.max(1, ...visits.map(([, count]) => count))
    const lineEvents = visits.reduce((total, [, count]) => total + count, 0)

    return (
        <div className="python-notes">
            <section className="python-notes-card" aria-labelledby="python-timeline-title">
                <h2 id="python-timeline-title">Step-by-step explanation</h2>
                {trace ? <ol ref={timeline} className="python-timeline">
                    {trace.steps.map((step, indexOfStep) => (
                        <li key={indexOfStep}>
                            <button type="button" aria-current={indexOfStep === index ? "step" : undefined} onClick={() => onSeek(indexOfStep)}>
                                <span className="python-step-number">{indexOfStep + 1}</span>
                                <span>
                                    <strong>{describeStep(step, trace.statements[step.line])}</strong>
                                    {step.line > 0 && <small>Line {step.line}</small>}
                                    <span className="python-timeline-explanation">{explainStep(trace, indexOfStep)}</span>
                                </span>
                            </button>
                        </li>
                    ))}
                </ol> : <p className="python-muted">Each recorded step will be explained here after you run the code.</p>}
            </section>
            <section className="python-notes-card python-complexity" aria-labelledby="python-complexity-title">
                <h2 id="python-complexity-title">Complexity</h2>
                {lesson ? <>
                    <dl className="python-complexity-values">
                        <div><dt>Worst-case time</dt><dd><code>{lesson.time}</code></dd></div>
                        <div><dt>Extra space</dt><dd><code>{lesson.space}</code></dd></div>
                    </dl>
                    <p>{lesson.input}</p>
                    <p>{lesson.reason}</p>
                </> : <p>Big O depends on how the algorithm grows as inputs get larger. For edited code, use the observed counts below to investigate the work it does.</p>}
                {trace && <div className="python-observations">
                    <h3>Observed in this {trace.limited ? "partial " : ""}run</h3>
                    <dl className="python-metrics">
                        <div><dt>Line visits</dt><dd>{lineEvents}</dd></div>
                        <div><dt>Function calls</dt><dd>{trace.calls}</dd></div>
                        <div><dt>Peak active calls</dt><dd>{trace.peakStack}</dd></div>
                    </dl>
                    {trace.comparison && !trace.limited && trace.steps.at(-1).event === "finish" && (
                        <p>Previous run: {trace.comparison.visits} line visits with <code>{trace.comparison.args}</code>. This run: {lineEvents}.</p>
                    )}
                    {visits.length > 0 && <ul className="python-visit-chart" aria-label="Visits per source line">
                        {visits.map(([line, count]) => (
                            <li key={line}>
                                <button type="button" onClick={() => onSeek(trace.steps.findIndex(step => step.event === "line" && step.line === Number(line)))}>
                                    <span>Line {line}</span><span className="python-visit-track" aria-hidden="true"><span style={{ width: `${count / mostVisited * 100}%` }} /></span>
                                    <span>{count}</span>
                                </button>
                            </li>
                        ))}
                    </ul>}
                    <p className="python-muted">Line visits count how often Python reaches each source line. Compare inputs to see how the recorded work grows.</p>
                </div>}
            </section>
        </div>
    )
}
