import { expect, test } from "vitest"

import { parseProjectFile } from "../../src/features/projects/projectFile.js"
import { MAX_RECORD_LENGTH } from "../../src/features/projects/projectStorage.js"

const project = { name: "Example", sources: { html: "<h1>Example</h1>", css: "", javascript: "" } }
const file = { format: "visualizer-lab-project", version: 1, project }

test("only extracts portable project fields", () => {
    expect(parseProjectFile(JSON.stringify({
        ...file, project: { ...project, savedId: "ignored", sources: { ...project.sources, extra: "ignored" } },
    }))).toEqual(project)
})

test.each([
    ["{", "valid JSON"],
    [JSON.stringify({ ...file, format: "other" }), "Visualizer Lab project file"],
    [JSON.stringify({ ...file, version: 2 }), "unsupported"],
    [JSON.stringify({ ...file, project: { ...project, name: " " } }), "valid name"],
    [JSON.stringify({ ...file, project: { ...project, sources: { html: "" } } }), "JavaScript text"],
    [" ".repeat(MAX_RECORD_LENGTH + 1), "too large"],
])("rejects invalid project file %#", (text, message) => {
    expect(() => parseProjectFile(text)).toThrow(message)
})
