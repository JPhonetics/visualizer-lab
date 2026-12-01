import { expect, test } from "@playwright/test"

test("workspace keyboard controls, drag persistence and collapse survive refresh", async ({ page }) => {
    const errors = []
    page.on("pageerror", (error) => errors.push(error.message))
    await page.addInitScript(() => {
        if (window !== window.top) return
        if (localStorage.getItem("visualizerLab.sidebarWidth") === null) {
            localStorage.setItem("visualizerLab.sidebarWidth", "120")
        }
    })
    await page.goto("/frontend")
    await expect(page).toHaveTitle("Frontend - Visualizer Lab")
    const sidebar = page.getByRole("separator", { name: "Workspace sidebar width" })
    await expect(sidebar).toHaveAttribute("aria-valuenow", "280")
    await sidebar.focus()
    await page.keyboard.press("Home")
    await expect(sidebar).toHaveAttribute("aria-valuenow", "280")
    const header = page.locator(".sidebar-header")
    const actions = header.locator(".workspace-header-actions > button")
    const controlGap = await header.locator(".workspace-header-actions").evaluate(group => getComputedStyle(group).columnGap)
    await expect(page.locator(".editor-header-actions")).toHaveCSS("column-gap", controlGap)
    await expect(page.locator(".preview-header-layout > .panel-controls").first()).toHaveCSS("column-gap", controlGap)
    await expect(page.locator(".editor-command-bar")).toHaveCSS("column-gap", controlGap)
    const draftPadding = await page.locator(".current-work-section").evaluate(section => getComputedStyle(section).paddingBlockStart)
    await expect(page.locator(".saved-work-section")).toHaveCSS("padding-block-start", draftPadding)
    await expect(actions).toHaveCount(4)
    const headerBounds = await header.boundingBox()
    const title = header.getByText("Workspace", { exact: true })
    const titleBounds = await title.boundingBox()
    const tabSize = await page.getByRole("tab", { name: "HTML", exact: true }).evaluate(tab => getComputedStyle(tab).fontSize)
    await expect(title).toHaveCSS("font-size", tabSize)
    await expect(page.locator(".preview-title")).toHaveCSS("font-size", tabSize)
    await expect(page.getByRole("tab", { name: "CSS", exact: true })).toHaveCSS("font-size", tabSize)
    await expect(page.getByRole("tab", { name: "JavaScript", exact: true })).toHaveCSS("font-size", tabSize)
    await expect(page.getByRole("tab", { name: "HTML", exact: true })).toHaveCSS("align-items", "center")
    await expect(page.getByRole("button", { name: "CSS", exact: true })).toHaveCSS("font-size", tabSize)
    await expect(page.getByRole("button", { name: "JS", exact: true })).toHaveCSS("font-size", tabSize)
    await expect(page.getByRole("button", { name: "Editor text size", exact: true })).toHaveCSS("width", "28px")
    await expect(page.getByRole("button", { name: "Reload", exact: true })).toHaveCSS("width", "28px")
    await expect(page.getByRole("button", { name: /^Theme:/ })).toHaveCSS("width", "28px")
    expect(await title.evaluate(element => element.scrollWidth)).toBeLessThanOrEqual(titleBounds.width + 1)
    const actionNames = ["Start a new project", "Import JSON", "Export JSON", "Templates"]
    for (const [index, name] of actionNames.entries()) {
        const button = actions.nth(index)
        await expect(button).toHaveAccessibleName(name)
        await expect(button).toHaveCSS("width", "28px")
        await expect(button).toBeInViewport()
        const bounds = await button.boundingBox()
        expect(bounds.x + bounds.width).toBeLessThan(headerBounds.x + headerBounds.width)
        expect(Math.abs(bounds.y + bounds.height / 2 - titleBounds.y - titleBounds.height / 2)).toBeLessThan(1)
    }

    // Count only width writes, excluding initial preference effects.
    await page.evaluate(() => {
        window.layoutWrites = 0
        const original = Storage.prototype.setItem
        Storage.prototype.setItem = function (key, value) {
            if (key === "visualizerLab.sidebarWidth") {
                window.layoutWrites++
            }
            return original.call(this, key, value)
        }
    })
    const bounds = await sidebar.boundingBox()
    await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + 80)
    await page.mouse.down()
    // Cross the iframe before returning to the desired final width.
    await page.mouse.move(1100, 400, { steps: 8 })
    await page.mouse.move(300, 200, { steps: 8 })
    expect(await page.evaluate(() => window.layoutWrites)).toBe(0)
    await page.mouse.up()
    await expect(sidebar).toHaveAttribute("aria-valuenow", "300")
    await expect.poll(() => page.evaluate(() => window.layoutWrites)).toBe(1)
    await page.reload()
    await expect(sidebar).toHaveAttribute("aria-valuenow", "300")

    await page.getByRole("button", { name: "Collapse Editor" }).click()
    await expect(page.getByRole("tablist")).toHaveCount(0)
    await expect(page.getByRole("separator", { name: "Editor width" })).toHaveAttribute("tabindex", "-1")
    await page.reload()
    await expect(page.getByRole("tablist")).toHaveCount(0)
    await page.getByRole("button", { name: "Collapse Preview" }).click()
    await expect(page.getByRole("tablist")).toBeVisible()
    const about = page.getByRole("button", { name: "About", exact: true })
    await about.click()
    await expect(page.getByRole("dialog", { name: "About Visualizer Lab" })).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(about).toBeFocused()
    expect(errors).toEqual([])
})

