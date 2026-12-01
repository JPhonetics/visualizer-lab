import { expect, test } from "@playwright/test"

async function openTemplates(page) {
    if (!await page.getByRole("dialog", { name: "Choose a template" }).isVisible()) {
        await page.getByRole("button", { name: "Templates", exact: true }).click()
    }
}

async function loadTemplate(page, name) {
    await openTemplates(page)
    await page.getByRole("button", { name: `Load ${name}`, exact: true }).click()
    const warning = page.getByRole("alertdialog", { name: "Replace Current Work?" })
    await expect(warning).toBeVisible()
    await warning.getByRole("button", { name: "Load template" }).click()
}

test("template titles and wrapped descriptions fit inside separate tiles", async ({ page }) => {
    await page.goto("/frontend")
    for (const width of [1280, 700]) {
        await page.setViewportSize({ width, height: 800 })
        await openTemplates(page)
        const header = await page.locator(".template-picker-heading").boundingBox()
        const heading = await page.getByRole("heading", { name: "Choose a template" }).boundingBox()
        expect(Math.abs(heading.x + heading.width / 2 - header.x - header.width / 2)).toBeLessThan(1)
        const tiles = page.locator(".template-load-button")
        await expect(tiles).toHaveCount(16)
        const bounds = await tiles.evaluateAll(buttons => buttons.map(button => {
            const tile = button.getBoundingClientRect()
            const title = button.querySelector("strong").getBoundingClientRect()
            const description = button.querySelector("span").getBoundingClientRect()
            return { left: tile.left, right: tile.right, top: tile.top, bottom: tile.bottom, titleBottom: title.bottom, descriptionTop: description.top, descriptionBottom: description.bottom }
        }))
        for (const [index, tile] of bounds.entries()) {
            expect(tile.right - tile.left).toBeCloseTo(bounds[0].right - bounds[0].left, 1)
            expect(tile.bottom - tile.top).toBeCloseTo(bounds[0].bottom - bounds[0].top, 1)
            expect(tile.descriptionTop).toBeGreaterThan(tile.titleBottom)
            expect(tile.descriptionBottom).toBeLessThan(tile.bottom)
            for (const previous of bounds.slice(0, index)) {
                expect(tile.left >= previous.right || tile.right <= previous.left || tile.top >= previous.bottom || tile.bottom <= previous.top).toBe(true)
            }
        }
    }
})

test("template replacement confirms, preserves saved work and restores source on refresh", async ({ page }) => {
    await page.goto("/frontend")
    const html = page.getByRole("textbox", { name: "HTML code editor" })
    await html.fill("<h1>Keep my saved work</h1>")
    await page.getByRole("button", { name: "Save", exact: true }).click()
    await openTemplates(page)
    await page.getByRole("button", { name: "Load HTML basics", exact: true }).click()
    await expect(page.getByRole("alertdialog", { name: "Replace Current Work?" })).toContainText("Saved Projects will not be changed")
    await page.getByRole("button", { name: "Keep Current Work" }).click()
    await expect(html).toHaveText("<h1>Keep my saved work</h1>")
    await loadTemplate(page, "HTML basics")
    await expect(html).toContainText("Hello, web!")
    await html.focus()
    await page.keyboard.press("ControlOrMeta+z")
    await expect(html).toContainText("Hello, web!")
    await expect(page.getByRole("button", { name: "Open Untitled", exact: true })).toBeVisible()
    const current = page.getByRole("region", { name: "Current Work", exact: true })
    await expect(current.locator(".project-order-number")).toHaveCount(0)
    await expect(current.getByRole("button", { name: "Rename current work" })).toHaveText("HTML basics")
    await page.reload()
    await expect(html).toContainText("Hello, web!")
    page.once("dialog", dialog => dialog.accept())
    await page.getByRole("button", { name: "Open Untitled", exact: true }).click()
    await expect(html).toHaveText("<h1>Keep my saved work</h1>")
    await openTemplates(page)
    await page.getByRole("button", { name: "Close templates" }).click()
    await expect(page.getByRole("dialog", { name: "Choose a template" })).not.toBeVisible()
})

test("counter starter runs in Preview and cards respond to device width", async ({ page }) => {
    await page.goto("/frontend")
    await loadTemplate(page, "Interactive counter")
    const frame = page.frameLocator(".preview-frame")
    await frame.getByRole("button", { name: "Add one" }).click()
    await expect(frame.locator("#count")).toHaveText("1")
    await page.getByRole("button", { name: "JS", exact: true }).click()
    await expect(frame.locator("#count")).toHaveText("0")
    await frame.getByRole("button", { name: "Add one" }).click()
    await expect(frame.locator("#count")).toHaveText("0")
    await page.getByRole("button", { name: "JS", exact: true }).click()
    await frame.getByRole("button", { name: "Add one" }).click()
    await expect(frame.locator("#count")).toHaveText("1")
    await page.getByRole("button", { name: "Reload" }).click()
    await expect(frame.locator("#count")).toHaveText("0")
    await loadTemplate(page, "Responsive cards")
    await expect(frame.getByRole("article")).toHaveCount(3)
    await page.getByRole("button", { name: /Desktop\. Change device/ }).click()
    await page.getByRole("button", { name: /Tablet\. Change device/ }).click()
    const positions = await frame.getByRole("article").evaluateAll(cards => cards.map(card => ({ x: card.getBoundingClientRect().x, y: card.getBoundingClientRect().y })))
    expect(positions[0].x).toBe(positions[1].x)
    expect(positions[1].y).toBeGreaterThan(positions[0].y)
})


