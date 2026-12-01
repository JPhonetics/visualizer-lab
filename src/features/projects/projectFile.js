import { MAX_RECORD_LENGTH, validName, validProjectNote, validSources } from "./projectStorage.js"

export const MAX_PROJECT_FILE_BYTES = MAX_RECORD_LENGTH * 3
const FILE_FORMAT = "visualizer-lab-project"

function projectContents({ name, note, sources: { html, css, javascript } }) {
    return { name, ...(note?.trim() ? { note } : {}), sources: { html, css, javascript } }
}

export function parseProjectFile(text) {
    if (text.length > MAX_RECORD_LENGTH) throw new Error("The project file is too large.")
    let file
    try {
        file = JSON.parse(text)
    } catch {
        throw new Error("The project file is not valid JSON.")
    }
    if (file?.format !== FILE_FORMAT) throw new Error("Choose a Visualizer Lab project file.")
    if (file.version !== 1) throw new Error("This project file version is unsupported.")
    if (!validName(file.project?.name) || !validSources(file.project?.sources)) {
        throw new Error("The project needs a valid name and HTML, CSS, and JavaScript text.")
    }
    if (!validProjectNote(file.project.note)) throw new Error("The project note is invalid or too long.")
    return projectContents(file.project)
}

export function downloadProjectFile(project) {
    const text = JSON.stringify({ format: FILE_FORMAT, version: 1, project: projectContents(project) })
    if (text.length > MAX_RECORD_LENGTH) throw new Error("This project is too large to export.")
    const url = URL.createObjectURL(new Blob([text], { type: "application/json" }))
    try {
        const link = document.createElement("a")
        const filename = project.name.replace(/[^\p{L}\p{N}_-]+/gu, "-").replace(/^-+|-+$/g, "")
        link.href = url
        link.download = `${filename || "project"}.visualizerlab.json`
        document.body.append(link)
        try {
            link.click()
        } finally {
            link.remove()
        }
    } finally {
        setTimeout(() => URL.revokeObjectURL(url), 1000)
    }
}
