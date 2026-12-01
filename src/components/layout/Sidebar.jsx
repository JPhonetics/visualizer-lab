import { useState } from "react"

import ProjectControls from "../../features/projects/ProjectControls.jsx"
import TemplatePicker from "../../features/templates/TemplatePicker.jsx"
import useLocalStorageState from "../../hooks/useLocalStorageState.js"
import Button from "../ui/Button.jsx"

// Sidebar composes local work and the template picker. AppShell still owns
// sidebar-width geometry, rAF visual updates and persistence after dragging.
function Sidebar({
    projects,
    isExpanded,
    onResizeStart,
    onResizeKeyDown,
    width,
    minimumWidth,
    maximumWidth,
    onToggle,
}) {
    const [search, setSearch] = useState("")
    const [savedWorkExpanded, setSavedWorkExpanded] = useLocalStorageState("visualizerLab.savedWorkExpanded", true)

    function handleSidebarResizeStart(event) {
        // Capture keeps dragging attached when the pointer crosses Preview's
        // iframe; AppShell handles the actual resize and final state update.
        event.currentTarget.setPointerCapture(event.pointerId)
        onResizeStart(event)
    }

    function renderHeader(projectActions) {
        return (
            <div className="sidebar-header">
                {isExpanded && <strong>Workspace</strong>}
                {isExpanded && <div className="workspace-header-actions">
                    {projectActions}
                    <TemplatePicker projects={projects} />
                </div>}
                <Button
                    className="panel-collapse-button"
                    title={isExpanded ? "Collapse Workspace" : "Expand Workspace"}
                    aria-label={isExpanded ? "Collapse Workspace" : "Expand Workspace"}
                    aria-expanded={isExpanded}
                    onClick={onToggle}
                >
                    {isExpanded ? "‹" : "›"}
                </Button>
            </div>
        )
    }

    return (
        <aside className={`sidebar ${isExpanded ? "sidebar-expanded" : "sidebar-collapsed"}`}>
            {!isExpanded && renderHeader()}
            {!isExpanded && (
                <div className="collapsed-sidebar-label" aria-hidden="true">
                    {"Workspace".split("").map((character, index) => (
                        <span key={`${character}-${index}`} className="collapsed-sidebar-letter">{character}</span>
                    ))}
                </div>
            )}
            {isExpanded && (
                <div className="sidebar-main">
                    <ProjectControls
                        projects={projects}
                        renderHeader={renderHeader}
                        search={search}
                        onSearchChange={setSearch}
                        savedWorkExpanded={savedWorkExpanded}
                        onToggleSavedWork={() => setSavedWorkExpanded(value => !value)}
                    />
                </div>
            )}
            {isExpanded && (
                <div
                    className="sidebar-resize-handle"
                    title="Resize sidebar"
                    role="separator"
                    aria-label="Workspace sidebar width"
                    aria-orientation="vertical"
                    aria-valuemin={minimumWidth}
                    aria-valuemax={maximumWidth}
                    aria-valuenow={width}
                    aria-valuetext={`${width} pixels`}
                    tabIndex={0}
                    onKeyDown={onResizeKeyDown}
                    onPointerDown={handleSidebarResizeStart}
                />
            )}
        </aside>
    )
}

export default Sidebar
