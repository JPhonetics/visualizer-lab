import { useId } from "react"

import Button from "../../components/ui/Button.jsx"
import { getPopupGap } from "../../components/ui/popupSpacing.js"

export default function PreviewControlGroup({ children, compact, label, leading, triggerRef, align = "start" }) {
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
                if (align === "end") menu.style.right = `${Math.max(gap, window.innerWidth - bounds.right)}px`
                else menu.style.left = `${Math.max(gap, Math.min(bounds.left, window.innerWidth - 180))}px`
                menu.style.top = `${bounds.bottom + gap}px`
            }}>
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                    <circle cx="8" cy="3" r="1.25" />
                    <circle cx="8" cy="8" r="1.25" />
                    <circle cx="8" cy="13" r="1.25" />
                </svg>
            </Button>
            <div className="preview-overflow-actions" id={id} popover="auto" role="group" aria-label={label} onClick={event => {
                if (event.target.closest("button") && !event.target.closest(".zoom-control")) event.currentTarget.hidePopover()
            }}>
                {children}
            </div>
        </div>
    )
}
