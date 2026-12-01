import {
    useEffect,
    useRef,
    useState,
} from "react"
import {
    useLocation,
    useNavigate,
} from "react-router-dom"

import EditorHelp from "../../features/editor/EditorHelp.jsx"
import ThemeControl from "../../features/theme/ThemeControl.jsx"
import Button from "../ui/Button.jsx"
import CloseIcon from "../ui/CloseIcon.jsx"

// ==============================
// TOP BAR
// ==============================

// Summary:
// TopBar displays the current Visualizer, its description,
// Theme controls, and support button.
//
// The Visualizer selector is already structured as a dropdown,
// even though Frontend is currently the only available option.
//
// That means future visualizers can be added by inserting another
// object into VISUALIZERS rather than rebuilding the dropdown.
//
// Key concepts:
//
// useState
// -> tracks whether the dropdown is open.
//
// useRef
// -> references the dropdown container so clicks outside of it
//    can close the dropdown.
//
// useEffect
// -> temporarily listens for outside pointer events.
//
// useLocation
// -> tells us which route is currently active.
//
// useNavigate
// -> changes routes without refreshing the browser.
//
// Array.map()
// -> creates one dropdown button for each Visualizer.
//
// Used by:
// AppShell.jsx
// VisualizerPlaceholderPage.jsx
//
// Uses:
// Button.jsx
// ThemeControl.jsx
// React Router
//
// See:
// App.jsx
// -> defines the routes used by the Visualizer selector.
//
// src/styles/app-shell.css
// -> TopBar and dropdown presentation.


// ==============================
// AVAILABLE VISUALIZERS
// ==============================

/*
    For now, Frontend is the only Visualizer that is actually
    available.

    Later we can add:

    JavaScript
    Python
    SQL

    by adding more objects to this array.

    The dropdown itself does not need to be redesigned.
*/
const VISUALIZERS = [
    {
        description:
            "Visualize how HTML, CSS, and JavaScript work together.",
        id: "frontend",
        label: "Frontend",
        path: "/frontend",
    },
]


// ==============================
// FIND ACTIVE VISUALIZER
// ==============================

/*
    pathname is the current browser route.

    Example:

    /frontend
    /frontend/visualized

    startsWith() allows both of those routes to still identify
    Frontend as the active Visualizer.

    The fallback uses Frontend because it is currently our only
    available Visualizer.
*/
function getActiveVisualizer(pathname) {
    return (
        VISUALIZERS.find(
            (visualizer) =>
                pathname.startsWith(
                    visualizer.path,
                ),
        )
        ?? VISUALIZERS[0]
    )
}


