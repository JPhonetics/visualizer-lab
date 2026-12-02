import { useLayoutEffect, useRef, useState } from "react"

import Button from "../../components/ui/Button.jsx"
import DeviceIcon from "./DeviceIcon.jsx"
import PreviewControlGroup from "./PreviewControlGroup.jsx"
import ZoomControl from "./ZoomControl.jsx"

// ==============================
// PREVIEW TOOLBAR
// ==============================

/*
    Summary:
    PreviewToolbar renders the reusable controls for interacting
    with a rendered Preview.

    It does NOT own Preview state.

    Instead, its current values and event handlers are supplied
    through props.

    The toolbar supports two presentation contexts:

    panel
    -> used inside the normal PreviewPanel header.

    floating
    -> used by the standalone Visualized page.

    VisualizedPage now places its title and viewport dimensions
    in a separate collapsible header tab above the controls.

    Because of that, showTitle can hide the normal centered title
    group without creating a second toolbar implementation.

    Key concepts:

    Presentational component
    -> receives state and behavior instead of owning them.

    Props
    -> customize controls, content, and presentation.

    Conditional rendering
    -> controls and title sections can be omitted when they do
       not make sense in a particular context.

    Used by:
    PreviewPanel.jsx
    VisualizedPage.jsx

    Uses:
    Button.jsx
    ZoomControl.jsx

    See:
    usePreviewControls.js
    -> owns the state used by these controls.

    usePreviewSize.js
    -> supplies viewport dimensions.

    VisualizedPage.jsx
    -> renders its own Visualized header tab.
*/


function PreviewToolbar({
    boxModelEnabled,
    boxModelTriggerRef,
    consoleId,
    consoleOpen,
    consoleTriggerRef,
    currentDevice,
    isCssEnabled,
    isFullscreen,
    isJsEnabled,
    onCollapse,
    onConsoleToggle,
    onBoxModelToggle,
    onCssToggle,
    onDeviceChange,
    onFullscreenToggle,
    onJsToggle,
    onOpenNewTab,
    onReload,
    onZoomChange,
    previewSize,
    showCollapse = true,
    showOpenNewTab = true,
    showTitle = true,
    title = "Preview",
    variant = "panel",
    zoom,
}) {
    const toolbar = useRef(null)
    const [compact, setCompact] = useState(false)
    useLayoutEffect(() => {
        if (variant !== "panel") return
        const element = toolbar.current
        const update = () => {
            const width = element.clientWidth
            if (width) setCompact(width < 470)
        }
        update()
        const observer = new ResizeObserver(update)
        observer.observe(element)
        return () => observer.disconnect()
    }, [variant])

    const collapseButton = showCollapse && (
        <Button className="panel-collapse-button" title="Collapse Preview" aria-label="Collapse Preview" onClick={onCollapse}>›</Button>
    )

    return (
        <div
            ref={toolbar}
            className={`preview-header-layout preview-toolbar-${variant}${compact ? " preview-toolbar-compact" : ""}`}
        >

            {/* ==============================
                RENDER CONTROLS
                ============================== */}

            <PreviewControlGroup compact={compact} label="Preview source controls" leading={collapseButton} triggerRef={compact ? consoleTriggerRef : undefined}>

                <Button
                    className={`preview-toggle ${
                        isCssEnabled
                            ? "active"
                            : ""
                    }`}
                    title={isCssEnabled ? "Turn CSS off" : "Turn CSS on"}
                    aria-pressed={isCssEnabled}
                    onClick={onCssToggle}
                >
                    CSS
                </Button>

                <Button
                    className={`preview-toggle ${
                        isJsEnabled
                            ? "active"
                            : ""
                    }`}
                    title={isJsEnabled ? "Turn JavaScript off" : "Turn JavaScript on"}
                    aria-pressed={isJsEnabled}
                    onClick={onJsToggle}
                >
                    JS
                </Button>

                <Button
                    className="icon-button"
                    title="Reload"
                    aria-label="Reload"
                    onClick={onReload}
                >
                    ↻
                </Button>

                {onConsoleToggle && (
                    <Button ref={compact ? undefined : consoleTriggerRef} className="icon-button preview-console-button" title="Console" aria-label="Console" aria-expanded={consoleOpen} aria-controls={consoleId} aria-describedby={`${consoleId}-errors`} onClick={onConsoleToggle}>
                        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="1.5" y="2.5" width="13" height="11" rx="1.5" />
                            <path d="m4 6 2 2-2 2m4 0h4" />
                        </svg>
                    </Button>
                )}

            </PreviewControlGroup>


            {/* ==============================
                VIEWPORT INFORMATION
                ============================== */}

            {showTitle && (
                <div
                    className="preview-title-group"
                >
                    {title && (
                        <strong className="preview-title">
                            {title}
                        </strong>
                    )}

                    <span
                        className="preview-size"
                        title="Preview viewport size in CSS pixels"
                    >
                        {previewSize.width}
                        {" × "}
                        {previewSize.height}
                    </span>
                </div>
            )}


            {/* ==============================
                VIEW CONTROLS
                ============================== */}

            {/* Announce device changes independently of continuously measured sizes. */}
            <span className="screen-reader-only" role="status" aria-label="Preview device" aria-atomic="true">
                {currentDevice.label} selected.
                {currentDevice.width
                    ? ` Width capped at ${currentDevice.width} CSS pixels.`
                    : " Width follows available space."}
            </span>

            <PreviewControlGroup compact={compact} label="Preview view controls" align="end" triggerRef={compact ? boxModelTriggerRef : undefined}>

                {onBoxModelToggle && (
                    <Button
                        className="icon-button preview-box-model-button"
                        ref={compact ? undefined : boxModelTriggerRef}
                        aria-label="Box Model"
                        aria-haspopup="dialog"
                        aria-pressed={boxModelEnabled}
                        title={isJsEnabled ? "Box Model" : "Turn Preview JavaScript on to inspect spacing"}
                        disabled={!isJsEnabled}
                        onClick={onBoxModelToggle}
                    >
                        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4">
                            <rect x="1.5" y="1.5" width="13" height="13" rx="1.5" />
                            <rect x="5" y="5" width="6" height="6" rx="0.5" />
                        </svg>
                    </Button>
                )}

                <Button
                    className="icon-button"
                    title={currentDevice.label}
                    aria-label={`${currentDevice.label}. Change device.`}
                    onClick={onDeviceChange}
                >
                    <DeviceIcon deviceId={currentDevice.id} />
                </Button>

                <ZoomControl
                    zoom={zoom}
                    onZoomChange={onZoomChange}
                />

                {onFullscreenToggle && (
                    <Button
                        className="icon-button"
                        title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                        aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                        onClick={onFullscreenToggle}
                    >
                        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d={isFullscreen ? "M2 6h4V2m8 4h-4V2M2 10h4v4m8-4h-4v4" : "M6 2H2v4m8-4h4v4M6 14H2v-4m8 4h4v-4"} />
                        </svg>
                    </Button>
                )}

                {showOpenNewTab && (
                    <Button
                        className="icon-button"
                        title="Open in new tab"
                        aria-label="Open in new tab"
                        onClick={onOpenNewTab}
                    >
                        ↗
                    </Button>
                )}

            </PreviewControlGroup>

        </div>
    )
}

export default PreviewToolbar
