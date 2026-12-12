import { useEffect, useId, useRef, useState } from "react"
import { createPortal } from "react-dom"

import Button from "../../components/ui/Button.jsx"
import { playIconPath } from "./PythonControlIcons.jsx"
import PythonPrediction from "./PythonPrediction.jsx"
import { explainPracticeStep, predictionForStep } from "./pythonPractice.js"
import { loopStep } from "./traceLoops.js"
import { arithmeticStep, collectionParts, conditionStep, errorHint, explainStep, formatTrackedValue, lessonStepDetail, lineOutcome, printDetails, pythonTypeName, resultOfStep, runningTotalGuide, stepImplications, uniformItemType } from "./explainTrace.js"

function MemoryAddress({ value }) {
    if (!value?.memoryId) return null
    const address = (0x1000 + value.memoryId * 16).toString(16).toUpperCase()
    return <small className="python-memory-address" title="Simulated address used to identify this object during the run.">
        <span className="screen-reader-only">Simulated memory address </span><code>0x{address}</code>
    </small>
}

function CompactCardValue({ name, value }) {
    const preview = formatTrackedValue(value, true)
    const collection = collectionParts(value, true)
    const omitted = collection?.omitted ?? 0
    const inlineRef = useRef(null)
    const triggerRef = useRef(null)
    const popupRef = useRef(null)
    const dismissTimer = useRef(null)
    const pinned = useRef(false)
    const popupId = useId()
    const [overflowing, setOverflowing] = useState(false)
    const [previewOpen, setPreviewOpen] = useState(false)

    useEffect(() => {
        const inline = inlineRef.current
        const measure = () => setOverflowing(inline.scrollHeight > inline.clientHeight + 1
            || [...inline.children].some(item => item.scrollWidth > item.clientWidth + 1))
        measure()
        const observer = new ResizeObserver(measure)
        observer.observe(inline)
        return () => {
            observer.disconnect()
            clearTimeout(dismissTimer.current)
        }
    }, [preview])

    function showPreview() {
        clearTimeout(dismissTimer.current)
        const popup = popupRef.current
        if (popup.matches(":popover-open")) return
        popup.showPopover()
        const trigger = triggerRef.current.getBoundingClientRect()
        const bounds = popup.getBoundingClientRect()
        const gap = 8
        popup.style.left = Math.min(Math.max(gap, trigger.left), window.innerWidth - bounds.width - gap) + "px"
        const below = trigger.bottom + gap
        popup.style.top = (below + bounds.height <= window.innerHeight - gap
            ? below : Math.max(gap, trigger.top - bounds.height - gap)) + "px"
    }

    function scheduleDismiss() {
        clearTimeout(dismissTimer.current)
        dismissTimer.current = setTimeout(() => {
            if (!pinned.current && document.activeElement !== triggerRef.current
                && popupRef.current?.matches(":popover-open")) popupRef.current.hidePopover()
        }, 150)
    }

    return (
        <div className="python-compact-card-value">
            <code className="python-value-text" ref={inlineRef}>
                {collection?.entries.length ? collection.entries.map((item, index) => (
                    <span key={index}>
                        {index === 0 ? collection.opening : ""}{item}{index === collection.entries.length - 1 ? collection.closing : ", "}
                    </span>
                )) : <span>{preview}</span>}
            </code>
            {(overflowing || omitted > 0) && <>
                <button type="button" className="python-more-value" aria-label={`Preview ${name}`}
                    aria-controls={popupId} aria-expanded={previewOpen} ref={triggerRef} onMouseEnter={showPreview} onMouseLeave={scheduleDismiss}
                    onFocus={showPreview} onBlur={scheduleDismiss} onClick={() => {
                        if (pinned.current && popupRef.current.matches(":popover-open")) popupRef.current.hidePopover()
                        else {
                            showPreview()
                            pinned.current = true
                        }
                    }}>…</button>
                <div className="python-value-preview" id={popupId} popover="auto" ref={popupRef} role="region"
                    aria-label={`Recorded preview of ${name}`}
                    onMouseEnter={() => clearTimeout(dismissTimer.current)} onMouseLeave={scheduleDismiss}
                    onToggle={event => {
                        const open = event.newState === "open"
                        setPreviewOpen(open)
                        if (!open) pinned.current = false
                    }}>
                    <strong>{name}</strong>
                    <code>{preview}</code>
                    {omitted > 0 && <small>{omitted} more {omitted === 1 ? "item" : "items"} in the {value.type === "list" ? "list" : "collection"}</small>}
                </div>
            </>}
        </div>
    )
}

