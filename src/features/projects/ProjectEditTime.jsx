// Render browser-local date/time without announcing every autosave as a live region.
export default function ProjectEditTime({ value, autoSaved = false }) {
    if (!value) return <span className="project-edit-time">Not saved yet</span>
    const date = new Date(value)
    return <time className="project-edit-time" dateTime={value} title={date.toLocaleString()}>{autoSaved ? "Auto-Saved" : "Saved"}: {date.toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" })}</time>
}
