import { closeSearchPanel } from "@codemirror/search"
import { useEffect, useRef } from "react"
import { createPortal } from "react-dom"

import Button from "../../components/ui/Button.jsx"
import CloseIcon from "../../components/ui/CloseIcon.jsx"
import { getPopupGap, placePopup } from "../../components/ui/popupSpacing.js"
import { closeGoToLine, openFindAndReplace, openGoToLine } from "./editorPopupCommands.js"

const margin = 6
const keyMoves = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
}

// CodeMirror owns the search fields. This frame owns only position and dismissal.
export default function FloatingSearchPanel({ editorRef, panelContainerRef, viewRef, kind }) {
    const panelRef = useRef(null)
    const drag = useRef(null)
    const position = useRef(null)
    const label = kind === "search" ? "Find and Replace" : "Go to line"

    useEffect(() => {
        const panel = panelRef.current
        const observer = new ResizeObserver(() => {
            if (!panel.offsetWidth) {
                position.current = null
                return
            }
            if (position.current) {
                movePanel(panel, ...position.current)
            } else {
                const editor = editorRef.current.closest(".editor-panel")
                const trigger = editor.querySelector(`[data-editor-popup="${kind}"]:not([popover] *)`)
                    ?? editor.querySelector(".editor-header-layout [popovertarget]")
                const anchor = (trigger ?? editorRef.current).getBoundingClientRect()
                panel.style.right = "auto"
                placePopup(panel, anchor.left + (anchor.width - panel.offsetWidth) / 2, (trigger ? anchor.bottom : anchor.top) + getPopupGap(), editor)
                position.current = [parseFloat(panel.style.left), parseFloat(panel.style.top)]
            }
        })
        observer.observe(document.documentElement)
        observer.observe(panel)
        return () => observer.disconnect()
    }, [editorRef, kind])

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
        if (kind === "search") closeSearchPanel(view)
        else closeGoToLine(view)
        view.focus()
    }

    function startDrag(event) {
        if (event.button !== 0 || event.target.closest("input, button:not(.floating-editor-search-grip)")) return
        const panel = panelRef.current
        drag.current = { id: event.pointerId, x: event.clientX - panel.offsetLeft, y: event.clientY - panel.offsetTop }
        event.currentTarget.setPointerCapture(event.pointerId)
        event.preventDefault()
    }

    function moveDrag(event) {
        if (drag.current?.id !== event.pointerId) return
        movePanel(panelRef.current, event.clientX - drag.current.x, event.clientY - drag.current.y)
    }

    // Escape workspace clipping so the panel can cross into Preview or the sidebar.
    return createPortal(
        <section ref={panelRef} className="floating-editor-search" data-kind={kind} aria-label={label} onKeyDown={event => {
            const macOrControl = event.metaKey || event.ctrlKey
            const view = viewRef.current
            if (event.key === "Escape" && !event.defaultPrevented) {
                event.preventDefault()
                close()
            } else if (view && macOrControl && !event.defaultPrevented) {
                if (kind === "line" && event.key.toLowerCase() === "f" && !event.altKey) {
                    event.preventDefault()
                    openFindAndReplace(view)
                } else if (kind === "search" && event.key.toLowerCase() === "g" && event.altKey) {
                    event.preventDefault()
                    openGoToLine(view)
                }
            }
        }}>
            <header className="floating-editor-search-header" onPointerDown={startDrag} onPointerMove={moveDrag} onLostPointerCapture={() => { drag.current = null }}>
                <button type="button" className="floating-editor-search-grip" aria-label={`Move ${label} with the arrow keys`} title={`Drag to move ${label}`} onKeyDown={event => {
                    const movement = keyMoves[event.key]
                    if (!movement) return
                    event.preventDefault()
                    const panel = panelRef.current
                    const [x, y] = movement
                    movePanel(panel, panel.offsetLeft + x * 12, panel.offsetTop + y * 12)
                }}>
                    {kind === "search" ? "Find & Replace" : label}
                </button>
                {kind === "line" && <div className="floating-editor-search-fields" ref={panelContainerRef} />}
                <Button className="icon-button" aria-label={`Close ${label}`} onClick={close}><CloseIcon /></Button>
            </header>
            {kind === "search" && <div className="floating-editor-search-fields" ref={panelContainerRef} />}
        </section>,
        document.body,
    )
}