function AssignmentCard({ name, value, label }) {
    return (
        <div className="python-tracked-card python-assignment-card">
            {name && <h3><code>{name}</code></h3>}
            <CompactCardValue key={formatTrackedValue(value, true)} name={name ?? label} value={value} />
            <MemoryAddress value={value} />
        </div>
    )
}

function LabeledAssignmentCard({ name, value, status }) {
    return (
        <div className="python-total-operand python-status-card">
            <span>{status}</span>
            <AssignmentCard name={name} value={value} label={status} />
        </div>
    )
}

function assignmentStatus(outcome, name) {
    const change = outcome?.changes.find(item => item.name === name)
    if (!change?.after) return ""
    return change.before ? "Updated" : "Created"
}

function StepOutcome({ outcome, input }) {
    if (!outcome) return null
    const changes = outcome.changes.filter(change => !["function", "type", "module"].includes((change.after ?? change.before)?.type))
    const unchangedInput = input && !changes.some(change => change.name === input.name)
    return <>
        {changes.length > 0 && <section className="python-argument-cards" aria-label="Variable changes">
            {unchangedInput && <LabeledAssignmentCard name={input.name} value={input.value} />}
            {changes.map(({ name, before, after }) => (
                <LabeledAssignmentCard key={name} name={name} value={after ?? before}
                    status={after ? (before ? "Updated" : "Created") : "Removed"} />
            ))}
        </section>}
        {outcome.output && <section className="python-output" aria-label="Terminal output">
            <h3>Terminal output</h3><pre>{outcome.output}</pre>
        </section>}
    </>
}

function IndexedValue({ value, active = null, label = "Value" }) {
    if (!["list", "tuple"].includes(value.type)) return <code className="python-value-text">{formatTrackedValue(value)}</code>
    if (!value.items.length) return <p>This {value.type} is empty.</p>
    return (
        <div className="python-indexed-value">
            <table className="python-index-list" style={{ "--python-index-columns": value.items.length + 1 }}>
                <thead><tr><th scope="col">Index</th>{value.items.map((cell, index) =>
                    <th scope="col" data-active={index === active || undefined} aria-current={index === active || undefined} key={cell.label}>{cell.label}</th>)}</tr></thead>
                <tbody><tr><th scope="row">{label}</th>{value.items.map((cell, index) =>
                    <td data-active={index === active || undefined} key={cell.label}><code>{cell.text}</code></td>)}</tr></tbody>
            </table>
            {value.size > value.items.length && <p className="python-muted">Showing the first {value.items.length} of {value.size} items.</p>}
        </div>
    )
}

