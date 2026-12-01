import { EditorState } from "@codemirror/state"
import { expect, it } from "vitest"

import { adjustmentChange } from "../../src/features/preview/boxModelCss.js"

const source = "td {\n    padding: 12px;\n    text-align: left;\n    border-bottom: 1px solid #b8d0c5;\n}\n"
const apply = (css, selector, draft) => EditorState.create({ doc: css })
    .update({ changes: adjustmentChange(css, selector, draft) }).state.doc.toString()

it("updates an existing matching rule with one padding declaration when all sides are equal", () => {
    expect(apply(source, "td", {
        "padding-top": "17px", "padding-right": "17px", "padding-bottom": "17px", "padding-left": "17px",
    })).toBe(source.replace("12px", "17px"))
})

it("preserves untouched sides and keeps individual changes in the original rule", () => {
    const edited = apply(source, "td", { "padding-top": "17px" })
    expect(edited).toBe(source.replace("}", "    padding-top: 17px;\n}"))
    expect(apply(edited, "td", { "padding-top": "18px" })).toBe(edited.replace("17px", "18px"))
})

it("writes unequal values as separate sides and consolidates them when they become equal", () => {
    const separate = apply(source, "td", {
        "padding-top": "17px", "padding-right": "12px", "padding-bottom": "12px", "padding-left": "12px",
    })
    expect(separate).toContain("    padding-top: 17px;\n    padding-right: 12px;\n    padding-bottom: 12px;\n    padding-left: 12px;")
    expect(apply(separate, "td", { "padding-top": "12px" })).toBe(source)
})

it("preserves author-set importance and leaves rules inside media queries alone", () => {
    const conditional = "@media (min-width: 600px) { td { padding: 8px; } }"
    expect(apply("td { padding: 12px !important; }\n" + conditional, "td", { "padding-left": "5px" }))
        .toContain("padding-left: 5px !important;")
    expect(apply(conditional, "td", { "padding-left": "5px" }))
        .toBe(conditional + "\n\ntd {\n    padding-left: 5px;\n}\n")
})
