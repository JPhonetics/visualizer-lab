import { defaultKeymap, history, historyKeymap } from "@codemirror/commands"
import { css } from "@codemirror/lang-css"
import { html } from "@codemirror/lang-html"
import { javascript } from "@codemirror/lang-javascript"
import { python } from "@codemirror/lang-python"
import { bracketMatching, foldedRanges, foldGutter, foldKeymap, foldState, HighlightStyle, indentOnInput, indentUnit, syntaxHighlighting } from "@codemirror/language"
import { search } from "@codemirror/search"
import { Compartment, EditorState, RangeSet, StateEffect, StateField } from "@codemirror/state"
import { Decoration, drawSelection, EditorView, gutterLineClass, GutterMarker, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers } from "@codemirror/view"
import { tags } from "@lezer/highlight"

import createSearchPanel from "./createSearchPanel.js"
import { editorSearchKeymap } from "./editorPopupCommands.js"

const LANGUAGES = { html, css, javascript, python }
const LABELS = { html: "HTML", css: "CSS", javascript: "JavaScript", python: "Python" }
const emptyHighlights = { html: [], css: [], javascript: [], python: [], language: null }
export const searchPanelLayout = new Compartment()
export const wordWrapLayout = new Compartment()
export const setBoxModelMatches = StateEffect.define()
export const setExecutionLine = StateEffect.define()

const executionLineMark = Decoration.line({ class: "editor-execution-line" })
const executionCallMark = Decoration.line({ class: "editor-execution-call" })
const executionLine = StateField.define({
    create: () => Decoration.none,
    update(marks, transaction) {
        if (transaction.docChanged) return Decoration.none
        for (const effect of transaction.effects) {
            if (effect.is(setExecutionLine)) {
                const { from, callFrom } = effect.value
                const marks = from === null ? [] : [executionLineMark.range(from)]
                if (callFrom !== null && callFrom !== from) marks.push(executionCallMark.range(callFrom))
                return Decoration.set(marks, true)
            }
        }
        return marks
    },
    provide: field => EditorView.decorations.from(field),
})

const boxModelMark = Decoration.mark({ class: "editor-box-model-match" })
const boxModelHighlights = StateField.define({
    create: () => Decoration.none,
    update(marks, transaction) {
        if (transaction.docChanged) return Decoration.none
        for (const effect of transaction.effects) {
            if (effect.is(setBoxModelMatches)) {
                return Decoration.set(effect.value.map(({ from, to }) => boxModelMark.range(from, to)), true)
            }
        }
        return marks
    },
    provide: field => EditorView.decorations.from(field),
})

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
    const states = new Map(Object.keys(sources).map(language => [
        language,
        EditorState.create({
            doc: sources[language],
            extensions: [
                LANGUAGES[language](),
                history(),
                search({ createPanel: createSearchPanel }),
                searchPanelLayout.of([]),
                wordWrapLayout.of([]),
                boxModelHighlights,
                executionLine,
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
    let highlights = emptyHighlights
    const listeners = new Set()
    const highlightListeners = new Set()
    const selectionListeners = new Set()

    function setSourceHighlights(next = emptyHighlights) {
        if (highlights === next) return
        highlights = next
        for (const listener of highlightListeners) listener()
    }

    return {
        getSnapshot: () => snapshot,
        subscribe(listener) {
            listeners.add(listener)
            return () => listeners.delete(listener)
        },
        getSourceHighlights: () => highlights,
        setSourceHighlights,
        subscribeSourceHighlights(listener) {
            highlightListeners.add(listener)
            return () => highlightListeners.delete(listener)
        },
        subscribeSourceSelection(listener) {
            selectionListeners.add(listener)
            return () => selectionListeners.delete(listener)
        },
        selectSource(language, selection) {
            for (const listener of selectionListeners) listener(language, selection)
        },
        getState(language) {
            return states.get(language)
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
            setSourceHighlights()
            for (const listener of listeners) listener()
        },
    }
}
