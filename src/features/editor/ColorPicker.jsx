import { useEffect, useId, useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"

import Button from "../../components/ui/Button.jsx"
import CloseIcon from "../../components/ui/CloseIcon.jsx"
import { getPopupGap } from "../../components/ui/popupSpacing.js"
import { colorCodes, colorNames, cssColor, wheelColor, wheelPoint } from "./colorPicker.js"

const channels = ["Red", "Green", "Blue"]

export default function ColorPicker() {
    const [open, setOpen] = useState(false)
    const [color, setColor] = useState([105, 217, 187, 1])
    const [draft, setDraft] = useState(null)
    const trigger = useRef(null)
    const popup = useRef(null)
    const input = useRef(null)
    const popupId = useId()
    const titleId = useId()
    const { hex, rgb } = colorCodes(color)
    const names = open ? colorNames(color) : []
    const [x, y] = wheelPoint(color)

    useLayoutEffect(() => {
        if (!open) return
        function position() {
            const { left, right, top, bottom } = trigger.current.getBoundingClientRect()
            const { width, height } = popup.current.getBoundingClientRect()
            const gap = getPopupGap()
            popup.current.style.left = `${Math.max(gap, Math.min((left + right - width) / 2, window.innerWidth - width - gap))}px`
            const below = bottom + gap
            const above = top - gap - height
            popup.current.style.top = `${below + height <= window.innerHeight - gap ? below : Math.max(gap, above)}px`
        }
        position()
        input.current.focus()
        window.addEventListener("resize", position)
        return () => window.removeEventListener("resize", position)
    }, [open])

    useEffect(() => {
        if (!open) return
        function outside(event) {
            if (!popup.current?.contains(event.target) && !trigger.current?.contains(event.target)) {
                setOpen(false)
                setDraft(null)
            }
        }
        document.addEventListener("pointerdown", outside)
        return () => document.removeEventListener("pointerdown", outside)
    }, [open])

    function close() {
        setOpen(false)
        setDraft(null)
        trigger.current.focus()
    }

    function pick(event) {
        const { left, top, width, height } = event.currentTarget.getBoundingClientRect()
        const next = wheelColor((event.clientX - left) / width * 2 - 1, (event.clientY - top) / height * 2 - 1)
        setColor(previous => [...next, previous[3]])
        setDraft(null)
    }

    const invalid = draft !== null && !cssColor(draft)
    return (
        <>
            <Button ref={trigger} className="icon-button" aria-label="Color picker" title="Color picker" aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? popupId : undefined}
                onClick={() => open ? close() : setOpen(true)}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" /><circle cx="12" cy="7" r="1" /><circle cx="8" cy="14" r="1" /><circle cx="16" cy="14" r="1" />
                </svg>
            </Button>
            {open && createPortal(
                <section ref={popup} id={popupId} className="editor-color-popup" role="dialog" aria-labelledby={titleId}
                    onKeyDown={event => {
                        if (event.key !== "Escape") return
                        event.stopPropagation()
                        close()
                    }}>
                    <header>
                        <h2 id={titleId}>Color picker</h2>
                        <Button className="icon-button" aria-label="Close color picker" onClick={close}><CloseIcon /></Button>
                    </header>
                    <div className="editor-color-fields">
                        <label>CSS color
                            <input ref={input} value={draft ?? hex} aria-invalid={invalid || undefined} autoComplete="off" spellCheck={false}
                                placeholder="Hex, RGB, HSL or name"
                                onChange={event => {
                                    const text = event.currentTarget.value
                                    setDraft(text)
                                    const next = cssColor(text)
                                    if (next) setColor(next)
                                }} />
                        </label>
                        <div className="editor-color-palette">
                            <div className="editor-color-wheel" aria-hidden="true" onPointerDown={event => {
                                if (event.button !== 0) return
                                event.currentTarget.setPointerCapture(event.pointerId)
                                pick(event)
                            }} onPointerMove={event => {
                                if (event.currentTarget.hasPointerCapture(event.pointerId)) pick(event)
                            }}>
                                <span style={{ left: `${x}%`, top: `${y}%`, background: rgb }} />
                            </div>
                            <div className="editor-color-channels">
                                {channels.map((label, index) => (
                                    <label key={label}>
                                        <span>{label}</span><output>{color[index]}</output>
                                        <input type="range" min="0" max="255" step="1" value={color[index]} aria-label={label} onChange={event => {
                                            const value = Number(event.currentTarget.value)
                                            setColor(previous => previous.map((channel, channelIndex) => channelIndex === index ? value : channel))
                                            setDraft(null)
                                        }} />
                                    </label>
                                ))}
                            </div>
                        </div>
                        <label>Hex<input readOnly value={hex} onFocus={event => event.currentTarget.select()} /></label>
                        <label>RGB<input readOnly value={rgb} onFocus={event => event.currentTarget.select()} /></label>
                        <output className="editor-color-name" aria-label="CSS color name">{names.join(", ") || "No exact CSS color name"}</output>
                    </div>
                </section>, document.body,
            )}
        </>
    )
}
