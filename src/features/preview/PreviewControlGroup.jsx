import { useId } from "react"

import Button from "../../components/ui/Button.jsx"
import { getPopupGap } from "../../components/ui/popupSpacing.js"

export default function PreviewControlGroup({ children, collapsed, label }) {
    const id = useId()
    // Keep the collapse button's click from activating a reused popover trigger.
    if (!collapsed) return <div key="inline" className="panel-controls">{children}</div>

    return (
        <div key="overflow" className="panel-controls">
            <Button className="icon-button" aria-label={label} title={label} popoverTarget={id} onClick={event => {
                const button = event.currentTarget
                const bounds = button.getBoundingClientRect()
                const gap = getPopupGap()
                button.popoverTargetElement.style.right = `${window.innerWidth - bounds.left + gap}px`
                button.popoverTargetElement.style.top = `${bounds.top}px`
            }}>
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                    <circle cx="8" cy="3" r="1.25" />
                    <circle cx="8" cy="8" r="1.25" />
                    <circle cx="8" cy="13" r="1.25" />
                </svg>
            </Button>
            <div className="preview-collapsed-actions" id={id} popover="auto" role="group" aria-label={label} onClick={event => {
                if (event.target.closest("button") && !event.target.closest(".zoom-control")) event.currentTarget.hidePopover()
            }}>
                {children}
            </div>
        </div>
    )
}
