import { expect, it } from "vitest"

import { PROJECTS_KEY } from "../../src/features/projects/projectStorage.js"
import createProjectWorkspace from "../../src/features/projects/projectWorkspace.js"
import { findTemplate, templateCatalog } from "../../src/features/templates/templateCatalog.js"

it("defines unique immutable starters with all three documents", () => {
    expect(new Set(templateCatalog.map(template => template.id)).size).toBe(templateCatalog.length)
    for (const template of templateCatalog) {
        expect(template.name.trim()).not.toBe("")
        expect(template.description.trim()).not.toBe("")
        expect(Object.keys(template.sources).sort()).toEqual(["css", "html", "javascript"])
        for (const value of Object.values(template.sources)) expect(typeof value).toBe("string")
        expect(Object.isFrozen(template.sources)).toBe(true)
        expect(findTemplate(template.id)).toBe(template)
    }
})

it("loads a fresh unlinked draft, keeps saved copies intact and persists after refresh", () => {
    const workspace = createProjectWorkspace()
    workspace.saveCopy("Keep this saved copy")
    const saved = workspace.getSnapshot().saved
    const oldSession = workspace.getSession()
    expect(workspace.loadTemplate("interactive-counter")).toBe(true)
    expect(workspace.getSession()).not.toBe(oldSession)
    expect(workspace.getSnapshot().draft).toMatchObject({ name: "Interactive counter", savedId: null })
    expect(workspace.getSession().getSnapshot()).toEqual(findTemplate("interactive-counter").sources)
    expect(workspace.getSnapshot().saved).toBe(saved)
    expect(createProjectWorkspace().getSession().getSnapshot()).toEqual(findTemplate("interactive-counter").sources)
    expect(workspace.loadTemplate("missing")).toBe(false)
})

it("preserves the current session and storage on failed template replacement", () => {
    const storage = { getItem: key => localStorage.getItem(key), setItem() { throw new Error("quota") } }
    const workspace = createProjectWorkspace({ getStorage: () => storage })
    const session = workspace.getSession()
    expect(workspace.loadTemplate("html-basics")).toBe(false)
    expect(workspace.getSession()).toBe(session)
    expect(workspace.getSnapshot().draft.name).toBe("Untitled")
    expect(workspace.getSnapshot().error).toBe(true)
    expect(localStorage.getItem(PROJECTS_KEY)).toBeNull()
})
