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
import CoffeeSupport from "./CoffeeSupport.jsx"

// ==============================
// TOP BAR
// ==============================

// Summary:
// TopBar displays the current Visualizer, its description,
// Theme controls, and support button.
//
// The dropdown lists only visualizers with a working workspace.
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

const VISUALIZERS = [
    {
        description: "Explore how HTML, CSS, and JavaScript shape a webpage.",
        id: "frontend",
        label: "Frontend",
        path: "/frontend",
    },
    {
        description: "Explore how Python code executes, one step at a time.",
        id: "python",
        label: "Python",
        path: "/python",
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

    The fallback uses Frontend as the default workspace.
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
                {["frontend", "python"].includes(activeVisualizer.id) && <EditorHelp language={activeVisualizer.id} />}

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
                <dialog className="workspace-info-dialog workspace-about-dialog" ref={aboutDialog} aria-labelledby="workspace-about-title">
                    <div className="workspace-info-dialog-heading">
                        <h2 id="workspace-about-title">About Visualizer Lab</h2>
                        <Button className="icon-button" aria-label="Close About" title="Close" onClick={() => aboutDialog.current.close()}><CloseIcon /></Button>
                    </div>
                    <div className="workspace-about-content">
                        <div className="workspace-about-section">
                            <p>
                                Visualizer Lab is an interactive learning tool designed to make programming concepts easier to visualize and understand. Its goal is to help learners connect the code they write with what it actually does, how it behaves, and why it works. Through hands-on experimentation and visual feedback, Visualizer Lab aims to strengthen comprehension and encourage understanding rather than simply memorizing syntax.
                            </p>
                            <p>
                                The project started as a way to explore how HTML, CSS, and JavaScript work together, allowing users to make changes and immediately see the results in a live preview. It has since expanded to include a Python visualizer that lets you step through code as it runs. I plan to add standalone JavaScript and more tools as the project grows.
                            </p>
                            <h3>Why I Built It</h3>
                            <p>
                                I'm both a visual and hands-on learner. I learn best by doing, experimenting, and seeing how things work for myself. Understanding the why behind something is especially important to me because it reinforces my comprehension and helps me apply what I've learned beyond a single example.
                            </p>
                            <p>
                                Throughout my years working in technical support and consulting, I've often approached problems by making small, deliberate changes and observing how they affect the bigger picture. That process has helped me understand complex systems, identify relationships, and work through problems one piece at a time. Visualizer Lab brings that same approach to learning programming.
                            </p>
                            <p>
                                I've also spent years developing training materials and improving learning experiences for new team members. Those experiences taught me how important it is to explain concepts in ways that make sense to different learners. I've had my own struggles learning new things, but I don't believe everyone who comes after me should have to face those same challenges. Visualizer Lab is my way of turning those experiences into something that might make the learning process a little easier for someone else.
                            </p>
                        </div>
                    </div>
                </dialog>

                <CoffeeSupport />

            </div>

        </header>
    )
}

export default TopBar
