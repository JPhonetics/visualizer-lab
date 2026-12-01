import { useId, useLayoutEffect, useRef } from "react"

import Button from "../../components/ui/Button.jsx"
import CloseIcon from "../../components/ui/CloseIcon.jsx"
import { getPopupGap } from "../../components/ui/popupSpacing.js"
import { paddingSides } from "./usePreviewBoxModel.js"

const edge = 8
const moves = {
    ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12],
}

function placePopup(popup, x, y) {
    const viewport = document.documentElement
    popup.style.left = `${Math.max(edge, Math.min(x, viewport.clientWidth - popup.offsetWidth - edge))}px`
    popup.style.top = `${Math.max(edge, Math.min(y, viewport.clientHeight - popup.offsetHeight - edge))}px`
}

export default function BoxModelPopup({ triggerRef, measurements, onClose, canAdjustPadding, paddingDraft, onAdjustPadding, onApplyPadding, onResetPadding }) {
    const titleId = useId()
    const popupRef = useRef(null)
    const drag = useRef(null)
    const moved = useRef(false)

    useLayoutEffect(() => {
        const popup = popupRef.current
        function position() {
            const button = triggerRef.current.getBoundingClientRect()
            const rect = popup.getBoundingClientRect()
            placePopup(popup,
                moved.current ? rect.left : button.left + (button.width - rect.width) / 2,
                moved.current ? rect.top : button.bottom + getPopupGap(),
            )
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

    const px = value => Number(value.toFixed(2)) + " px"
    return (
        <section ref={popupRef} className="box-model-popup" role="dialog" aria-labelledby={titleId} onKeyDown={event => {
            if (event.key === "Escape") { event.preventDefault(); close() }
        }}>
            <header className="box-model-popup-header" onPointerDown={event => {
                if (event.button !== 0 || event.target.closest(".box-model-close")) return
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
                <Button className="icon-button box-model-close" aria-label="Close Box Model" title="Close" onClick={close}><CloseIcon /></Button>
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
                                <dt>{layer}</dt>
                                <dd data-layer={layer}>{measurements[layer].map(px).join(layer === "content" ? " × " : " · ")}</dd>
                            </div>
                        ))}
                    </dl>
                </> : <p>Click an element in Preview to inspect its spacing.</p>}
            </div>
            {measurements && <fieldset className="box-model-padding-controls" disabled={!canAdjustPadding}>
                <legend>Preview padding</legend>
                <div className="box-model-padding-sides">
                    {paddingSides.map((side, index) => {
                        const label = side[0].toUpperCase() + side.slice(1)
                        const value = paddingDraft?.[side] ?? measurements.padding[index]
                        return <div className="box-model-padding-side" key={side}>
                            <span>{label}</span>
                            <div>
                                <Button aria-label={`Decrease ${side} padding`} disabled={value <= 0} onClick={() => onAdjustPadding(side, -1)}>−</Button>
                                <output aria-label={`${label} padding`}>{px(value)}</output>
                                <Button aria-label={`Increase ${side} padding`} onClick={() => onAdjustPadding(side, 1)}>+</Button>
                            </div>
                        </div>
                    })}
                </div>
                <div className="box-model-padding-actions">
                    <Button disabled={!paddingDraft} onClick={onResetPadding}>Reset</Button>
                    <Button disabled={!paddingDraft} onClick={onApplyPadding}>Apply to CSS</Button>
                </div>
            </fieldset>}
        </section>
    )
}