test("Preview enters and exits fullscreen without changing the workspace layout", async ({ page }) => {
    await page.goto("/frontend")
    const preview = page.locator(".preview-panel")
    const original = await preview.boundingBox()
    await preview.getByRole("button", { name: "Fullscreen", exact: true }).click()
    await expect(preview.locator("iframe")).toBeVisible()
    await expect(page.locator(".preview-panel:fullscreen")).toBeVisible()
    await preview.getByRole("button", { name: "Exit fullscreen", exact: true }).click()
    await expect(page.locator(".preview-panel:fullscreen")).toHaveCount(0)
    await expect(preview.getByRole("button", { name: "Fullscreen", exact: true })).toBeVisible()
    expect(await preview.boundingBox()).toEqual(original)
})

test("Preview transfers settings to standalone and workspace controls reset", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" })
    await page.goto("/frontend")
    const theme = page.getByRole("button", { name: /^Theme:/ })
    await theme.click()
    await theme.click()
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark")
    await page.getByRole("button", { name: /Desktop\. Change device/ }).click()
    await expect(page.getByRole("status", { name: "Preview device" })).toContainText("Tablet selected")
    await expect(page.locator(".preview-viewport")).toHaveCSS("max-width", "768px")
    await page.getByRole("button", { name: "CSS", exact: true }).click()
    const popupPromise = page.waitForEvent("popup")
    await page.getByRole("button", { name: "Open in new tab" }).click()
    const popup = await popupPromise
    await popup.waitForLoadState()
    await expect(popup).toHaveTitle("Visualized - Visualizer Lab")
    await expect(popup.locator("html")).toHaveAttribute("data-theme", "dark")
    await popup.emulateMedia({ colorScheme: "light" })
    const dock = popup.locator(".visualized-toolbar-shell")
    const darkBar = await dock.evaluate(bar => getComputedStyle(bar).backgroundColor)
    await theme.click()
    await expect(popup.locator("html")).toHaveAttribute("data-theme", "light")
    await expect(dock).not.toHaveCSS("background-color", darkBar)
    await expect(popup.getByRole("status", { name: "Preview device" })).toContainText("Tablet selected")
    await expect(popup.getByRole("button", { name: "CSS", exact: true })).toHaveAttribute("aria-pressed", "false")
    await dock.getByRole("button", { name: "Fullscreen", exact: true }).click()
    await expect(popup.locator(".visualized-page:fullscreen")).toBeVisible()
    await dock.getByRole("button", { name: "Exit fullscreen", exact: true }).click()
    await expect(popup.locator(".visualized-page:fullscreen")).toHaveCount(0)
    await popup.reload()
    await expect(popup.getByRole("status", { name: "Preview device" })).toContainText("Tablet selected")
    await page.reload()
    await expect(page.getByRole("status", { name: "Preview device" })).toContainText("Desktop selected")
    await expect(page.getByRole("button", { name: "CSS", exact: true })).toHaveAttribute("aria-pressed", "true")
})

test("direct routes and stale saved visualizer resolve intentionally", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("visualizerLab.lastVisualizer", "python"))
    for (const route of ["/", "/unknown"]) {
        await page.goto(route)
        await expect(page).toHaveURL(/\/frontend$/)
        await expect(page.getByRole("tab", { name: "HTML" })).toBeVisible()
    }
    await page.goto("/frontend/visualized?device=phone&zoom=125")
    await expect(page).toHaveTitle("Visualized - Visualizer Lab")
    await expect(page.getByRole("status", { name: "Preview device" })).toContainText("Phone selected")
    await page.reload()
    await expect(page.getByRole("status", { name: "Preview device" })).toContainText("Phone selected")
})
