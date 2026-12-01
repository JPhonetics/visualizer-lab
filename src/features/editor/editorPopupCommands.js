import { closeSearchPanel, gotoLine, openSearchPanel, searchKeymap } from "@codemirror/search"
import { getDialog } from "@codemirror/view"

export function closeGoToLine(view) {
    getDialog(view, "cm-goto-line")?.dom.querySelector(".cm-dialog-close")?.click()
}

export function openFindAndReplace(view) {
    closeGoToLine(view)
    return openSearchPanel(view)
}

export function openGoToLine(view) {
    closeSearchPanel(view)
    return gotoLine(view)
}

export const editorSearchKeymap = searchKeymap.map(binding => {
    if (binding.run === openSearchPanel) return { ...binding, run: openFindAndReplace }
    if (binding.run === gotoLine) return { ...binding, run: openGoToLine }
    return binding
})
