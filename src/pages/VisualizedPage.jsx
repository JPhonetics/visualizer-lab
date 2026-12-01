import {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react"
import { useSearchParams } from "react-router-dom"

import createPreviewDocument from "../features/preview/previewDocument.js"
import PreviewToolbar from "../features/preview/PreviewToolbar.jsx"
import PreviewViewport from "../features/preview/PreviewViewport.jsx"
import usePreviewControls from "../features/preview/usePreviewControls.js"
import usePreviewFullscreen from "../features/preview/usePreviewFullscreen.js"
import usePreviewSize from "../features/preview/usePreviewSize.js"

import useVisualizedSources from "../features/preview/useVisualizedSources.js"
import { getSavedTheme, THEME_STORAGE_KEY, watchThemePreference } from "../features/theme/themePreference.js"

import "../styles/visualized-page.css"

const dockKeyMoves = {
    ArrowLeft: [-12, 0],
    ArrowRight: [12, 0],
    ArrowUp: [0, -12],
    ArrowDown: [0, 12],
}

function clampDockPosition(dock, { centerX, top }) {
    const viewport = document.documentElement
    const halfWidth = dock.offsetWidth / 2
    return {
        centerX: Math.max(halfWidth, Math.min(centerX, viewport.clientWidth - halfWidth)),
        top: Math.max(0, Math.min(top, viewport.clientHeight - dock.offsetHeight)),
    }
}

// ==============================
// VISUALIZED PAGE
// ==============================

/*
    Summary:
    VisualizedPage is the standalone rendered view opened from
    Preview's Open in new tab control.

    The rendered Preview occupies the entire browser viewport.

    A compact floating control area sits near the bottom of the
    page.

    Above that control area is a Visualized tab.

    Clicking the Visualized tab:

    expanded
    -> hides the controls.

    collapsed
    -> shows only the rounded Visualized tab.

    Clicking it again restores the controls.

    The title tab always remains visible.

    Key concepts:

    Local UI state
    -> isControlsExpanded only affects this page instance.

    Conditional rendering
    -> the control bar is only rendered when expanded.

    Overlay UI
    -> controls float above the Preview and do not consume layout
       space.

    Used by:
    App.jsx

    Route:
    /frontend/visualized

    Uses:
    previewDocument.js
    PreviewToolbar.jsx
    PreviewViewport.jsx
    usePreviewControls.js
    usePreviewSize.js

    See:
    PreviewPanel.jsx
    -> opens this standalone page.
*/


function VisualizedPage() {
    useEffect(() => {
        let stopWatching = watchThemePreference(getSavedTheme())
        function syncTheme(event) {
            if (event.key !== THEME_STORAGE_KEY && event.key !== null) return
            stopWatching()
            stopWatching = watchThemePreference(getSavedTheme())
        }
        window.addEventListener("storage", syncTheme)
        return () => {
            window.removeEventListener("storage", syncTheme)
            stopWatching()
        }
    }, [])

    // ==============================
    // URL SETTINGS
    // ==============================

    const [searchParams] =
        useSearchParams()


    // ==============================
    // CONTROL BAR VISIBILITY
    // ==============================

    /*
        This state is intentionally NOT persisted.

        Every newly opened Visualized page begins with the controls
        visible.

        The user can then collapse them when they want an
        unobstructed view.
    */
    const [
        isControlsExpanded,
        setIsControlsExpanded,
    ] = useState(true)


    // ==============================
    // INITIAL PREVIEW SETTINGS
    // ==============================

    const initialIsCssEnabled =
        searchParams.get("css")
        !== "false"

    const initialIsJsEnabled =
        searchParams.get("js")
        !== "false"

    const initialDeviceId =
        searchParams.get("device")
        ?? "desktop"

    const initialZoom =
        searchParams.get("zoom")
        ?? 100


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
    } = usePreviewControls({
        initialDeviceId,
        initialIsCssEnabled,
        initialIsJsEnabled,
        initialZoom,
    })


    const snapshot = useVisualizedSources(searchParams.get("snapshot"))
    const documentContent = useMemo(() => createPreviewDocument(snapshot.sources ?? {}, {
        isCssEnabled,
        isJsEnabled,
    }), [snapshot.sources, isCssEnabled, isJsEnabled])


    // ==============================
    // LIVE PREVIEW SIZE
    // ==============================

    const {
        previewSize,
        previewViewportRef,
    } = usePreviewSize()


    // ==============================
    // TOGGLE CONTROL BAR
    // ==============================

    function handleControlsToggle() {
        setIsControlsExpanded(
            (currentState) =>
                !currentState,
        )
    }


    // ==============================
    // BROWSER TAB TITLE
    // ==============================

    useEffect(() => {
        document.title =
            "Visualized - Visualizer Lab"
    }, [])

    const { fullscreenRef, fullscreenError, isFullscreen, onFullscreenToggle } = usePreviewFullscreen()
    const dockRef = useRef(null)
    const dragOffset = useRef(null)
    const suppressDockClick = useRef(false)
    const [dockPosition, setDockPosition] = useState(null)

    function moveDock(centerX, top) {
        setDockPosition(clampDockPosition(dockRef.current, { centerX, top }))
    }

    function beginDockDrag(event) {
        if (event.button !== 0 || dragOffset.current) return
        suppressDockClick.current = false
        if (event.target.closest(".zoom-popup, input, select, textarea, a, button:not(.visualized-tab, .visualized-dock-grip)")) return
        const { left, top, width } = dockRef.current.getBoundingClientRect()
        const { pointerId, clientX, clientY } = event
        dragOffset.current = { pointerId, clientX, clientY, centerX: left + width / 2, top }
        const handle = event.target.closest(".visualized-tab, .visualized-dock-grip") ?? event.currentTarget
        handle.setPointerCapture(pointerId)
    }

    function dragDock(event) {
        const start = dragOffset.current
        if (start?.pointerId !== event.pointerId) return
        const x = event.clientX - start.clientX
        const y = event.clientY - start.clientY
        if (!suppressDockClick.current && Math.hypot(x, y) < 4) return
        suppressDockClick.current = true
        moveDock(start.centerX + x, start.top + y)
    }

    function moveDockWithKeys(event) {
        const direction = dockKeyMoves[event.key]
        if (!direction) return
        event.preventDefault()
        const { left, top, width } = dockRef.current.getBoundingClientRect()
        moveDock(left + width / 2 + direction[0], top + direction[1])
    }

    useEffect(() => {
        const dock = dockRef.current
        const observer = new ResizeObserver(() => {
            setDockPosition(previous => {
                if (!previous) return previous
                const next = clampDockPosition(dock, previous)
                return next.centerX === previous.centerX && next.top === previous.top ? previous : next
            })
        })
        observer.observe(dock)
        observer.observe(document.documentElement)
        return () => observer.disconnect()
    }, [])

    return (
        <main ref={fullscreenRef} className="visualized-page">

            {/* ==============================
                FULL-PAGE PREVIEW
                ============================== */}

            <div className="visualized-preview-area">
                {fullscreenError && <p className="visualized-source-note" role="alert">{fullscreenError}</p>}
                {snapshot.status === "empty" && (
                    <p className="visualized-source-note">Open this view from the workspace to preview your code.</p>
                )}
                {snapshot.status === "unavailable" && (
                    <p className="visualized-source-note" role="alert">
                        This preview snapshot is unavailable. Reopen it from the workspace.
                    </p>
                )}
                <PreviewViewport
                    currentDevice={currentDevice}
                    isJsEnabled={isJsEnabled}
                    documentContent={
                        documentContent
                    }
                    previewReloadKey={
                        previewReloadKey
                    }
                    previewViewportRef={
                        previewViewportRef
                    }
                    zoom={zoom}
                />
            </div>


            {/* ==============================
                FLOATING VISUALIZED CONTROLS
                ============================== */}

            <div
                ref={dockRef}
                style={dockPosition ? { left: dockPosition.centerX, top: dockPosition.top, bottom: "auto" } : undefined}
                data-zoom-below={dockPosition?.top < 160 || undefined}
                onPointerDown={beginDockDrag}
                onPointerMove={dragDock}
                onLostPointerCapture={() => { dragOffset.current = null }}
                className={`visualized-control-dock ${
                    isControlsExpanded
                        ? "expanded"
                        : "collapsed"
                }`}
            >

                {/* ==============================
                    VISUALIZED TAB
                    ============================== */}

                {/*
                    When expanded:
                    -> the tab only shows "Visualized".
                    -> the pixel dimensions live inside PreviewToolbar.

                    When collapsed:
                    -> PreviewToolbar is hidden.
                    -> the dimensions move into this tab so viewport
                    information remains visible.
                */}
                <div className="visualized-dock-header">
                    <button
                        className="visualized-tab"
                        type="button"
                        aria-expanded={isControlsExpanded}
                        onKeyDown={moveDockWithKeys}
                        onClick={event => {
                            if (event.detail === 0 || !suppressDockClick.current) handleControlsToggle()
                        }}
                    >
                        <span className="visualized-tab-title">
                            Visualized
                        </span>

                        {!isControlsExpanded && (
                            <span className="visualized-tab-size">
                                {previewSize.width}
                                {" × "}
                                {previewSize.height}
                            </span>
                        )}
                    </button>
                    {isControlsExpanded && <button
                        className="button icon-button visualized-dock-grip"
                        type="button"
                        title="Drag to move toolbar"
                        aria-label="Move toolbar with the arrow keys"
                        onKeyDown={moveDockWithKeys}
                    >
                        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M8 2v12M2 8h12M6 4l2-2 2 2M6 12l2 2 2-2M4 6 2 8l2 2m8-4 2 2-2 2" />
                        </svg>
                    </button>}
                </div>


                {/* ==============================
                    CONTROL BAR
                    ============================== */}

                {isControlsExpanded && (
                    <div className="visualized-toolbar-shell">
                        <PreviewToolbar
                            currentDevice={currentDevice}
                            isCssEnabled={isCssEnabled}
                            isFullscreen={isFullscreen}
                            isJsEnabled={isJsEnabled}
                            onCssToggle={handleCssToggle}
                            onDeviceChange={handleDeviceChange}
                            onFullscreenToggle={onFullscreenToggle}
                            onJsToggle={handleJsToggle}
                            onReload={handlePreviewReload}
                            onZoomChange={setZoom}
                            previewSize={previewSize}
                            showCollapse={false}
                            showOpenNewTab={false}
                            showTitle={true}
                            title=""
                            variant="floating"
                            zoom={zoom}
                        />
                    </div>
                )}

            </div>

        </main>
    )
}

export default VisualizedPage