function TopBar() {
    const aboutDialog = useRef(null)

    // ==============================
    // ROUTING
    // ==============================

    const location = useLocation()

    const navigate = useNavigate()


    // ==============================
    // ACTIVE VISUALIZER
    // ==============================

    const activeVisualizer =
        getActiveVisualizer(
            location.pathname,
        )


    // ==============================
    // DROPDOWN STATE
    // ==============================

    const [
        isVisualizerMenuOpen,
        setIsVisualizerMenuOpen,
    ] = useState(false)


    // ==============================
    // DROPDOWN DOM REFERENCE
    // ==============================

    /*
        visualizerSelectorRef points to the wrapper containing:

        Frontend button
        +
        dropdown

        We use this reference to determine whether a pointer click
        happened inside or outside of the selector.
    */
    const visualizerSelectorRef =
        useRef(null)
    const visualizerTriggerRef = useRef(null)

    function handleSelectorKeyDown(event) {
        if (event.key === "Escape" && isVisualizerMenuOpen) {
            event.preventDefault()
            setIsVisualizerMenuOpen(false)
            visualizerTriggerRef.current?.focus()
        }
    }

    function handleSelectorBlur(event) {
        if (!event.currentTarget.contains(event.relatedTarget)) {
            setIsVisualizerMenuOpen(false)
        }
    }


    // ==============================
    // TOGGLE DROPDOWN
    // ==============================

    function handleVisualizerMenuToggle() {
        setIsVisualizerMenuOpen(
            (currentState) =>
                !currentState,
        )
    }


    // ==============================
    // SELECT VISUALIZER
    // ==============================

    /*
        Clicking a dropdown option:

        1. Navigates to that Visualizer.
        2. Closes the dropdown.

        Frontend is currently the only option, but this function
        already supports future Visualizers.
    */
    function handleVisualizerSelect(
        visualizer,
    ) {
        navigate(
            visualizer.path,
        )

        setIsVisualizerMenuOpen(false)
        visualizerTriggerRef.current?.focus()
    }


    // ==============================
    // CLOSE ON OUTSIDE CLICK
    // ==============================

    useEffect(() => {
        if (!isVisualizerMenuOpen) {
            return
        }


        function handlePointerDown(event) {
            const selector =
                visualizerSelectorRef.current

            if (!selector) {
                return
            }


            /*
                contains() checks whether the clicked DOM element
                lives somewhere inside our Visualizer selector.

                If it does, we leave the menu alone.

                If it does not, we close the menu.
            */
            if (
                !selector.contains(
                    event.target,
                )
            ) {
                setIsVisualizerMenuOpen(false)
            }
        }


        window.addEventListener(
            "pointerdown",
            handlePointerDown,
        )


        return () => {
            window.removeEventListener(
                "pointerdown",
                handlePointerDown,
            )
        }
    }, [
        isVisualizerMenuOpen,
    ])


    return (
        <header className="top-bar">

            {/* ==============================
                LEFT SIDE
                ============================== */}

            <div className="top-bar-left">

                {/* ==============================
                    VISUALIZER DROPDOWN
                    ============================== */}

                <div
                    ref={visualizerSelectorRef}
                    className="visualizer-selector"
                    onKeyDown={handleSelectorKeyDown}
                    onBlur={handleSelectorBlur}
                >
                    <Button
                        ref={visualizerTriggerRef}
                        className="visualizer-select"
                        aria-expanded={
                            isVisualizerMenuOpen
                        }
                        aria-controls="visualizer-menu"
                        onClick={
                            handleVisualizerMenuToggle
                        }
                    >
                        <span>
                            {activeVisualizer.label}
                        </span>

                        <span
                            className="visualizer-select-arrow"
                            aria-hidden="true"
                        >
                            ▼
                        </span>
                    </Button>


                    {isVisualizerMenuOpen && (
                        <div
                            id="visualizer-menu"
                            className="visualizer-menu"
                        >
                            {VISUALIZERS.map(
                                (visualizer) => (
                                    <button
                                        key={visualizer.id}
                                        className={`visualizer-menu-item ${
                                            visualizer.id
                                            === activeVisualizer.id
                                                ? "active"
                                                : ""
                                        }`}
                                        type="button"
                                        aria-current={
                                            visualizer.id
                                            === activeVisualizer.id
                                                ? "page"
                                                : undefined
                                        }
                                        onClick={() =>
                                            handleVisualizerSelect(
                                                visualizer,
                                            )
                                        }
                                    >
                                        {visualizer.label}
                                    </button>
                                ),
                            )}
                        </div>
                    )}
                </div>


                {/* ==============================
                    CURRENT VISUALIZER DESCRIPTION
                    ============================== */}

                <span className="top-bar-description">
                    {activeVisualizer.description}
                </span>
                {activeVisualizer.id === "frontend" && <EditorHelp />}

            </div>


            {/* ==============================
                RIGHT SIDE
                ============================== */}

            <div className="top-bar-actions">

                <ThemeControl />

                <Button className="icon-button" aria-label="About" title="About Visualizer Lab" aria-haspopup="dialog" onClick={() => aboutDialog.current.showModal()}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="9" />
                        <path d="M12 11v5m0-8v.01" />
                    </svg>
                </Button>
                <dialog className="workspace-info-dialog" ref={aboutDialog} aria-labelledby="workspace-about-title">
                    <div className="workspace-info-dialog-heading">
                        <h2 id="workspace-about-title">About Visualizer Lab</h2>
                        <Button className="icon-button" aria-label="Close About" title="Close" onClick={() => aboutDialog.current.close()}><CloseIcon /></Button>
                    </div>
                    <p>Visualizer Lab is a browser-based workspace for learning and experimenting with HTML, CSS, and JavaScript. Edit your code and see the result in a live preview.</p>
                    <p>Start with a template or a blank project. Your projects are saved in this browser, and JSON export lets you take a copy with you.</p>
                </dialog>

                <Button className="button-accent">
                    ☕ Coffee
                </Button>

            </div>

        </header>
    )
}

export default TopBar
