import { useId, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { useHref } from "react-router-dom"

import Panel from "./Panel.jsx"
import CollapsedPanelRail from "./CollapsedPanelRail.jsx"
import BoxModelPopup from "../../features/preview/BoxModelPopup.jsx"
import createPreviewDocument from "../../features/preview/previewDocument.js"
import PreviewConsole from "../../features/preview/PreviewConsole.jsx"
import PreviewToolbar from "../../features/preview/PreviewToolbar.jsx"
import PreviewViewport from "../../features/preview/PreviewViewport.jsx"
import useDebouncedSources from "../../features/preview/useDebouncedSources.js"
import usePreviewBoxModel from "../../features/preview/usePreviewBoxModel.js"
import usePreviewControls from "../../features/preview/usePreviewControls.js"
import usePreviewFullscreen from "../../features/preview/usePreviewFullscreen.js"
import usePreviewSize from "../../features/preview/usePreviewSize.js"

// ==============================
// PREVIEW PANEL
// ==============================

/*
    Summary:
    PreviewPanel places the reusable Preview feature inside the
    main Visualizer Lab workspace.

    Most Preview behavior now lives in reusable feature files:

    usePreviewControls
    -> CSS / JS / device / zoom / reload state.

    usePreviewSize
    -> live responsive viewport measurement.

    PreviewToolbar
    -> controls and dimension readout.

    PreviewViewport
    -> device sizing, zoom, and iframe presentation.

    PreviewPanel is responsible primarily for composition and for
    behavior specific to the main application workspace:

    Collapse Preview
    Open Visualized in a new tab

    Key concepts:

    Composition
    -> combines smaller focused components and hooks.

    useHref
    -> asks React Router to build the correct URL for a route.

    URLSearchParams
    -> encodes the current Preview configuration into the new
       Visualized tab's URL.

    window.open()
    -> opens that route in a separate browser tab.

    Used by:
    AppShell.jsx

    Uses:
    Panel.jsx
    previewDocument.js
    PreviewToolbar.jsx
    PreviewViewport.jsx
    usePreviewControls.js
    usePreviewSize.js

    See:
    VisualizedPage.jsx
    -> reads the settings supplied in the URL and displays the
       standalone Preview.
*/


function PreviewPanel({
    collapsed,
    onCollapse,
    onExpand,
    editorSession,
    snapshots,
}) {

    // ==============================
    // PREVIEW CONTROLS
    // ==============================

    const {
        currentDevice,
        handleCssToggle,
        handleDeviceChange,
        handleJsToggle,
        handlePreviewReload,
        isCssEnabled,
        isJsEnabled,
        previewReloadKey,
        setZoom,
        zoom,
    } = usePreviewControls()


    const [standaloneError, setStandaloneError] = useState("")
    const [consoleOpen, setConsoleOpen] = useState(false)
    const consoleId = useId()
    const { fullscreenRef, fullscreenError, isFullscreen, onFullscreenToggle } = usePreviewFullscreen()
    const sources = useSyncExternalStore(editorSession.subscribe, editorSession.getSnapshot)
    const [debouncedSources, flushSources] = useDebouncedSources(sources)
    const boxModel = usePreviewBoxModel(debouncedSources, editorSession, isCssEnabled)
    const boxModelTrigger = useRef(null)
    const documentContent = useMemo(() => createPreviewDocument(debouncedSources, {
        isCssEnabled,
        isJsEnabled,
        inspectBoxModel: boxModel.enabled,
        boxModelSourceMap: boxModel.sourceMap,
        captureConsole: true,
    }), [debouncedSources, isCssEnabled, isJsEnabled, boxModel.enabled, boxModel.sourceMap])

    function handleReload() {
        flushSources()
        handlePreviewReload()
    }


    // ==============================
    // PREVIEW DIMENSIONS
    // ==============================

    const {
        previewSize,
        previewViewportRef,
    } = usePreviewSize()


    // ==============================
    // VISUALIZED URL
    // ==============================

    /*
        URLSearchParams converts the current Preview configuration
        into a standard query string.

        Example:

        ?device=tablet&zoom=125&css=true&js=false

        This lets the new browser tab recreate the same initial
        viewing configuration without sharing React state between
        two browser tabs.
    */
    const visualizedSearch =
        new URLSearchParams({
            css:
                String(isCssEnabled),

            device:
                currentDevice.id,

            js:
                String(isJsEnabled),

            zoom:
                String(zoom),
        })


    /*
        useHref() lets React Router build the route URL using the
        application router.
    */
    const visualizedHref =
        useHref({
            pathname:
                "/frontend/visualized",

            search:
                `?${visualizedSearch.toString()}`,
        })


    // ==============================
    // OPEN IN NEW TAB
    // ==============================

    function handleOpenNewTab() {

        /*
            noopener
            -> prevents the new page from controlling the opener
               through window.opener.

            noreferrer
            -> also removes referrer information.

            The new tab is still the same Visualizer Lab app; it
            simply starts at the Visualized route.
        */
        const snapshotId = snapshots.create(editorSession.getSnapshot())
        if (!snapshotId) {
            setStandaloneError("Standalone Preview is unavailable in this browser. You can still use workspace Preview.")
            return
        }
        setStandaloneError("")
        const url = new URL(visualizedHref, window.location.href)
        url.searchParams.set("snapshot", snapshotId)
        try {
            window.open(url.href, "_blank", "noopener,noreferrer")
        } catch {
            snapshots.release(snapshotId)
            setStandaloneError("Standalone Preview could not open. You can still use workspace Preview.")
        }
    }


    // ==============================
    // PREVIEW HEADER
    // ==============================

    const previewHeader = (
        <PreviewToolbar
            boxModelEnabled={boxModel.enabled}
            boxModelTriggerRef={boxModelTrigger}
            collapsed={collapsed}
            consoleId={consoleId}
            consoleOpen={consoleOpen && !collapsed}
            currentDevice={currentDevice}
            isCssEnabled={isCssEnabled}
            isFullscreen={isFullscreen}
            isJsEnabled={isJsEnabled}
            onCollapse={() => {
                if (boxModel.enabled) boxModel.toggle()
                onCollapse()
            }}
            onBoxModelToggle={() => {
                if (collapsed) onExpand()
                boxModel.toggle()
            }}
            onConsoleToggle={() => {
                if (collapsed) onExpand()
                setConsoleOpen(open => collapsed || !open)
            }}
            onCssToggle={handleCssToggle}
            onDeviceChange={handleDeviceChange}
            onFullscreenToggle={onFullscreenToggle && (() => {
                if (collapsed) onExpand()
                onFullscreenToggle()
            })}
            onJsToggle={() => {
                if (boxModel.enabled) boxModel.toggle()
                handleJsToggle()
            }}
            onOpenNewTab={handleOpenNewTab}
            onReload={handleReload}
            onZoomChange={setZoom}
            previewSize={previewSize}
            showCollapse={!collapsed && !isFullscreen}
            showTitle={!collapsed}
            zoom={zoom}
        />
    )


    return (
        <Panel
            ref={fullscreenRef}
            header={previewHeader}
            className={`preview-panel${collapsed ? " preview-panel-collapsed" : ""}`}
        >
            {collapsed && <CollapsedPanelRail expandDirection="left" label="Preview" onExpand={onExpand} />}
            <PreviewViewport
                currentDevice={currentDevice}
                frameRef={boxModel.frameRef}
                isJsEnabled={isJsEnabled}
                documentContent={
                    documentContent
                }
                previewReloadKey={
                    previewReloadKey
                }
                onFrameLoad={boxModel.restoreSelection}
                previewViewportRef={
                    previewViewportRef
                }
                zoom={zoom}
            />
            <PreviewConsole expanded={consoleOpen} frameRef={boxModel.frameRef} id={consoleId} isJsEnabled={isJsEnabled} />
            {!collapsed && boxModel.enabled && <BoxModelPopup
                triggerRef={boxModelTrigger}
                measurements={boxModel.measurements}
                onClose={boxModel.toggle}
                canAdjust={isCssEnabled && sources === debouncedSources}
                adjustmentDraft={boxModel.adjustmentDraft}
                scope={boxModel.scope}
                onScopeChange={boxModel.changeScope}
                onAdjust={boxModel.adjust}
                onReset={boxModel.resetAdjustments}
                onResetSelection={boxModel.resetSelection}
            />}
            {(fullscreenError || standaloneError) && <p className="preview-source-error" role="alert">{fullscreenError || standaloneError}</p>}
        </Panel>
    )
}

export default PreviewPanel
