import { useCallback, useEffect, useId, useRef, useState } from "react"
import { createPortal } from "react-dom"

import Button from "../../components/ui/Button.jsx"
import { getPopupGap } from "../../components/ui/popupSpacing.js"

// Reuse Preview zoom's value/slider/reset styling and commit-on-blur behavior.
// A fixed portal keeps the small popover outside the editor panel's clipping box.
export default function FontSizeControl({ children, fontSize, onFontSizeChange }) {
    const [position, setPosition] = useState(null)
    const [draft, setDraft] = useState(null)
    const pending = useRef(null)
    const trigger = useRef(null)
    const popup = useRef(null)
    const input = useRef(null)
    const popupId = useId()
    const open = position !== null
    // Consume pending input once: pointer-away can run before blur, and neither
    // event should reapply an old field value after slider/reset changes.
    const commit = useCallback(() => {
        const text = pending.current
        pending.current = null
        setDraft(null)
        if (text === null || !text.trim()) return
        const value = Number(text)
        if (Number.isFinite(value)) onFontSizeChange(Math.min(24, Math.max(10, Math.round(value))))
    }, [onFontSizeChange])
    const close = useCallback((restoreFocus = false) => {
        pending.current = null
        setDraft(null)
        setPosition(null)
        if (restoreFocus) trigger.current?.focus()
    }, [])
    useEffect(() => {
        if (!open) return
        input.current?.focus()
        function outside(event) {
            if (!trigger.current?.contains(event.target) && !popup.current?.contains(event.target)) {
                commit()
                close()
            }
        }
        function escape(event) {
            if (event.key === "Escape") { event.preventDefault(); close(true) }
        }
        function resize() { commit(); close() }
        document.addEventListener("pointerdown", outside)
        document.addEventListener("focusin", outside)
        document.addEventListener("keydown", escape)
        window.addEventListener("resize", resize)
        return () => {
            document.removeEventListener("pointerdown", outside)
            document.removeEventListener("focusin", outside)
            document.removeEventListener("keydown", escape)
            window.removeEventListener("resize", resize)
        }
    }, [open, commit, close])
    return (
        <>
            <Button ref={trigger} className="icon-button editor-tool-button" aria-label="Editor text size" title={`Editor text size: ${fontSize}px`} aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? popupId : undefined} onClick={() => {
                if (open) { commit(); close(); return }
                const bounds = trigger.current.getBoundingClientRect()
                const gap = getPopupGap()
                const editor = trigger.current.closest("[popover]") && trigger.current.closest(".editor-panel")
                const leftInset = Math.max(0, editor ? editor.getBoundingClientRect().left : 0) + gap
                const width = Math.min(220, window.innerWidth - leftInset - gap)
                setPosition({
                    left: Math.max(leftInset, Math.min(bounds.right - width, window.innerWidth - width - gap)),
                    top: Math.max(gap, Math.min(bounds.bottom + gap, window.innerHeight - 150)),
                    width,
                })
            }}>{children}</Button>
            {open && createPortal(
                <div ref={popup} id={popupId} role="dialog" aria-label="Editor text size" className="zoom-popup font-size-popup" style={position}>
                    <input ref={input} className="zoom-value-input" type="text" inputMode="numeric" maxLength={3} aria-label="Editor font size in pixels" value={draft === null ? `${fontSize}px` : draft}
                        onFocus={event => {
                            const value = String(fontSize)
                            pending.current = value
                            // Select the digits before the browser can insert new input.
                            event.currentTarget.value = value
                            setDraft(value)
                            event.currentTarget.select()
                        }}
                        onChange={event => { pending.current = event.target.value.replace(/\D/g, ""); setDraft(pending.current) }}
                        onBlur={commit}
                        onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); commit(); event.currentTarget.blur() } }} />
                    <div className="zoom-slider-row">
                        <span className="zoom-limit">10</span>
                        <input className="zoom-slider" type="range" min="10" max="24" step="1" value={fontSize} aria-label="Editor font size" onChange={event => onFontSizeChange(Number(event.target.value))} />
                        <span className="zoom-limit">24</span>
                    </div>
                    <Button className="zoom-reset" disabled={fontSize === 15} onClick={() => onFontSizeChange(15)}>Reset to 15</Button>
                </div>, document.body,
            )}
        </>
    )
}
