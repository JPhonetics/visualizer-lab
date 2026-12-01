// Render browser-local date/time without announcing every autosave as a live region.
export default function ProjectEditTime({ value, autoSaved = false, showStatus = true }) {
    if (!value) return <span className="project-edit-time">Not saved yet</span>
    const date = new Date(value)
    const pad = number => String(number).padStart(2, "0")
    const day = `${String(date.getFullYear()).padStart(4, "0")}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
    const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`
    const timestamp = `${day} ${time}`
    if (!showStatus) return <time className="project-edit-time" dateTime={value}>{timestamp}</time>
    return (
        <div className="project-edit-time project-save-summary">
            <span className="project-save-badge">{autoSaved ? "Auto-saved" : "Saved"}</span>
            <time dateTime={value}>{timestamp}</time>
        </div>
    )
}
