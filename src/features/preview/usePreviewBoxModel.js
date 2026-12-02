import { useEffect, useMemo, useRef, useState } from "react"

import { adjustmentDeclarations, sides } from "./boxModelCss.js"
import { createBoxModelSourceIndex, sourceAt } from "./boxModelSourceIndex.js"
export const boxModelAxes = { margin: sides, border: sides, padding: sides, content: ["width", "height"] }

function positionalSelector(path) {
    return "body" + path.map(index => ` > :nth-child(${index + 1})`).join("")
}

function validMeasurements(measurements) {
    if (measurements === null) return true
    const { tag, selector, margin, border, padding, content, dimensions, hiddenBorders } = measurements ?? {}
    const validSides = (values, length) => Array.isArray(values) && values.length === length && Array.from(values).every(Number.isFinite)
    return typeof tag === "string" && /^[\w:-]{1,64}$/.test(tag)
        && typeof selector === "string" && selector.length > 0 && selector.length <= 256
        && validSides(margin, 4) && validSides(border, 4) && validSides(padding, 4) && validSides(content, 2)
        && validSides(dimensions, 2) && validSides(hiddenBorders, 4)
}

export default function usePreviewBoxModel(sources, editorSession, isCssEnabled) {
    const [enabled, setEnabled] = useState(false)
    const [measurements, setMeasurements] = useState(null)
    const [adjustmentDraft, setAdjustmentDraft] = useState(null)
    const [scope, setScope] = useState("element")
    const frameRef = useRef(null)
    const selectedPath = useRef(null)
    const sourceIndex = useMemo(() => enabled ? createBoxModelSourceIndex(sources, isCssEnabled) : null,
        [enabled, sources, isCssEnabled])
    const html = sources.html

    useEffect(() => {
        selectedPath.current = null
    }, [html])

    useEffect(() => {
        if (!enabled) return
        return () => editorSession.setSourceHighlights()
    }, [enabled, editorSession])

    useEffect(() => {
        if (!sourceIndex) return
        return editorSession.subscribeSourceSelection((language, selection) => {
            if (editorSession.getSnapshot() !== sources || !["html", "css"].includes(language)) return
            const from = sourceAt(sourceIndex[language], selection)
            if (from === undefined) return
            frameRef.current?.contentWindow?.postMessage({ type: "visualizer-box-model-pick-source", language, from }, "*")
        })
    }, [sourceIndex, editorSession, sources])

    useEffect(() => {
        if (!sourceIndex) return
        function receiveSelection(event) {
            if (event.origin !== "null" || event.source !== frameRef.current?.contentWindow) return
            if (event.data?.type === "visualizer-box-model-measured" && validMeasurements(event.data.measurements)) {
                const value = event.data.measurements
                setMeasurements(value && {
                    tag: value.tag,
                    selector: value.selector,
                    margin: Array.from(value.margin),
                    border: Array.from(value.border),
                    padding: Array.from(value.padding),
                    content: Array.from(value.content),
                    dimensions: Array.from(value.dimensions),
                    hiddenBorders: Array.from(value.hiddenBorders),
                })
            }
            if (event.data?.type === "visualizer-box-model-source") {
                if (editorSession.getSnapshot() !== sources) return
                const { html, css, language } = event.data
                const tag = sourceIndex.html.get(html)
                const matched = new Set(Array.isArray(css) ? css.slice(0, sourceIndex.css.size) : [])
                const rules = Array.from(sourceIndex.css.values()).filter(rule => matched.has(rule.from))
                editorSession.setSourceHighlights({
                    html: tag ? [tag] : [],
                    css: rules,
                    javascript: [],
                    language: ["html", "css"].includes(language) ? language : null,
                })
            }
            if (event.data?.type !== "visualizer-box-model-selected") return
            const { path } = event.data
            if (!Array.isArray(path) || path.length > 64) return
            const indexes = Array.from(path)
            if (indexes.every(index => Number.isSafeInteger(index) && index >= 0 && index <= 0xffffffff)) {
                selectedPath.current = indexes
                setAdjustmentDraft(null)
                setScope("element")
            }
        }
        window.addEventListener("message", receiveSelection)
        return () => window.removeEventListener("message", receiveSelection)
    }, [sourceIndex, editorSession, sources])

    function restoreSelection() {
        if (!enabled) return
        setAdjustmentDraft(null)
        if (selectedPath.current) {
            // Sandboxed srcdoc has an opaque origin. Only the current frame gets indexes.
            frameRef.current?.contentWindow?.postMessage({
                type: "visualizer-box-model-restore",
                path: selectedPath.current,
            }, "*")
        } else {
            setMeasurements(null)
            editorSession.setSourceHighlights()
        }
    }

    function clearSelection() {
        selectedPath.current = null
        setMeasurements(null)
        setAdjustmentDraft(null)
        setScope("element")
        editorSession.setSourceHighlights()
    }

    function resetSelection() {
        clearSelection()
        frameRef.current?.contentWindow?.postMessage({ type: "visualizer-box-model-clear" }, "*")
    }

    function toggle() {
        clearSelection()
        setEnabled(previous => !previous)
    }

    function adjust(layer, axis, delta) {
        const path = selectedPath.current
        if (!path || !measurements) return
        const index = boxModelAxes[layer].indexOf(axis)
        const property = layer === "content" ? axis : layer === "border" ? `border-${axis}-width` : `${layer}-${axis}`
        const original = layer === "content" ? measurements.dimensions[index] : measurements[layer][index]
        const value = adjustmentDraft?.[property] === undefined ? original : parseFloat(adjustmentDraft[property])
        const nextValue = Number((value + delta).toFixed(2))
        const next = { ...adjustmentDraft, [property]: (layer === "margin" ? nextValue : Math.max(0, nextValue)) + "px" }
        if (layer === "border" && nextValue > 0 && measurements.hiddenBorders[index]) {
            next[`border-${axis}-style`] = "solid"
        }
        setAdjustmentDraft(next)
        previewDraft(path, next, scope)
    }

    function previewDraft(path, draft, nextScope) {
        frameRef.current?.contentWindow?.postMessage({
            type: "visualizer-box-model-draft",
            selector: positionalSelector(path),
            scope: nextScope,
            declarations: draft ? adjustmentDeclarations(draft) : "",
        }, "*")
    }

    function changeScope(nextScope) {
        setScope(nextScope)
        if (adjustmentDraft && selectedPath.current) previewDraft(selectedPath.current, adjustmentDraft, nextScope)
    }

    function resetAdjustments() {
        setAdjustmentDraft(null)
        if (selectedPath.current) previewDraft(selectedPath.current, null, scope)
    }

    return { enabled, frameRef, sourceMap: sourceIndex?.frame, measurements, restoreSelection, toggle, resetSelection, adjustmentDraft, adjust, resetAdjustments, scope, changeScope }
}
