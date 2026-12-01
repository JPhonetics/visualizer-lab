import { useEffect, useRef, useState } from "react"

const sides = ["top", "right", "bottom", "left"]
export const boxModelAxes = { margin: sides, border: sides, padding: sides, content: ["width", "height"] }
const properties = [...sides.map(side => "margin-" + side), ...sides.map(side => "padding-" + side), ...sides.flatMap(side => ["border-" + side + "-width", "border-" + side + "-style"]), "width", "height"]
export const positionSelectorChoice = "@position"

function positionalSelector(path) {
    return "body" + path.map(index => ` > :nth-child(${index + 1})`).join("")
}

function adjustmentRule(target, draft) {
    const declarations = properties.filter(property => draft[property] !== undefined)
        .map(property => `    ${property}: ${draft[property]} !important;`)
    return `${target} {\n${declarations.join("\n")}\n}`
}

function adjustmentChange(source, selector, draft) {
    const marker = "/* Box Model */\n"
    const prefix = marker + selector + " {\n"
    const from = source.lastIndexOf(prefix)
    const end = from < 0 ? -1 : source.indexOf("\n}", from + prefix.length)
    if (end >= 0) {
        const existing = Object.create(null)
        const generated = source.slice(from + prefix.length, end).split("\n").every(line => {
            const match = /^ {4}([a-z-]+): (solid|-?\d+(?:\.\d+)?(?:e[+-]?\d+)?px) !important;$/.exec(line)
            if (!match || !properties.includes(match[1])) return false
            existing[match[1]] = match[2]
            return true
        })
        if (generated) {
            return { from, to: end + 2, insert: marker + adjustmentRule(selector, { ...existing, ...draft }) }
        }
    }
    return { from: source.length, insert: (source.length ? "\n\n" : "") + marker + adjustmentRule(selector, draft) + "\n" }
}

function readSelectorOptions(value) {
    if (!Array.isArray(value) || value.length > 9) return []
    return Array.from(value).flatMap(candidate => {
        const { kind, name, count } = candidate ?? {}
        if (!["id", "class", "tag"].includes(kind) || typeof name !== "string" || !name.length || name.length > 128
            || !Number.isSafeInteger(count) || count < 1) return []
        // Escape identifiers in the parent. Treat the display selector from the iframe as text only.
        return [{ kind, escapedName: CSS.escape(name), count }]
    })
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
    const [chosenSelector, setChosenSelector] = useState("")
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
                    candidates: readSelectorOptions(value.candidates),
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
                setChosenSelector("")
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
        setChosenSelector("")
        setEnabled(previous => !previous)
    }

    const id = measurements?.candidates.find(candidate => candidate.kind === "id" && candidate.count === 1)
    const idSelector = id ? "#" + id.escapedName : ""
    const choices = measurements?.candidates.flatMap(candidate => {
        if (candidate.kind === "id") return []
        const tag = CSS.escape(measurements.tag)
        return [{ value: candidate.kind === "class" ? tag + "." + candidate.escapedName : tag, count: candidate.count }]
    }) ?? []
    const target = idSelector || choices.find(choice => choice.value === chosenSelector)?.value
        || (chosenSelector === positionSelectorChoice ? positionSelectorChoice : "")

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
        frameRef.current?.contentWindow?.postMessage({ type: "visualizer-box-model-draft", rule: adjustmentRule(idSelector || positionalSelector(path), next) }, "*")
    }

    function applyAdjustments(session) {
        if (!adjustmentDraft || !selectedPath.current || !target) return false
        const selector = target === positionSelectorChoice ? positionalSelector(selectedPath.current) : target
        session.editCss(adjustmentChange(session.getState("css").doc.toString(), selector, adjustmentDraft))
        resetAdjustments()
        return true
    }

    function resetAdjustments() {
        setAdjustmentDraft(null)
        frameRef.current?.contentWindow?.postMessage({ type: "visualizer-box-model-draft", rule: "" }, "*")
    }

    return { enabled, frameRef, measurements, restoreSelection, toggle, adjustmentDraft, adjust, applyAdjustments, resetAdjustments, idSelector, choices, target, setChosenSelector }
}
