import { useId } from "react"

import Button from "./Button.jsx"
import { getPopupGap } from "./popupSpacing.js"

export default function ToolbarControlGroup({ children, compact, label, leading, triggerRef, triggerIcon, align = "start", keepOpenOn = ".zoom-control" }) {
    const id = useId()
    // Keep the collapse button's click from activating a reused popover trigger.
    if (!compact) return <div className="panel-controls">{leading}{children}</div>

    return (
        <div className="panel-controls">
            {leading}
            <Button key="overflow" ref={triggerRef} className="icon-button" aria-label={label} title={label} popoverTarget={id} onClick={event => {
                const button = event.currentTarget
                const bounds = button.getBoundingClientRect()
                const gap = getPopupGap()
                const menu = button.popoverTargetElement
                if (align === "end") {
                    const end = Math.min(window.innerWidth - gap, Math.max(bounds.right, 180))
                    menu.style.right = `${window.innerWidth - end}px`
                    menu.style.maxWidth = `${end - gap}px`
                }
                else menu.style.left = `${Math.max(gap, Math.min(bounds.left, window.innerWidth - 180))}px`
                menu.style.top = `${bounds.bottom + gap}px`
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