function RunningTotalVisual({ guide, step, outcome }) {
    const { numbers, total, item, after, active, kind } = guide
    const adding = kind === "AugAssign" && total && item && after
    const showLoop = step.event === "line" && (kind === "For" || adding) && numbers
    return (
        <section className="python-running-visuals" aria-label="Running total walkthrough">
            {step.event === "call" && step.stack[0].variables.filter(variable => variable.parameter).map(({ name, value }) =>
                <div className="python-running-total" key={name}>
                    <h3>Argument (<code>{name}</code>)</h3>
                    <IndexedValue value={value} />
                    {["list", "tuple"].includes(value.type) && <p className="python-muted">An index is an item's position. The first item is at index 0.</p>}
                </div>)}
            {showLoop && <div className="python-running-total python-loop-visual"
                style={{ "--python-index-columns": (numbers.items?.length ?? 1) + 1 }}>
                <h3>For loop · <code>numbers</code></h3>
                <IndexedValue value={numbers} active={active} label="number" />
            </div>}
            {guide.picked && item && <LabeledAssignmentCard name="number" value={item} status={assignmentStatus(outcome, "number")} />}
            {adding && <Calculation name="total" before={total} operand={item} argument="number" after={after}
                label="Running total calculation" />}
        </section>
    )
}

function Calculation({ name, before, operand, argument, after, subtract, label = "Value calculation" }) {
    return <div className="python-total-equation" role="group" aria-label={label}>
        <div className="python-total-operand">
            <span>Current</span>
            <AssignmentCard name={name} value={before} />
        </div>
        <span className="python-total-symbol" aria-label={subtract ? "minus" : "plus"}>{subtract ? "−" : "+"}</span>
        <div className="python-total-operand">
            {!argument && <span>Value</span>}
            <AssignmentCard name={argument} value={operand} label="Value" />
        </div>
        <span className="python-total-symbol" aria-label="equals">=</span>
        <div className="python-total-operand">
            <span>Updated</span>
            <AssignmentCard name={name} value={after} />
        </div>
    </div>
}

function LoopVisual({ current, loops, outcome }) {
    const tables = loops?.filter(loop => ["list", "tuple"].includes(loop.source?.type) && loop.source.items)
    if (!current && !tables?.length) return null
    return <section className="python-running-visuals" aria-label="For loop walkthrough">
        {tables?.map(loop =>
            <div className="python-running-total python-loop-visual" key={loop.body[0]}
                style={{ "--python-index-columns": loop.source.items.length + 1 }}>
                <h3>{loop.nested ? "Nested for loop" : "For loop"} · <code>{loop.name}</code></h3>
                <IndexedValue value={loop.source} active={loop.index} label={loop.bindings.length === 1 ? loop.bindings[0].name : "Item"} />
            </div>)}
        {current?.bindings.map(({ name, value }) =>
            <LabeledAssignmentCard key={name} name={name} value={value} status={assignmentStatus(outcome, name)} />)}
    </section>
}

function BinarySearchVisual({ search }) {
    const { numbers, left, right, middle, target, line } = search
    const ready = Number.isFinite(left) && Number.isFinite(right)
    const checked = line?.startsWith("if numbers[middle]") || line === "return middle"
    return (
        <section className="python-running-total" aria-label="Binary search range">
            <h3>Search range <span className="python-muted">Target {target}</span></h3>
            {numbers.items?.length ? <table className="python-index-list">
                <thead><tr><th scope="col">Index</th>{numbers.items.map(cell => <th scope="col" key={cell.label}>{cell.label}</th>)}</tr></thead>
                <tbody>
                    <tr><th scope="row">Value</th>{numbers.items.map((cell, index) =>
                        <td key={cell.label} data-active={checked && middle === index || undefined}
                            data-excluded={ready && (index < left || index > right) || undefined}><code>{cell.text}</code></td>)}</tr>
                    {ready && <tr><th scope="row">Status</th>{numbers.items.map((cell, index) =>
                        <td key={cell.label}>{checked && middle === index ? "Checking" : index >= left && index <= right ? "In range" : "Ruled out"}</td>)}</tr>}
                </tbody>
            </table> : <p>This list is empty.</p>}
            {ready && <p className="python-muted">{left <= right ? `Looking from index ${left} through ${right}.` : "There are no positions left to search."}</p>}
            {numbers.size > numbers.items?.length && <p className="python-muted">Showing the first {numbers.items.length} items.</p>}
        </section>
    )
}

function trackedVariables(trace, raw, frame = trace.steps[raw]?.stack[0]) {
    const values = new Map(frame?.variables.filter(({ value }) => !["function", "type", "module"].includes(value.type))
        .map(({ name, value }) => [name, value]))
    for (const change of (raw >= 0 ? lineOutcome(trace, raw)?.changes : null) ?? []) {
        if (change.after && !["function", "type", "module"].includes(change.after.type)) values.set(change.name, change.after)
        else values.delete(change.name)
    }
    return values
}

function ListReferences({ values, outcome, appending }) {
    const names = (appending ? ["new_item", "same_list", "items"] : ["items", "same_list", "copied_list"])
        .filter(name => values.has(name))
    if (!names.length) return null

    return (
        <section className="python-list-references" aria-label="List references">
            {names.map(name => (
                <LabeledAssignmentCard key={name} name={name} value={values.get(name)} status={assignmentStatus(outcome, name)} />
            ))}
        </section>
    )
}

function insertionOrder(trace, raw, frame) {
    const order = new Set()
    for (let position = 0; position <= raw; position++) {
        const seen = trace.steps[position].stack.find(candidate => candidate.id === frame?.id)
        for (const variable of seen?.variables ?? []) order.add(variable.name)
    }
    return order
}

function entryArguments(trace, raw) {
    const next = trace.steps[raw + 1]
    return next?.event === "call" && next.stack[0]?.name === trace.entry ? next.stack[0] : null
}

function CallArguments({ inputs }) {
    if (!inputs.length) return null
    const firstList = inputs.find(({ value }) => value.type === "list")
    return <section className="python-call-argument-details" aria-label="What this means">
        <p><strong>What this means:</strong></p>
        <ul className="python-explanation-list">
            {inputs.map(({ name, value }) => {
                const literal = <strong>{formatTrackedValue(value, true)}</strong>
                const item = ["list", "tuple", "set", "frozenset", "deque"].includes(value.type) ? uniformItemType(value) : null
                const type = pythonTypeName(value) + (item ? ` of ${item.plural}` : "")
                let listDetail = ""
                if (value.type === "list") {
                    const count = value.size
                    const countText = count === 1 ? "one" : count === 2 ? "two" : count
                    const contents = `${countText} ${count === 1 ? item?.name ?? "value" : item?.plural ?? "values"}`
                    if (name === firstList.name) {
                        listDetail = count === 0 ? ". The square brackets mark an empty list"
                            : `. The square brackets group ${contents} into one list`
                    } else {
                        listDetail = count === 0 ? ". This list is empty" : `. This list contains ${contents}`
                    }
                }
                return <li key={name}>
                    <strong>{name}</strong> references the {type} {literal}{listDetail}.
                </li>
            })}
            {firstList && <li>
                When a list is written out, commas separate its items. Each item is an object in memory.
                Multiple positions with the same value can reference the same object.
            </li>}
        </ul>
    </section>
}

function trackedHistory(trace, presentation, index, frame, values, active) {
    const history = new Map()
    const argumentsByName = new Set(frame?.variables.filter(variable => variable.parameter).map(variable => variable.name))
    function record(name, label, position) {
        if (!history.has(name)) history.set(name, [])
        history.get(name).push({ label, position })
    }
    let previous = new Map()
    const loopIndices = new Map()
    const loopOrigins = new Map()
    presentation.indices.slice(0, index + 1).forEach((raw, position) => {
        const step = trace.steps[raw]
        const entryFrame = presentation.starting && position === 0 ? entryArguments(trace, raw) : null
        const current = entryFrame ?? step.stack[0]
        if (current?.id !== frame?.id && (position !== index || !active)) return
        const currentValues = position === index ? values : entryFrame
            ? new Map(entryFrame.variables.filter(variable => variable.parameter).map(({ name, value }) => [name, value]))
            : trackedVariables(trace, raw, current)
        const references = current?.id === frame?.id && step.event === "line" ? new Set(trace.statements[step.line]?.references) : new Set()
        for (const [name, value] of currentValues) {
            if (!previous.has(name)) record(name, "Created", position)
            else if (JSON.stringify(value) !== JSON.stringify(previous.get(name))) record(name, "Updated", position)
            else if (!argumentsByName.has(name) && references.has(name)) record(name, "Referenced", position)
        }
        previous = currentValues
        const loop = current?.id === frame?.id ? loopStep(trace, raw).current : null
        if (loop) {
            const origin = loop.nested ? "Nested for loop variable" : "For loop variable"
            for (const binding of loop.bindings) loopOrigins.set(binding.name, origin)
            if (loop.index != null) {
                const key = loop.line
                if (loopIndices.get(key)?.index !== loop.index) {
                    record(key, loopIndices.has(key) ? "Updated" : "Created", position)
                }
                loopIndices.set(key, loop)
            }
        }
    })
    return { history, loopIndices, loopOrigins }
}

function CallVariables({ trace, raw, index, presentation, frame, values, conceal, active, completed, stepLabel, onSeek, children }) {
    const parameters = new Set(frame?.variables.filter(variable => variable.parameter).map(variable => variable.name))
    const { history, loopIndices, loopOrigins } = conceal
        ? { history: new Map(), loopIndices: new Map(), loopOrigins: new Map() }
        : trackedHistory(trace, presentation, index, frame, values, active)
    const order = insertionOrder(trace, raw, frame)
    const orderedNames = [...new Set([...order, ...values.keys()])].filter(name => values.has(name))
    for (const [line, loop] of loopIndices) {
        const bindingPosition = orderedNames.indexOf(loop.bindings[0]?.name)
        orderedNames.splice(bindingPosition < 0 ? orderedNames.length : bindingPosition, 0, line)
    }
    return (
        <div className="python-call-variables">
            {!orderedNames.length && !children && <p className="python-muted">No variables in this call yet.</p>}
            {orderedNames.map(name => {
                const loop = loopIndices.get(name)
                const events = history.get(name) ?? []
                const status = events.findLast(event => event.label !== "Referenced")
                const current = active && status?.position === index && !completed
                return <div className="python-tracked-card" data-changed={current && status.label === "Updated" || undefined}
                    data-added={current && status.label === "Created" || undefined} key={name}>
                    <div className="python-tracked-card-header">
                        <h3><strong>{loop ? <>{loop.nested ? "Nested for loop" : "For loop"} · <code>{loop.name}</code></> : <code>{name}</code>}</strong></h3>
                        {current && <small className="python-tracked-change">{status.label}</small>}
                    </div>
                    <small className="python-tracked-origin">{loop ? "Current index" : parameters.has(name)
                        ? "Parameter" : loopOrigins.get(name) ?? (frame?.id ? "Local variable" : "Global variable")}</small>
                    <code className="python-value-text">{loop ? loop.index : formatTrackedValue(values.get(name))}</code>
                    {!conceal && !loop && <MemoryAddress value={values.get(name)} />}
                    {events.length > 0 && <div className="python-tracked-history">
                        <ol>
                            {events.map(({ label, position }) => {
                                const labelForStep = stepLabel(position)
                                return <li key={position}>
                                    <button type="button" className="python-tracked-change python-tracked-step"
                                        aria-label={`${label} at ${labelForStep}`} aria-current={position === index ? "step" : undefined}
                                        title={`${label} at ${labelForStep}`} onClick={() => onSeek(position)}>{labelForStep}</button>
                                </li>
                            })}
                        </ol>
                    </div>}
                </div>
            })}
            {children}
        </div>
    )
}

function callLabel(trace, frame, showArguments) {
    if (!frame.id) return "Main script"
    if (!showArguments) return frame.name
    const entry = trace.steps.find(step => step.event === "call" && step.stack[0]?.id === frame.id)?.stack[0]
    const inputs = (entry ?? frame).variables.filter(variable => variable.parameter)
        .map(({ value }) => formatTrackedValue(value, true))
    return `${frame.name}(${inputs.join(", ")})`
}

export function TrackedValues({ trace, index, presentation, conceal, onSeek }) {
    const raw = presentation.indices[index]
    const step = trace.steps[raw]
    const returned = conceal ? null : step.result
    const completed = step.event === "finish" && !conceal
    const returnFrame = completed && returned ? trace.steps.findLast(candidate =>
        candidate.event === "return" && candidate.stack[0]?.name === trace.entry)?.stack[0] : null
    const starting = presentation.starting && index === 0
    const argumentFrame = starting ? entryArguments(trace, raw) : null
    const frame = argumentFrame ?? returnFrame ?? step.stack[0]
    const frames = frame && (argumentFrame || returnFrame) ? [frame] : step.stack.slice().reverse()
    const groups = frames.map(call => {
        const active = call.id === frame?.id
        const values = argumentFrame && active
            ? new Map(call.variables.filter(variable => variable.parameter).map(({ name, value }) => [name, value]))
            : trackedVariables(trace, !conceal && active && !returnFrame ? raw : -1, call)
        return { call, active, values }
    }).filter(({ call, active, values }) => call.id || active || values.size)
    const stepLabel = position => presentation.starting && position === 0 ? "Starting Point"
        : `Step ${position + (presentation.starting ? 0 : 1)}`
    const result = (returned || completed) && <div className={`python-tracked-card${completed ? " python-tracked-result" : ""}`}>
        <div className="python-tracked-card-header">
            <h3>{returned ? "Return" : "Run"}</h3>
            {completed && <small className="python-tracked-change">Completed</small>}
        </div>
        {returned && <>
            <small className="python-tracked-origin">Function result</small>
            <code className="python-value-text">{formatTrackedValue(returned)}</code>
            <MemoryAddress value={returned} />
            {completed && <button type="button" className="python-tracked-change python-tracked-step"
                aria-label={`Return at ${stepLabel(index)}`} aria-current="step" onClick={() => onSeek(index)}>
                {stepLabel(index)}
            </button>}
        </>}
    </div>
    return (
        <aside className="python-tracking" aria-label="Call Stack & Variables">
            <h2>Call Stack & Variables</h2>
            {completed && result}
            {returnFrame && <p className="python-muted">Values when the function returned</p>}
            {step.depth > step.stack.filter(call => call.id).length &&
                <p className="python-muted">Showing the most recent {step.stack.filter(call => call.id).length} calls.</p>}
            {groups.map(({ call, active, values }) => {
                const repeated = groups.some(({ call: other }) => other.id && other.id !== call.id && other.name === call.name)
                const label = callLabel(trace, call, !conceal && repeated)
                const status = completed ? "Completed" : starting ? "Starting point" : active ? "Running" : "Waiting"
                return (
                    <details className="python-frame" key={`${call.id}-${active}`} open={active}
                        data-active={active || undefined} data-running={status === "Running" || undefined}>
                        <summary title={label}>
                            <code>{label}</code>
                            <span>{status}</span>
                        </summary>
                        <CallVariables trace={trace} raw={raw} index={index} presentation={presentation} frame={call}
                            values={values} conceal={conceal} active={active} completed={completed} stepLabel={stepLabel} onSeek={onSeek}>
                            {active && !completed && result}
                        </CallVariables>
                    </details>
                )
            })}
            {!groups.length && !completed && <p className="python-muted">Values will appear here as the code runs.</p>}
            {conceal && !argumentFrame && <p className="python-muted">Values before this step.</p>}
        </aside>
    )
}

const playbackIcons = {
    back: "M6 5v14M18 5l-10 7 10 7Z",
    play: playIconPath,
    pause: "M9 5v14m6-14v14",
    next: "M18 5v14M6 5l10 7-10 7Z",
    restart: "M4 4v6h6M4.5 10a8 8 0 1 1 1 7",
}

function PlaybackButton({ icon, label, ...props }) {
    return (
        <Button className="icon-button" aria-label={label} title={label} {...props}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={playbackIcons[icon]} />
            </svg>
        </Button>
    )
}

function Explanation({ target, id, expanded, onToggle, children }) {
    if (!target) return null
    return createPortal(
        <section className="python-notes-card python-step" id="python-explanation-panel" aria-label="Current step">
            <h2 className="python-step-heading">
                <button className="python-detail-toggle" type="button" aria-controls={id}
                    aria-expanded={expanded} onClick={onToggle}>
                    Explanation <span aria-hidden="true">›</span>
                </button>
            </h2>
            <div className="python-explanation-content" id={id} hidden={!expanded}>
                <div className={`python-step-explanation${children ? "" : " python-pane-empty"}`}>
                    {children ?? <p>See which line is running, what it does, and how it works in Python.</p>}
                </div>
            </div>
        </section>,
        target,
    )
}

export default function PythonTracePanel({ trace, index, presentation, playing, onSeek, onPlay, onStartOver, status, practice, predictionAttempt, conceal, submission, onPrediction, children, explanationTarget }) {
    const [collapsedTrace, setCollapsedTrace] = useState()
    const explanationId = useId()
    const explanationCollapsed = collapsedTrace === trace
    const toggleExplanation = () => setCollapsedTrace(explanationCollapsed ? undefined : trace)

    if (!trace) return (<>
        <Explanation target={explanationTarget} id={explanationId} expanded={!explanationCollapsed} onToggle={toggleExplanation} />
        <div className="python-trace-empty python-pane-empty">
            <p role={status ? "status" : undefined}>
                {status || <>Step through your code to see which line runs,{" "}<br />what it does, and how values change.</>}
            </p>
        </div>
    </>)
    const raw = presentation.indices[index]
    const step = trace.steps[raw]
    const sourceLines = trace.source.split("\n")
    const sourceLine = sourceLines[step.line - 1]?.trim()
    const last = presentation.indices.length - 1
    const guide = runningTotalGuide(trace, raw)
    const detail = lessonStepDetail(trace, raw)
    const statement = trace.statements[step.line]
    const isDefinition = step.event === "line" && ["FunctionDef", "AsyncFunctionDef"].includes(statement?.kind)
        && statement.name === trace.entry && trace.call
    const focused = trace.lessonId === "running-total"
    const inputs = isDefinition ? entryArguments(trace, raw)?.variables.filter(variable => variable.parameter) ?? [] : []
    const starting = presentation.starting && index === 0
    const merged = presentation.mergedReturn && step.event === "finish"
    const explanation = conceal ? explainPracticeStep(step, statement) : explainStep(trace, raw)
    const loop = !conceal ? loopStep(trace, raw) : null
    const outcome = !conceal ? lineOutcome(trace, raw) : null
    const printed = !conceal ? printDetails(step, statement) : null
    const returned = !conceal ? resultOfStep(step) : null
    const output = printed ? outcome?.output : ["error", "limit", "finish"].includes(step.event) && !returned ? step.output : null
    const input = statement?.argumentName && step.stack[0]?.variables.find(variable => variable.name === statement.argumentName)
    const implications = conceal ? [] : stepImplications(trace, raw, loop, focused ? null : detail, outcome)
    const notes = implications.filter(note => typeof note === "string")
    const noteGroups = implications.filter(note => typeof note !== "string")
    const allNotes = [...notes, ...noteGroups.flatMap(group => group.notes)]
    const displayedValues = conceal ? [] : [
        step.result,
        ...(step.stack[0]?.variables.map(variable => variable.value) ?? []),
        ...(outcome?.changes.map(change => change.after) ?? []),
    ]
    const literalValues = new Set(displayedValues
        .filter(value => value?.items || value?.type === "str")
        .map(value => formatTrackedValue(value, true)))
    if (printed) {
        if (printed.label) literalValues.add(printed.label)
        if (outcome?.output.trimEnd()) literalValues.add(outcome.output.trimEnd())
    }
    const literalTokens = [...literalValues].filter(value => explanation.includes(value) || allNotes.some(note => note.includes(value)))
        .sort((first, second) => second.length - first.length)
        .map(value => value.replace(/[\\()[\]{}.*+?|^$]/g, "\\$&"))
    const codeTokens = /\.[\p{ID_Start}_][\p{ID_Continue}]*\(\)|[\p{ID_Start}_][\p{ID_Continue}]*|[+-]?\d+(?:\.\d+)?|(?:\*\*|\/\/|<<|>>|[+*/%@&^|-])?=/u
    const explanationTokens = new RegExp("(" + [...literalTokens, codeTokens.source, ":"].join("|") + ")", "u")
    const formatExplanation = paragraph => paragraph.split(explanationTokens).map((part, position, parts) => {
        if (position % 2 === 0) return part
        if (["FunctionDef", "AsyncFunctionDef"].includes(statement?.kind)) {
            if (part === ":" || part === statement.name || statement.parameters?.includes(part)) return <strong key={position}>{part}</strong>
            return part
        }
        if (statement?.kind === "For") {
            const ordinal = ["first", "second", "third", "fourth"].includes(part)
            if (ordinal && parts[position - 2] === "the" && parts[position + 2] === "item") return part
            if (part === ":" || (["for", "in"].includes(part) && parts[position + 2] === "keyword")) {
                return <strong key={position}>{part}</strong>
            }
            if (["for", "in"].includes(part)) return part
        }
        const named = sourceLine?.match(/\b\w+\b/g)?.includes(part)
            || step.stack[0]?.variables.some(variable => variable.name === part)
        return literalValues.has(part) || part === "." + statement?.method + "()" || /[0-9]/.test(part[0]) || part.endsWith("=") || named
            ? <strong key={position}>{part}</strong> : part
    })
    const question = practice ? predictionForStep(trace, raw) : null
    const showQuestion = question && submission !== null
    const showGuide = !conceal && guide && (step.event === "call" || guide.kind === "For"
        || (guide.kind === "AugAssign" && guide.after))
    const calculation = !conceal && !focused ? arithmeticStep(trace, raw) : null
    const condition = !conceal ? conditionStep(trace, raw) : null
    const showListReferences = !conceal && trace.lessonId === "shared-list" && step.event === "line"
        && (statement?.names?.includes("same_list") || ["copy", "append"].includes(statement?.method))
    const hint = ["error", "exception"].includes(step.event) ? errorHint(step) : null
    const terminal = ["finish", "error", "limit"].includes(step.event)
    return (
        <>
            <Explanation target={explanationTarget} id={explanationId} expanded={!explanationCollapsed}
                onToggle={toggleExplanation}>
                {starting && presentation.setupLines.length > 0 && <>
                    <code className="python-source-line">{presentation.setupLines.map(line => sourceLines[line - 1]).join("\n")}</code>
                    <p>The import makes code from another module available to this function.</p>
                </>}
                {focused && step.event === "call" && <code className="python-source-line">{trace.call}</code>}
                {sourceLine && (!terminal || merged) && !(focused && step.event === "call") &&
                    <code className="python-source-line">{sourceLine}</code>}
                {explanation.split("\n\n").map((paragraph, paragraphIndex) => <p key={paragraphIndex}>
                    {formatExplanation(paragraph)}
                </p>)}
                {implications.length > 0 && <section className="python-step-implications" aria-label="What this means">
                    <p><strong>What this means:</strong></p>
                    {notes.length > 0 && <ul className="python-explanation-list">
                        {notes.map(note => <li key={note}>{formatExplanation(note)}</li>)}
                    </ul>}
                    {noteGroups.map(({ label, notes: groupNotes }) => <div key={label} className="python-loop-note-group">
                        <p><strong>{label}:</strong></p>
                        <ul className="python-explanation-list" aria-label={label}>
                            {groupNotes.map(note => <li key={note}>{formatExplanation(note)}</li>)}
                        </ul>
                    </div>)}
                </section>}
                {isDefinition && <div className="python-call-intro">
                    <code className="python-source-line">{trace.call}</code>
                    <p>
                        A function call runs the function by using its name followed by parentheses.
                        The values passed to the function are written inside the parentheses, with commas between them.
                        These values are called arguments.
                    </p>
                    <p>
                        An argument can create a new object or use an existing one. When Python creates an object, it allocates space in memory to store it.
                        The parameter references the object passed in as an argument.
                    </p>
                    <CallArguments inputs={inputs} />
                </div>}
                {hint && <p><strong>What to check</strong> {hint}</p>}
            </Explanation>
            <div className="python-instruction">
                {children}
                <div className="python-playback" aria-label="Playback controls">
                    <span aria-hidden="true">1</span>
                    <div className="python-playback-buttons">
                        <PlaybackButton icon="back" label="Back" onClick={() => onSeek(index - 1)} disabled={index === 0} />
                        {!practice && <PlaybackButton icon={playing ? "pause" : "play"} label={playing ? "Pause" : "Play"}
                            onClick={onPlay} disabled={last === 0} />}
                        <PlaybackButton icon="next" label="Next" onClick={() => onSeek(index + 1)} disabled={index === last} />
                        <PlaybackButton icon="restart" label="Restart walkthrough" onClick={onStartOver} />
                    </div>
                    <span aria-hidden="true">{last + (presentation.starting ? 0 : 1)}</span>
                    <input type="range" aria-label="Execution step" min="1" max={presentation.indices.length} value={index + 1}
                        aria-valuetext={starting ? "Starting Point" : `Step ${index + (presentation.starting ? 0 : 1)}`}
                        disabled={last === 0} onChange={event => onSeek(Number(event.target.value) - 1)} />
                </div>
                <div className="python-current-detail">
                {showQuestion && <PythonPrediction key={`${predictionAttempt}:${raw}`} heading={step.event === "finish" ? "Return prediction" : "Predict this step"}
                    prompt={question.prompt} question={question} submission={submission}
                    onSubmit={onPrediction} onReveal={() => onPrediction(null)} />}
                {conceal && !question && <Button onClick={() => onPrediction(null)}>Reveal step</Button>}
                <section className="python-notes-card python-step-visuals" aria-label="Step visualization">
                    {starting && inputs.length > 0 && <section className="python-argument-cards" aria-label="Arguments">
                        {inputs.map(({ name, value }) => <LabeledAssignmentCard key={name} name={name} value={value} status="Created" />)}
                    </section>}
                    {showGuide && <RunningTotalVisual guide={guide} step={step} outcome={outcome} />}
                    {!focused && loop && <LoopVisual {...loop} outcome={outcome} />}
                    {calculation && <Calculation {...calculation} />}
                    {condition !== null && <LabeledAssignmentCard status="Condition" value={{ type: "bool", text: condition ? "True" : "False" }} />}
                    {returned &&
                        <div className="python-total-operand python-return-operand">
                            <span>{statement?.returnName ? "Return" : "Return value"}</span>
                            <AssignmentCard name={statement?.returnName} value={returned} label="Return value" />
                        </div>}
                    {!conceal && detail?.search && <BinarySearchVisual search={detail.search} />}
                    {showListReferences && <ListReferences values={trackedVariables(trace, raw)} outcome={outcome}
                        appending={statement.method === "append"} />}
                    {printed?.variables.length > 0 && <section className="python-argument-cards" aria-label="Printed values">
                        {printed.variables.map(({ name, value }) => <AssignmentCard key={name} name={name} value={value} />)}
                    </section>}
                    {!conceal && !showGuide && !loop?.current && !calculation && !isDefinition && !showListReferences && !printed &&
                        <StepOutcome outcome={outcome} input={input} />}
                    {!conceal && output && <section className="python-output" aria-label="Terminal output"><h3>Terminal output</h3><pre>{output}</pre></section>}
                </section>
                </div>
            </div>
        </>
    )
}
