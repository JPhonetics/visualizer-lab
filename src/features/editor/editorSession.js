import { defaultKeymap, history, historyKeymap, isolateHistory } from "@codemirror/commands"
import { css } from "@codemirror/lang-css"
import { html } from "@codemirror/lang-html"
import { javascript } from "@codemirror/lang-javascript"
import { bracketMatching, foldedRanges, foldGutter, foldKeymap, foldState, HighlightStyle, indentOnInput, indentUnit, syntaxHighlighting } from "@codemirror/language"
import { search } from "@codemirror/search"
import { Compartment, EditorState, RangeSet } from "@codemirror/state"
import { drawSelection, EditorView, gutterLineClass, GutterMarker, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers } from "@codemirror/view"
import { tags } from "@lezer/highlight"

import createSearchPanel from "./createSearchPanel.js"
import { editorSearchKeymap } from "./editorPopupCommands.js"

const LANGUAGES = { html, css, javascript }
const LABELS = { html: "HTML", css: "CSS", javascript: "JavaScript" }
export const searchPanelLayout = new Compartment()
export const wordWrapLayout = new Compartment()

const foldedLineMarker = new class extends GutterMarker {
    elementClass = "editor-folded-gutter-line"
}()

const highlightFoldedGutter = gutterLineClass.compute(["doc", foldState], state => {
    const markers = []
    let lastLineStart = -1
    foldedRanges(state).between(0, state.doc.length, from => {
        const lineStart = state.doc.lineAt(from).from
        if (lineStart === lastLineStart) return
        markers.push(foldedLineMarker.range(lineStart))
        lastLineStart = lineStart
    })
    return RangeSet.of(markers, true)
})

const highlighting = HighlightStyle.define([
    { tag: tags.keyword, color: "var(--editor-keyword)" },
    { tag: [tags.string, tags.attributeValue], color: "var(--editor-string)" },
    { tag: [tags.number, tags.bool, tags.null], color: "var(--editor-number)" },
    { tag: [tags.tagName, tags.typeName], color: "var(--editor-tag)" },
    { tag: tags.attributeName, color: "var(--editor-attribute)" },
    { tag: tags.comment, color: "var(--color-text-muted)", fontStyle: "italic" },
])

// Immutable states keep each document's text, selection and undo history. The
// workspace owns the session so destroying a collapsed view never loses edits.
export default function createEditorSession(sources = { html: "", css: "", javascript: "" }) {
    const states = new Map(Object.entries(LANGUAGES).map(([language, support]) => [
        language,
        EditorState.create({
            doc: sources[language],
            extensions: [
                support(),
                history(),
                search({ createPanel: createSearchPanel }),
                searchPanelLayout.of([]),
                wordWrapLayout.of([]),
                lineNumbers(),
                foldGutter({ openText: "−", closedText: "+" }),
                highlightFoldedGutter,
                highlightActiveLine(),
                highlightActiveLineGutter(),
                drawSelection(),
                bracketMatching(),
                indentOnInput(),
                indentUnit.of("    "),
                EditorState.tabSize.of(4),
                syntaxHighlighting(highlighting),
                // Tab intentionally remains available for keyboard focus traversal.
                keymap.of([...defaultKeymap, ...historyKeymap, ...foldKeymap, ...editorSearchKeymap]),
                EditorView.contentAttributes.of({
                    "aria-label": `${LABELS[language]} code editor`,
                }),
            ],
        }),
    ]))

    let snapshot = { ...sources }
    const listeners = new Set()
    const views = new Map()

    return {
        getSnapshot: () => snapshot,
        subscribe(listener) {
            listeners.add(listener)
            return () => listeners.delete(listener)
        },
        getState(language) {
            return states.get(language)
        },
        registerView(language, view) {
            views.set(language, view)
            return () => views.delete(language)
        },
        appendCssRule(rule) {
            const state = states.get("css")
            const transaction = state.update({
                changes: { from: state.doc.length, insert: (state.doc.length ? "\n\n" : "") + rule + "\n" },
                annotations: isolateHistory.of("full"),
            })
            const view = views.get("css")
            if (view) view.dispatch(transaction)
            else this.setState("css", transaction.state)
        },
        setState(language, state) {
            const previous = states.get(language)
            states.set(language, state)
            // Selection/history transactions still belong to the editor, but
            // only changed text should notify Preview subscribers.
            if (previous.doc === state.doc) return
            const text = state.doc.toString()
            if (snapshot[language] === text) return
            snapshot = { ...snapshot, [language]: text }
            for (const listener of listeners) listener()
        },
    }
}
