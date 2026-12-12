import { useEffect, useRef, useState } from "react"

import CollapsedPanelRail from "../../components/layout/CollapsedPanelRail.jsx"
import Button from "../../components/ui/Button.jsx"

const names = ["Templates", "Editor", "Execution", "Call Stack & Variables"]
const collapsedWidth = 42
const sidebarMinimum = 12
const sidebarMaximum = 18
const centerDefault = (100 - 2 * sidebarMinimum) / 2
const centerMinimum = 22
const centerMaximum = 46
const minimum = [sidebarMinimum, centerMinimum, centerMinimum, sidebarMinimum]
const maximum = [sidebarMaximum, centerMaximum, centerMaximum, sidebarMaximum]
const minimumDetailHeight = 220

function DetailDivider({ label, panelId, height, maximum, onResize }) {
    const drag = useRef(null)
    const clampHeight = value => Math.max(minimumDetailHeight, Math.min(maximum, value))

    useEffect(() => () => {
        if (drag.current) cancelAnimationFrame(drag.current.frame)
    }, [])

    function display(handle, next) {
        const slot = handle.parentElement
        slot.style.setProperty("--python-detail-height", `${next}px`)
        slot.toggleAttribute("data-at-minimum", next === minimumDetailHeight)
        handle.setAttribute("aria-valuenow", next)
    }

    return <div className="python-detail-resize" role="separator" aria-label={`Resize ${label}`}
        aria-orientation="horizontal" aria-controls={panelId} aria-valuemin={minimumDetailHeight}
        aria-valuemax={maximum} aria-valuenow={height} tabIndex={0}
        onPointerDown={event => {
            if (event.button !== 0 || drag.current) return
            event.currentTarget.setPointerCapture(event.pointerId)
            drag.current = { id: event.pointerId, start: event.clientY, height, next: height, frame: 0 }
        }}
        onPointerMove={event => {
            const active = drag.current
            if (active?.id !== event.pointerId) return
            active.next = clampHeight(active.height + Math.round(active.start - event.clientY))
            if (active.frame) return
            const handle = event.currentTarget
            active.frame = requestAnimationFrame(() => {
                active.frame = 0
                display(handle, active.next)
            })
        }}
        onLostPointerCapture={event => {
            const active = drag.current
            if (active?.id !== event.pointerId) return
            cancelAnimationFrame(active.frame)
            drag.current = null
            display(event.currentTarget, active.next)
            onResize(active.next)
        }}
        onKeyDown={event => {
            const change = { ArrowUp: 16, ArrowDown: -16, Home: -Infinity, End: Infinity }[event.key]
            if (change === undefined) return
            event.preventDefault()
            onResize(clampHeight(height + change))
        }} />
}

export function PythonWorkspace({ examples, editor, editorControls, explanationRef, run, execution, notes, tracking }) {
    const [sizes, setSizes] = useState([sidebarMinimum, centerDefault, centerDefault, sidebarMinimum])
    const [collapsed, setCollapsed] = useState(() => names.map(() => false))
    const [complexitySize, setComplexitySize] = useState(minimumDetailHeight)
    const [explanationSize, setExplanationSize] = useState(null)
    const [maximumDetailHeight, setMaximumDetailHeight] = useState(minimumDetailHeight)
    const workspace = useRef(null)
    const drag = useRef(null)

    function resizeLimits(boundary, original) {
        const total = original[boundary] + original[boundary + 1]
        return {
            lower: boundary === 0 ? sidebarMinimum : Math.max(minimum[boundary], total - maximum[boundary + 1]),
            upper: boundary === 2 ? total - sidebarMinimum : Math.min(maximum[boundary], total - minimum[boundary + 1]),
        }
    }

    function resize(boundary, original, change) {
        const { lower, upper } = resizeLimits(boundary, original)
        const next = [...original]
        next[boundary] = Math.max(lower, Math.min(upper, original[boundary] + change))
        next[boundary + 1] += original[boundary] - next[boundary]

        // When a sidebar shrinks, the other center pane can take space its neighbor cannot.
        if (boundary !== 1) {
            const neighbor = boundary === 0 ? 1 : 2
            const otherCenter = boundary === 0 ? 2 : 1
            const overflow = Math.max(0, next[neighbor] - centerMaximum)
            next[neighbor] -= overflow
            next[otherCenter] += overflow
        }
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

    useEffect(() => {
        const element = workspace.current
        const stacked = window.matchMedia("(max-width: 850px)")
        function measure() {
            const gap = parseFloat(getComputedStyle(element).rowGap) || 0
            const height = stacked.matches ? window.innerHeight : element.clientHeight
            setMaximumDetailHeight(Math.max(minimumDetailHeight, Math.floor((height - gap) / 2)))
        }
        const observer = new ResizeObserver(measure)
        observer.observe(element)
        window.addEventListener("resize", measure)
        measure()
        return () => {
            observer.disconnect()
            window.removeEventListener("resize", measure)
        }
    }, [])

    const complexityHeight = Math.min(complexitySize, maximumDetailHeight)
    const explanationHeight = explanationSize?.run === run
        ? Math.min(explanationSize.height, maximumDetailHeight)
        : run ? maximumDetailHeight : minimumDetailHeight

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

    return <div ref={workspace} className="python-layout" style={{
        ...Object.fromEntries(sizes.map((size, index) =>
            [`--python-pane-${index}`, collapsed[index] ? `${collapsedWidth}px` : `${size}fr`])),
    }}>
        {pane(0, examples)}
        {divider(0)}
        <div className="python-editor-stack">
            {pane(1, editor, editorControls)}
            <div className="python-explanation-slot" data-at-minimum={explanationHeight === minimumDetailHeight || undefined}
                style={{ "--python-detail-height": `${explanationHeight}px` }}>
                <DetailDivider label="Explanation" panelId="python-explanation-panel" height={explanationHeight}
                    maximum={maximumDetailHeight} onResize={height => setExplanationSize({ run, height })} />
                <div ref={explanationRef} />
            </div>
        </div>
        {divider(1)}
        {pane(2, execution)}
        {divider(2)}
        <div className="python-complexity-slot" style={{ "--python-detail-height": `${complexityHeight}px` }}>
            <DetailDivider label="Complexity" panelId="python-complexity-panel" height={complexityHeight}
                maximum={maximumDetailHeight} onResize={setComplexitySize} />
            {notes}
        </div>
        {pane(3, tracking ?? <div className="python-tracking-empty python-pane-empty">
            <p>See which function is running, which ones are waiting, and the values inside each one.</p>
        </div>)}
    </div>
}
