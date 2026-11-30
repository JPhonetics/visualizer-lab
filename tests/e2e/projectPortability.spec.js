import { Buffer } from "node:buffer"
import { readFile } from "node:fs/promises"

import { expect, test } from "@playwright/test"

const htmlEditor = page => page.getByRole("textbox", { name: "HTML code editor" })
const projectInput = page => page.locator('input[type="file"][aria-label="Project file"]')
const upload = (page, text) => projectInput(page).setInputFiles({
    name: "project.visualizerlab.json",
    mimeType: "application/json",
    buffer: Buffer.from(text),
})

async function exportFile(page, name) {
    const pending = page.waitForEvent("download")
    await page.getByRole("button", { name, exact: true }).click()
    const download = await pending
    expect(download.suggestedFilename()).toMatch(/\.visualizerlab\.json$/)
    return readFile(await download.path(), "utf8")
}

test("exports the live draft and saved snapshot and imports into an isolated workspace", async ({ page, browser }) => {
    await page.goto("/frontend")
    await htmlEditor(page).fill("<h1>Saved original</h1>")
    await page.getByRole("tab", { name: "CSS", exact: true }).click()
    await page.getByRole("textbox", { name: "CSS code editor" }).fill("h1 { color: green; }")
    await page.getByRole("tab", { name: "JavaScript", exact: true }).click()
    await page.getByRole("textbox", { name: "JavaScript code editor" }).fill('document.body.dataset.imported = "yes"')
    await page.getByRole("button", { name: "Save", exact: true }).click()
    await page.getByRole("tab", { name: "HTML", exact: true }).click()
    await htmlEditor(page).fill("<h1>Draft café 🌿</h1>")

    const draft = await exportFile(page, "Export JSON")
    await page.getByRole("button", { name: "More actions for Untitled", exact: true }).click()
    const saved = await exportFile(page, "Export JSON for Untitled")
    expect(JSON.parse(saved).project.sources.html).toBe("<h1>Saved original</h1>")
    expect(JSON.parse(draft)).toEqual({
        format: "visualizer-lab-project",
        version: 1,
        project: {
            name: "Untitled",
            sources: {
                html: "<h1>Draft café 🌿</h1>",
                css: "h1 { color: green; }",
                javascript: 'document.body.dataset.imported = "yes"',
            },
        },
    })

    const isolated = await browser.newContext()
    try {
        const target = await isolated.newPage()
        await target.goto(page.url())
        await htmlEditor(target).fill("Keep this draft")
        await target.getByRole("button", { name: "Save", exact: true }).click()

        await upload(target, "{broken")
        await expect(target.getByRole("alert", { name: "Project file status" })).toContainText("not valid JSON")
        await expect(htmlEditor(target)).toHaveText("Keep this draft")

        target.once("dialog", dialog => dialog.dismiss())
        await upload(target, draft)
        await expect(target.getByRole("button", { name: "Import JSON" })).toBeEnabled()
        await expect(htmlEditor(target)).toHaveText("Keep this draft")

        target.once("dialog", dialog => dialog.accept())
        const chooser = target.waitForEvent("filechooser")
        await target.getByRole("button", { name: "Import JSON" }).click()
        await (await chooser).setFiles({ name: "draft.json", mimeType: "application/json", buffer: Buffer.from(draft) })
        await expect(htmlEditor(target)).toHaveText("<h1>Draft café 🌿</h1>")
        await target.reload()
        await expect(htmlEditor(target)).toHaveText("<h1>Draft café 🌿</h1>")
        const preview = target.frameLocator(".preview-frame")
        await expect(preview.getByRole("heading")).toHaveCSS("color", "rgb(0, 128, 0)")
        await expect(preview.locator("body")).toHaveAttribute("data-imported", "yes")
        expect(await target.evaluate(() => {
            const { draft, saved } = JSON.parse(localStorage.getItem("visualizerLab.projects.v1"))
            return { linked: draft.savedId, saved: saved.map(project => project.sources.html) }
        })).toEqual({ linked: null, saved: ["Keep this draft"] })
    } finally {
        await isolated.close()
    }
})
