import { useId, useLayoutEffect, useRef, useState } from "react"

import Button from "../../components/ui/Button.jsx"
import CloseIcon from "../../components/ui/CloseIcon.jsx"
import { getPopupGap } from "../../components/ui/popupSpacing.js"
import { boxModelAxes, positionSelectorChoice } from "./usePreviewBoxModel.js"

const edge = 8
const moves = {
    ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12],
}

function placePopup(popup, x, y) {
    const viewport = document.documentElement
    popup.style.left = `${Math.max(edge, Math.min(x, viewport.clientWidth - popup.offsetWidth - edge))}px`
    popup.style.top = `${Math.max(edge, Math.min(y, viewport.clientHeight - popup.offsetHeight - edge))}px`
}

function anchorPopup(popup, trigger) {
    const button = trigger.getBoundingClientRect()
    placePopup(popup, button.left + (button.width - popup.offsetWidth) / 2, button.bottom + getPopupGap())
}

export default function BoxModelPopup({ triggerRef, measurements, onClose, canAdjust, adjustmentDraft, target, idSelector, selectorChoices, onSelectorChange, onAdjust, onApply, onReset, onResetSelection }) {
    const titleId = useId()
    const controlsId = useId()
    const [activeLayer, setActiveLayer] = useState(null)
    const popupRef = useRef(null)
    const drag = useRef(null)
    const moved = useRef(false)

    useLayoutEffect(() => {
        const popup = popupRef.current
        function position() {
            if (moved.current) {
                const { left, top } = popup.getBoundingClientRect()
                placePopup(popup, left, top)
            } else anchorPopup(popup, triggerRef.current)
        }
        position()
        const observer = new ResizeObserver(position)
        observer.observe(document.documentElement)
        observer.observe(popup)
        return () => observer.disconnect()
    }, [triggerRef])

    function move(x, y) {
        moved.current = true
        placePopup(popupRef.current, x, y)
    }

    function close() {
        onClose()
        triggerRef.current?.focus()
    }

    function resetPopup() {
        onResetSelection()
        setActiveLayer(null)
        moved.current = false
        anchorPopup(popupRef.current, triggerRef.current)
    }

    const px = value => Number(value.toFixed(2)) + " px"
    return (
        <section ref={popupRef} className="box-model-popup" role="dialog" aria-labelledby={titleId} onKeyDown={event => {
            if (event.key === "Escape") { event.preventDefault(); close() }
        }}>
            <header className="box-model-popup-header" onPointerDown={event => {
                if (event.button !== 0 || event.target.closest(".box-model-header-actions")) return
                const { left, top } = popupRef.current.getBoundingClientRect()
                drag.current = { id: event.pointerId, x: event.clientX - left, y: event.clientY - top }
                event.currentTarget.setPointerCapture(event.pointerId)
                event.preventDefault()
            }} onPointerMove={event => {
                const offset = drag.current
                if (offset?.id === event.pointerId) move(event.clientX - offset.x, event.clientY - offset.y)
            }} onLostPointerCapture={() => { drag.current = null }}>
                <h2>
                    <button className="box-model-grip" type="button" aria-label="Move Box Model with the arrow keys" title="Drag to move Box Model" onKeyDown={event => {
                        const delta = moves[event.key]
                        if (!delta) return
                        event.preventDefault()
                        const { left, top } = popupRef.current.getBoundingClientRect()
                        move(left + delta[0], top + delta[1])
                    }}><span id={titleId}>Box Model</span></button>
                </h2>
                <div className="box-model-header-actions">
                    <Button className="icon-button" aria-label="Reset Box Model" title="Clear selection and reset position" onClick={resetPopup}>
                        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M3 5a5 5 0 1 1-.4 5.2M2.5 2.5v3h3" />
                        </svg>
                    </Button>
                    <Button className="icon-button" aria-label="Close Box Model" title="Close" onClick={close}><CloseIcon /></Button>
                </div>
            </header>
            <div className="box-model-readout" role="status" aria-label="Box Model measurements">
                {measurements ? <>
                    <dl className="box-model-identity">
                        <div className="box-model-measurement">
                            <dt>HTML tag</dt>
                            <dd><code>{`<${measurements.tag}>`}</code></dd>
                        </div>
                        <div className="box-model-measurement">
                            <dt>CSS selector</dt>
                            <dd><code>{measurements.selector}</code></dd>
                        </div>
                    </dl>
                    <p className="box-model-side-order">Top · Right · Bottom · Left</p>
                    <dl className="box-model-values">
                        {["margin", "border", "padding", "content"].map(layer => (
                            <div key={layer} className={`box-model-measurement box-model-${layer}`}>
                                <dt>
                                    <button className="box-model-layer-toggle" type="button"
                                        aria-expanded={activeLayer === layer}
                                        aria-controls={activeLayer === layer ? controlsId : undefined}
                                        onClick={() => setActiveLayer(current => current === layer ? null : layer)}
                                    >{layer}</button>
                                </dt>
                                <dd data-layer={layer}>{measurements[layer].map(px).join(layer === "content" ? " × " : " · ")}</dd>
                            </div>
                        ))}
                    </dl>
                </> : <p>Click an element in Preview to inspect its spacing.</p>}
            </div>
            {measurements && activeLayer && <div className="box-model-adjustments" id={controlsId}>
                <h3>Preview {activeLayer}</h3>
                <fieldset className="box-model-padding-controls" aria-label={`Adjust ${activeLayer}`} disabled={!canAdjust}>
                    <div className="box-model-padding-sides">
                        {boxModelAxes[activeLayer].map((axis, index) => {
                            const label = axis[0].toUpperCase() + axis.slice(1)
                            const value = measurements[activeLayer][index]
                            const name = activeLayer === "content" ? `content ${axis}` : `${axis} ${activeLayer}`
                            return <div className="box-model-padding-side" key={axis}>
                                <span>{label}</span>
                                <div>
                                    <Button aria-label={`Decrease ${name}`} disabled={activeLayer !== "margin" && value <= 0} onClick={() => onAdjust(activeLayer, axis, -1)}>−</Button>
                                    <output aria-label={name}>{px(value)}</output>
                                    <Button aria-label={`Increase ${name}`} onClick={() => onAdjust(activeLayer, axis, 1)}>+</Button>
                                </div>
                            </div>
                        })}
                    </div>
                </fieldset>
            </div>}
            {measurements && (idSelector ? (
                <p className="box-model-apply-target">Apply selector <code>{idSelector}</code></p>
            ) : (
                <label className="box-model-apply-target">
                    Apply selector
                    <select value={target} onChange={event => onSelectorChange(event.target.value)}>
                        <option value="">Choose a selector</option>
                        {selectorChoices.map(({ value, count }) => (
                            <option key={value} value={value}>{value} ({count} {count === 1 ? "match" : "matches"})</option>
                        ))}
                        <option value={positionSelectorChoice}>Selected position only</option>
                    </select>
                </label>
            ))}
            {measurements && <div className="box-model-padding-actions">
                <Button disabled={!canAdjust || !adjustmentDraft} onClick={onReset}>Reset</Button>
                <Button disabled={!canAdjust || !adjustmentDraft || !target} onClick={onApply}>Apply to CSS</Button>
            </div>}
        </section>
    )
}
