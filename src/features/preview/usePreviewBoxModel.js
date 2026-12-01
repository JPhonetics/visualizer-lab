import { useEffect, useRef, useState } from "react"

const sides = ["top", "right", "bottom", "left"]
export const boxModelAxes = { margin: sides, border: sides, padding: sides, content: ["width", "height"] }
const properties = [...sides.map(side => "margin-" + side), ...sides.map(side => "padding-" + side), ...sides.flatMap(side => ["border-" + side + "-width", "border-" + side + "-style"]), "width", "height"]

function adjustmentRule(path, draft) {
    // Build the selector from validated indexes. Never insert iframe-provided CSS into the editor.
    const target = "body" + path.map(index => ` > :nth-child(${index + 1})`).join("")
    const declarations = properties.filter(property => draft[property] !== undefined)
        .map(property => `    ${property}: ${draft[property]} !important;`)
    return `${target} {\n${declarations.join("\n")}\n}`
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

export default function usePreviewBoxModel(html) {
    const [enabled, setEnabled] = useState(false)
    const [measurements, setMeasurements] = useState(null)
    const [adjustmentDraft, setAdjustmentDraft] = useState(null)
    const frameRef = useRef(null)
    const selectedPath = useRef(null)

    useEffect(() => {
        selectedPath.current = null
    }, [html])

    useEffect(() => {
        if (!enabled) return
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
            if (event.data?.type !== "visualizer-box-model-selected") return
            const { path } = event.data
            if (!Array.isArray(path) || path.length > 64) return
            const indexes = Array.from(path)
            if (indexes.every(index => Number.isSafeInteger(index) && index >= 0 && index <= 0xffffffff)) {
                selectedPath.current = indexes
                setAdjustmentDraft(null)
            }
        }
        window.addEventListener("message", receiveSelection)
        return () => window.removeEventListener("message", receiveSelection)
    }, [enabled])

    function restoreSelection() {
        if (!enabled) return
        setAdjustmentDraft(null)
        if (selectedPath.current) {
            // Sandboxed srcdoc has an opaque origin. Only the current frame gets indexes.
            frameRef.current?.contentWindow?.postMessage({
                type: "visualizer-box-model-restore",
                path: selectedPath.current,
            }, "*")
        } else setMeasurements(null)
    }

    function toggle() {
        selectedPath.current = null
        setMeasurements(null)
        setAdjustmentDraft(null)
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
        frameRef.current?.contentWindow?.postMessage({ type: "visualizer-box-model-draft", rule: adjustmentRule(path, next) }, "*")
    }

    function applyAdjustments(session) {
        if (!adjustmentDraft || !selectedPath.current) return false
        session.appendCssRule(adjustmentRule(selectedPath.current, adjustmentDraft))
        resetAdjustments()
        return true
    }

    function resetAdjustments() {
        setAdjustmentDraft(null)
        frameRef.current?.contentWindow?.postMessage({ type: "visualizer-box-model-draft", rule: "" }, "*")
    }

    return { enabled, frameRef, measurements, restoreSelection, toggle, adjustmentDraft, adjust, applyAdjustments, resetAdjustments }
}
