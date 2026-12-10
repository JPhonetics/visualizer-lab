import { useEffect, useRef, useState } from "react"

import CollapsedPanelRail from "../../components/layout/CollapsedPanelRail.jsx"
import Button from "../../components/ui/Button.jsx"

const names = ["Templates", "Editor", "Execution", "Call Stack & Variables"]
const collapsedWidth = 42
const sidebarMinimum = 14
const sidebarMaximum = 28
const centerMinimum = 22
const centerMaximum = 46
const minimum = [sidebarMinimum, centerMinimum, centerMinimum, sidebarMinimum]
const maximum = [sidebarMaximum, centerMaximum, centerMaximum, sidebarMaximum]
const minimumComplexityHeight = 150
const maximumComplexityHeight = 560
const clampComplexityHeight = height => Math.max(minimumComplexityHeight, Math.min(maximumComplexityHeight, height))

export function PythonWorkspace({ examples, editor, editorControls, execution, notes, tracking }) {
    const [sizes, setSizes] = useState([18, 32, 32, 18])
    const [collapsed, setCollapsed] = useState(() => names.map(() => false))
    const [complexityHeight, setComplexityHeight] = useState(220)
    const complexity = useRef(null)
    const complexityDrag = useRef(null)
    const workspace = useRef(null)
    const drag = useRef(null)

    function resizeLimits(boundary, original) {
        const total = original[boundary] + original[boundary + 1]
        return {
            lower: Math.max(minimum[boundary], total - maximum[boundary + 1]),
            upper: Math.min(maximum[boundary], total - minimum[boundary + 1]),
        }
    }

    function resize(boundary, original, change) {
        const { lower, upper } = resizeLimits(boundary, original)
        const next = [...original]
        next[boundary] = Math.max(lower, Math.min(upper, original[boundary] + change))
        next[boundary + 1] += original[boundary] - next[boundary]
        return next
    }

    function display(next) {
        next.forEach((size, index) => workspace.current?.style.setProperty(`--python-pane-${index}`, collapsed[index] ? `${collapsedWidth}px` : `${size}fr`))
    }

    function divider(boundary) {
        const disabled = collapsed[boundary] || collapsed[boundary + 1]
        const { lower, upper } = resizeLimits(boundary, sizes)
        return <div className="workspace-divider python-workspace-divider" role="separator" aria-orientation="vertical"
            aria-label={`Resize ${names[boundary]} and ${names[boundary + 1]}`} aria-disabled={disabled}
            aria-valuemin={Math.round(lower)} aria-valuenow={Math.round(sizes[boundary])}
            aria-valuemax={Math.round(upper)}
            tabIndex={disabled ? -1 : 0}
            onPointerDown={event => {
                if (disabled || event.button !== 0 || drag.current) return
                event.currentTarget.setPointerCapture(event.pointerId)
                const dividerSpace = event.currentTarget.offsetWidth * (names.length - 1)
                const available = workspace.current.clientWidth - dividerSpace - collapsed.filter(Boolean).length * collapsedWidth
                const weight = sizes.reduce((total, size, index) => total + (collapsed[index] ? 0 : size), 0)
                drag.current = { boundary, start: event.clientX, scale: weight / Math.max(1, available), next: sizes, frame: 0 }
            }}
            onPointerMove={event => {
                const active = drag.current
                if (active?.boundary !== boundary || !event.currentTarget.hasPointerCapture(event.pointerId)) return
                active.next = resize(boundary, sizes, (event.clientX - active.start) * active.scale)
                if (!active.frame) active.frame = requestAnimationFrame(() => {
                    active.frame = 0
                    display(active.next)
                })
            }}
            onLostPointerCapture={() => {
                const active = drag.current
                if (active?.boundary !== boundary) return
                cancelAnimationFrame(active.frame)
                drag.current = null
                display(active.next)
                setSizes(active.next)
            }}
            onKeyDown={event => {
                const change = { ArrowLeft: -2, ArrowRight: 2, Home: -Infinity, End: Infinity }[event.key]
                if (disabled || change === undefined) return
                event.preventDefault()
                setSizes(current => resize(boundary, current, change))
            }} />
    }

    useEffect(() => () => {
        if (complexityDrag.current) cancelAnimationFrame(complexityDrag.current.frame)
    }, [])

    function displayComplexityHeight(handle, height) {
        complexity.current.style.setProperty("--python-complexity-height", `${height}px`)
        handle.setAttribute("aria-valuenow", height)
    }

    function pane(index, content, controls) {
        const label = names[index]
        const isCollapsed = collapsed[index]
        const expandsRight = index === 0
        const canCollapse = expandsRight || index === names.length - 1
        const toggle = () => setCollapsed(current => current.map((value, position) => position === index ? !value : value))
        return <section className={`python-layout-pane python-layout-pane-${index}`} data-collapsed={isCollapsed || undefined}
            aria-label={label}>
            {isCollapsed ? <CollapsedPanelRail label={label} expandDirection={expandsRight ? "right" : "left"} onExpand={toggle} />
                : <header>
                    <strong>{label}</strong>
                    {controls}
                    {canCollapse && <Button className="panel-collapse-button" aria-expanded="true" aria-label={`Collapse ${label}`}
                        aria-controls={`python-layout-pane-${index}`} onClick={toggle}>
                        {expandsRight ? "‹" : "›"}
                    </Button>}
                </header>}
            <div id={`python-layout-pane-${index}`} hidden={isCollapsed}>{content}</div>
        </section>
    }

    return <div ref={workspace} className="python-layout" style={Object.fromEntries(sizes.map((size, index) =>
        [`--python-pane-${index}`, collapsed[index] ? `${collapsedWidth}px` : `${size}fr`]))}>
        {pane(0, examples)}
        {divider(0)}
        {pane(1, editor, editorControls)}
        {divider(1)}
        {pane(2, execution)}
        {divider(2)}
        {pane(3, tracking ?? <div className="python-tracking-empty python-pane-empty">
            <p>See which function is running, which ones are waiting, and the values inside each one.</p>
        </div>)}
        <div className="python-complexity-slot" ref={complexity}
            style={{ "--python-complexity-height": `${complexityHeight}px` }}>
            <div className="python-complexity-resize" role="separator" aria-label="Resize Complexity"
                aria-orientation="horizontal" aria-controls="python-complexity-panel" aria-valuemin={minimumComplexityHeight}
                aria-valuemax={maximumComplexityHeight} aria-valuenow={complexityHeight} tabIndex={0}
                onPointerDown={event => {
                    if (event.button !== 0 || complexityDrag.current) return
                    event.currentTarget.setPointerCapture(event.pointerId)
                    complexityDrag.current = { id: event.pointerId, start: event.clientY, next: complexityHeight, frame: 0 }
                }}
                onPointerMove={event => {
                    const active = complexityDrag.current
                    if (active?.id !== event.pointerId) return
                    active.next = clampComplexityHeight(complexityHeight + Math.round(active.start - event.clientY))
                    if (active.frame) return
                    const handle = event.currentTarget
                    active.frame = requestAnimationFrame(() => {
                        active.frame = 0
                        displayComplexityHeight(handle, active.next)
                    })
                }}
                onLostPointerCapture={event => {
                    const active = complexityDrag.current
                    if (active?.id !== event.pointerId) return
                    cancelAnimationFrame(active.frame)
                    complexityDrag.current = null
                    displayComplexityHeight(event.currentTarget, active.next)
                    setComplexityHeight(active.next)
                }}
                onKeyDown={event => {
                    if (!["ArrowUp", "ArrowDown"].includes(event.key)) return
                    event.preventDefault()
                    setComplexityHeight(current => clampComplexityHeight(current + (event.key === "ArrowUp" ? 16 : -16)))
                }} />
            {notes}
        </div>
    </div>
}
