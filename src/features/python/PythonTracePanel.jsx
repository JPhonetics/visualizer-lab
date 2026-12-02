import Button from "../../components/ui/Button.jsx"
import { changedNames, describeStep, explainStep } from "./explainTrace.js"

function VariableValue({ value }) {
    if (!value.items?.length) return <code className="python-value-text">{value.text}</code>
    return (
        <>
            <span className="python-collection-size">{value.text}</span>
            <ol className="python-cells" aria-label={`${value.type} items`}>
                {value.items.map((item, index) => <li key={index}><small>{item.label}</small><code>{item.text}</code></li>)}
                {value.size > value.items.length && <li><small>More</small><code>+{value.size - value.items.length}</code></li>}
            </ol>
        </>
    )
}

function FrameCards({ step, previous }) {
    const calls = step.depth
    return (
        <section className="python-frames" aria-label="Call stack and variables">
            <div className="python-section-heading"><h3>Call stack</h3><span>{calls} active {calls === 1 ? "call" : "calls"}</span></div>
            {step.stack.map((frame, index) => {
                const changed = changedNames(frame, previous)
                return (
                    <details key={frame.id} open={index === 0 || undefined} className="python-frame">
                        <summary><code>{frame.id ? `${frame.name}()` : frame.name}</code>{index === 0 && <span>Current</span>}</summary>
                        {frame.variables.length ? <dl className="python-variable-list">
                            {frame.variables.map(variable => <div key={variable.name} className="python-variable" data-changed={changed.has(variable.name) || undefined}>
                                <dt><code>{variable.name}</code><small>{variable.parameter ? "Parameter" : variable.value.type}{changed.has(variable.name) && " · Changed"}</small></dt>
                                <dd><VariableValue value={variable.value} /></dd>
                            </div>)}
                        </dl> : <p className="python-muted">No variables in this scope yet.</p>}
                    </details>
                )
            })}
            {calls > step.stack.length - 1 && <p className="python-muted">Showing the 10 most recent calls.</p>}
        </section>
    )
}

export default function PythonTracePanel({ trace, index, playing, onSeek, onPlay, status }) {
    if (!trace) return (
        <div className="python-trace-empty">
            <h2>Execution</h2>
            <p role={status ? "status" : undefined}>{status || "Run the code, then use Next to see each line, function call, and variable change at your own pace."}</p>
        </div>
    )
    const step = trace.steps[index]
    const previous = trace.steps[index - 1]
    const sourceLine = trace.source.split("\n")[step.line - 1]?.trim()
    const last = trace.steps.length - 1
    const terminal = ["finish", "error", "limit"].includes(step.event)
    return (
        <>
            <section className="python-step" aria-label="Current step">
                <div className="python-section-heading">
                    <h2>{describeStep(step, trace.statements[step.line])}</h2>
                    {step.line > 0 && <span>Line {step.line}</span>}
                </div>
                {sourceLine && !terminal && <code className="python-source-line">{sourceLine}</code>}
                <p>{explainStep(trace, index)}</p>
                {step.result && <div className="python-return"><strong>Return value</strong><VariableValue value={step.result} /></div>}
            </section>
            <div className="python-playback" aria-label="Playback controls">
                <Button onClick={() => onSeek(index - 1)} disabled={index === 0}>Back</Button>
                <Button onClick={onPlay} aria-pressed={playing} disabled={last === 0}>{playing ? "Pause" : "Play"}</Button>
                <Button onClick={() => onSeek(index + 1)} disabled={index === last}>Next</Button>
                <span>Step {index + 1} of {trace.steps.length}</span>
                <input type="range" aria-label="Execution step" min="1" max={trace.steps.length} value={index + 1}
                    disabled={last === 0} onChange={event => onSeek(Number(event.target.value) - 1)} />
            </div>
            <FrameCards step={step} previous={previous} />
            <section className="python-output" aria-label="Output">
                <h3>Output</h3>
                {step.output ? <pre>{step.output}</pre> : <p className="python-muted">No output at this step.</p>}
            </section>
        </>
    )
}