test("loading a template dismisses stale Save As and rename fields", async ({ page }) => {
    await page.goto("/frontend")
    await page.getByRole("button", { name: "Save As", exact: true }).click()
    await page.getByRole("textbox", { name: "New copy name" }).fill("Old proposed name")
    await loadTemplate(page, "HTML basics")
    await expect(page.getByRole("textbox", { name: "New copy name" })).toHaveCount(0)
    await page.getByRole("button", { name: "Save As", exact: true }).click()
    await expect(page.getByRole("textbox", { name: "New copy name" })).toHaveValue("HTML basics")
    await page.getByRole("button", { name: "Cancel", exact: true }).click()
    await page.getByRole("button", { name: "Rename current work" }).dblclick()
    await page.getByRole("textbox", { name: "Rename current work" }).fill("Old pending rename")
    await loadTemplate(page, "Responsive cards")
    await expect(page.getByRole("textbox", { name: "Rename current work" })).toHaveCount(0)
    await expect(page.getByRole("button", { name: "Rename current work" })).toHaveText("Responsive cards")
})

test("additional starters render and support keyboard disclosures and form submission", async ({ page }) => {
    await page.goto("/frontend")
    const frame = page.frameLocator(".preview-frame")
    async function load(name) {
        await loadTemplate(page, name)
    }
    await load("Profile card")
    await expect(frame.getByRole("heading", { name: "Jordan Doe" })).toBeVisible()
    await expect(frame.getByRole("link", { name: "Say hello" })).toHaveAttribute("href", "mailto:jordan@example.com")
    await load("Expandable FAQ")
    const question = frame.locator("summary").filter({ hasText: "Can I use the keyboard?" })
    await question.focus()
    await page.keyboard.press("Enter")
    await expect(frame.getByText("Tab to a question, then press Enter or Space to expand or collapse it.")).toBeVisible()
    await page.keyboard.press("Space")
    await expect(frame.getByText("Tab to a question, then press Enter or Space to expand or collapse it.")).toBeHidden()
    await load("Greeting form")
    await frame.getByRole("textbox", { name: "Your name" }).fill("<b>James</b>")
    await frame.getByRole("button", { name: "Say hello" }).click()
    await expect(frame.getByRole("status")).toHaveText("Hello, <b>James</b>!")
    await expect(frame.getByRole("status").locator("b")).toHaveCount(0)
    await frame.getByRole("textbox", { name: "Your name" }).fill("Keyboard")
    await frame.getByRole("textbox", { name: "Your name" }).press("Enter")
    await expect(frame.getByRole("status")).toHaveText("Hello, Keyboard!")
    await page.getByRole("button", { name: "Reload" }).click()
    await expect(frame.getByRole("status")).toBeEmpty()
})

test("expanded catalog loads layouts, color control and checklist", async ({ page }) => {
    await page.goto("/frontend")
    const frame = page.frameLocator(".preview-frame")
    for (const [name, heading] of [
        ["Pricing plans", "Choose your plan"],
        ["Data table", "Project overview"],
        ["Article layout", "Small steps, better designs"],
        ["Dashboard stats", "Learning dashboard"],
        ["Color playground", "Color playground"],
        ["Task checklist", "Today’s experiments"],
    ]) {
        await loadTemplate(page, name)
        await expect(frame.getByRole("heading", { name: heading, exact: true })).toBeVisible()
        if (name === "Color playground") {
            await frame.getByLabel("Choose an accent color").fill("#123456")
            await expect(frame.locator("#color-value")).toHaveText("#123456")
            await expect(frame.locator("#swatch")).toHaveCSS("background-color", "rgb(18, 52, 86)")
        }
    }
    await frame.getByRole("checkbox", { name: "Change a heading" }).check()
    await expect(frame.getByRole("status")).toHaveText("1 of 3 complete")
    await frame.getByRole("button", { name: "Reset checklist" }).click()
    await expect(frame.getByRole("status")).toHaveText("0 of 3 complete")
})

