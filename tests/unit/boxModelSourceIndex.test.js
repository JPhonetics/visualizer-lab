import { expect, it } from "vitest"

import { createBoxModelSourceIndex, sourceAt } from "../../src/features/preview/boxModelSourceIndex.js"

it("maps HTML ranges through the browser's implied table structure", () => {
    const html = '<table data-box-model-source="author"><tr><td>Cell</td></tr></table>'
    const index = createBoxModelSourceIndex({ html, css: "" }, true)
    const cell = html.indexOf("<td>")

    expect(index.frame.paths.find(entry => entry.from === cell)).toEqual({
        from: cell, path: [0, 0, 0, 0], tag: "td", id: "",
    })
    expect(index.html.get(cell)).toEqual({ from: cell, to: html.indexOf("</td>") + "</td>".length })
    expect(sourceAt(index.html, { from: html.indexOf("Cell"), to: html.indexOf("Cell") + 4 })).toBe(cell)
    expect(sourceAt(index.html, { from: cell, to: html.indexOf("</td>") + "</td>".length })).toBe(cell)
})

it("indexes grouped and nested CSS selectors without treating keyframes as element rules", () => {
    const css = "@media (width > 400px) { .card, #featured { & > p, span { color: red; } } } @keyframes fade { from { opacity: 0; } }"
    const index = createBoxModelSourceIndex({ html: "", css }, true)
    const nested = css.indexOf("& > p")
    const declaration = css.indexOf("color")

    expect(index.frame.selectors).toEqual([
        [css.indexOf(".card"), ".card, #featured"],
        [nested, ":is(.card, #featured) > p, :is(.card, #featured) span"],
    ])
    expect(sourceAt(index.css, { from: declaration, to: declaration })).toBe(nested)
    expect(createBoxModelSourceIndex({ html: "", css }, false).frame.selectors).toEqual([])
})
