import { useEffect, useId, useRef } from "react"

import Button from "./Button.jsx"
import { getPopupGap, getPopupInlineBounds } from "./popupSpacing.js"

function positionMenu(button, align, boundary) {
    const bounds = button.getBoundingClientRect()
    const gap = getPopupGap()
    const menu = button.popoverTargetElement
    if (align === "end") {
        const limits = boundary?.getBoundingClientRect()
        const end = limits
            ? Math.min(bounds.right, limits.right - gap, window.innerWidth - gap)
            : Math.min(window.innerWidth - gap, Math.max(bounds.right, 180))
        menu.style.right = `${window.innerWidth - end}px`
        if (limits) {
            const { left, right } = getPopupInlineBounds(boundary)
            menu.style.left = `${left}px`
            menu.style.right = "auto"
            menu.style.width = "max-content"
            menu.style.maxWidth = `${Math.max(0, right - left)}px`
        } else {
            menu.style.maxWidth = `${end - gap}px`
        }
    } else {
        menu.style.left = `${Math.max(gap, Math.min(bounds.left, window.innerWidth - 180))}px`
    }
    menu.style.top = `${bounds.bottom + gap}px`
}

export default function ToolbarControlGroup({ children, compact, label, leading, triggerRef, triggerIcon, align = "start", boundarySelector, keepOpenOn = ".zoom-control" }) {
    const id = useId()
    const groupRef = useRef(null)
    useEffect(() => {
        if (!compact || !boundarySelector) return
        const group = groupRef.current
        const boundary = group.closest(boundarySelector)
        if (!boundary) return
        const button = group.querySelector("[popovertarget]")
        const observer = new ResizeObserver(() => {
            if (button.popoverTargetElement?.matches(":popover-open")) positionMenu(button, align, boundary)
        })
        observer.observe(boundary)
        observer.observe(document.documentElement)
        return () => observer.disconnect()
    }, [align, boundarySelector, compact])
    // Keep the collapse button's click from activating a reused popover trigger.
    if (!compact) return <div className="panel-controls">{leading}{children}</div>

    return (
        <div className="panel-controls" ref={groupRef}>
            {leading}
            <Button key="overflow" ref={triggerRef} className="icon-button" aria-label={label} title={label} popoverTarget={id} onClick={event => {
                const button = event.currentTarget
                positionMenu(button, align, boundarySelector ? button.closest(boundarySelector) : null)
            }}>
                {triggerIcon ?? <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                    <circle cx="8" cy="3" r="1.25" />
                    <circle cx="8" cy="8" r="1.25" />
                    <circle cx="8" cy="13" r="1.25" />
                </svg>}
            </Button>
            <div className="toolbar-overflow-actions" id={id} popover="auto" role="group" aria-label={label} onClick={event => {
                if (event.target.closest("button") && !event.target.closest(keepOpenOn)) event.currentTarget.hidePopover()
            }}>
                {children}
            </div>
        </div>
    )
}