test("calculator, converter, text counter and theme switcher work inside Preview", async ({ page }) => {
    await page.goto("/frontend")
    const frame = page.frameLocator(".preview-frame")
    async function load(name) {
        await loadTemplate(page, name)
        await expect(frame.getByRole("heading", { name, exact: true })).toBeVisible()
    }
    await load("Arithmetic calculator")
    await frame.getByLabel("First number").fill("8")
    await frame.getByLabel("Second number").fill("2")
    for (const [operation, answer] of [["add", "10"], ["subtract", "6"], ["multiply", "16"], ["divide", "4"]]) {
        await frame.getByLabel("Operation").selectOption(operation)
        await frame.getByRole("button", { name: "Calculate", exact: true }).click()
        await expect(frame.getByRole("status")).toHaveText(`Result: ${answer}`)
    }
    await frame.getByLabel("Second number").fill("0")
    await frame.getByLabel("Second number").press("Enter")
    await expect(frame.getByRole("status")).toHaveText("Cannot divide by zero.")
    await load("Temperature converter")
    await frame.getByLabel("Temperature", { exact: true }).fill("100")
    await expect(frame.getByRole("status")).toHaveText("212 °F")
    await frame.getByLabel("Convert from").selectOption("fahrenheit")
    await frame.getByLabel("Temperature", { exact: true }).fill("32")
    await expect(frame.getByRole("status")).toHaveText("0 °C")
    await frame.getByLabel("Temperature", { exact: true }).fill("")
    await expect(frame.getByRole("status")).toHaveText("Enter a valid temperature.")
    await load("Text counter")
    await frame.getByLabel("Write something").fill("Hi 🌱")
    await expect(frame.getByRole("status")).toHaveText("4 characters · 2 words")
    await frame.getByRole("button", { name: "Clear text" }).click()
    await expect(frame.getByRole("status")).toHaveText("0 characters · 0 words")
    await expect(frame.getByLabel("Write something")).toBeFocused()
    await load("Theme switcher")
    await frame.getByRole("button", { name: "Dark theme" }).click()
    await expect(frame.getByRole("button", { name: "Dark theme" })).toHaveAttribute("aria-pressed", "true")
    await page.getByRole("button", { name: "Reload" }).click()
    await expect(frame.getByRole("button", { name: "Dark theme" })).toHaveAttribute("aria-pressed", "false")
})

test("template dialog has independent search, keyboard dismissal and responsive bounds", async ({ page }) => {
    await page.goto("/frontend")
    await page.getByRole("button", { name: "Save", exact: true }).click()
    const savedSearch = page.getByRole("searchbox", { name: "Search saved projects", exact: true })
    await savedSearch.fill("missing")
    await expect(page.getByText("No matching saved projects.")).toBeVisible()
    const trigger = page.getByRole("button", { name: "Templates", exact: true })
    await trigger.focus()
    await trigger.press("Enter")
    const dialog = page.getByRole("dialog", { name: "Choose a template" })
    const search = dialog.getByRole("searchbox", { name: "Search templates" })
    await expect(search).toBeFocused()
    await expect(dialog.locator(".template-load-button")).toHaveCount(16)
    await search.fill("division")
    await expect(dialog.locator(".template-load-button")).toHaveCount(1)
    await expect(dialog.getByRole("button", { name: "Load Arithmetic calculator" })).toBeVisible()
    await search.fill("missing")
    await expect(dialog.getByText("No matching templates.")).toBeVisible()
    await search.press("Escape")
    // A search field may consume Escape to clear its text first.
    if (await dialog.isVisible()) await page.keyboard.press("Escape")
    await expect(dialog).not.toBeVisible()
    await expect(trigger).toBeFocused()
    await expect(savedSearch).toHaveValue("missing")
    await page.setViewportSize({ width: 390, height: 650 })
    await openTemplates(page)
    await expect(search).toHaveValue("")
    const bounds = await dialog.boundingBox()
    expect(bounds.x).toBeGreaterThanOrEqual(0)
    expect(bounds.y).toBeGreaterThanOrEqual(0)
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(390)
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(650)
    const last = dialog.getByRole("button", { name: "Load Theme switcher" })
    await last.focus()
    await expect(last).toBeInViewport()
    await page.keyboard.press("Tab")
    // Native dialogs may visit browser chrome before cycling back into content.
    if (!await dialog.getByRole("button", { name: "Close templates" }).evaluate(element => element === document.activeElement)) {
        await page.keyboard.press("Tab")
    }
    await expect(dialog.getByRole("button", { name: "Close templates" })).toBeFocused()
    await page.getByRole("button", { name: "Close templates" }).click()
    await savedSearch.fill("")
    const savedHeading = page.getByRole("button", { name: "Saved Projects", exact: true })
    await savedHeading.click()
    await expect(savedHeading).toHaveAttribute("aria-expanded", "false")
    await page.reload()
    await expect(savedHeading).toHaveAttribute("aria-expanded", "false")
})


test("failed template load keeps the picker open with an accessible error", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("visualizerLab.projects.v1", "{broken"))
    await page.goto("/frontend")
    const html = page.getByRole("textbox", { name: "HTML code editor" })
    await html.fill("<h1>Keep this unsaved source</h1>")
    await loadTemplate(page, "HTML basics")
    await expect(page.getByRole("dialog", { name: "Choose a template" })).toBeVisible()
    await expect(page.getByRole("alert", { name: "Template loading" })).toContainText("Current Work is unchanged")
    await page.getByRole("button", { name: "Close templates" }).click()
    await expect(html).toHaveText("<h1>Keep this unsaved source</h1>")
})
