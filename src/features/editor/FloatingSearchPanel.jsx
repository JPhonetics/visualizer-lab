import { closeSearchPanel } from "@codemirror/search"
import { useEffect, useRef } from "react"
import { createPortal } from "react-dom"

import Button from "../../components/ui/Button.jsx"

const margin = 6
const keyMoves = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
}

// CodeMirror owns the search fields. This frame owns only position and dismissal.
export default function FloatingSearchPanel({ editorRef, searchContainerRef, viewRef }) {
    const panelRef = useRef(null)
    const drag = useRef(null)
    const position = useRef(null)

    useEffect(() => {
        const panel = panelRef.current
        const observer = new ResizeObserver(() => {
            if (!panel.offsetWidth) return
            if (position.current) {
                movePanel(panel, ...position.current)
            } else {
                const editor = editorRef.current.getBoundingClientRect()
                movePanel(panel, editor.right - panel.offsetWidth - margin, editor.top + margin)
            }
        })
        observer.observe(document.documentElement)
        observer.observe(panel)
        return () => observer.disconnect()
    }, [editorRef])

    function movePanel(panel, x, y) {
        const viewport = document.documentElement
        const left = Math.max(margin, Math.min(x, viewport.clientWidth - panel.offsetWidth - margin))
        const top = Math.max(margin, Math.min(y, viewport.clientHeight - panel.offsetHeight - margin))
        position.current = [left, top]
        panel.style.left = `${left}px`
        panel.style.top = `${top}px`
        panel.style.right = "auto"
    }

    function close() {
        const view = viewRef.current
        if (!view) return
        closeSearchPanel(view)
        view.focus()
    }

    // Escape workspace clipping so the panel can cross into Preview or the sidebar.
    return createPortal(
        <section ref={panelRef} className="floating-editor-search" aria-label="Find and Replace" onKeyDown={event => {
            if (event.key === "Escape" && !event.defaultPrevented) {
                event.preventDefault()
                close()
            }
        }}>
            <header className="floating-editor-search-header">
                <button type="button" className="floating-editor-search-grip" aria-label="Move Find and Replace with the arrow keys" title="Drag to move Find and Replace" onPointerDown={event => {
                    if (event.button !== 0) return
                    const panel = panelRef.current
                    drag.current = { id: event.pointerId, x: event.clientX - panel.offsetLeft, y: event.clientY - panel.offsetTop }
                    event.currentTarget.setPointerCapture(event.pointerId)
                    event.preventDefault()
                }} onPointerMove={event => {
                    if (drag.current?.id !== event.pointerId) return
                    movePanel(panelRef.current, event.clientX - drag.current.x, event.clientY - drag.current.y)
                }} onLostPointerCapture={() => { drag.current = null }} onKeyDown={event => {
                    const movement = keyMoves[event.key]
                    if (!movement) return
                    event.preventDefault()
                    const panel = panelRef.current
                    const [x, y] = movement
                    movePanel(panel, panel.offsetLeft + x * 12, panel.offsetTop + y * 12)
                }}>
                    Find &amp; Replace
                </button>
                <Button className="icon-button" aria-label="Close Find and Replace" title="Close Find and Replace" onClick={close}>×</Button>
            </header>
            <div className="floating-editor-search-fields" ref={searchContainerRef} />
        </section>,
        document.body,
    )
}
