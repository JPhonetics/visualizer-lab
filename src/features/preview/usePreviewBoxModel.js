import { useEffect, useRef, useState } from "react"

export const paddingSides = ["top", "right", "bottom", "left"]

function paddingRule(path, padding) {
    // Build the selector from validated indexes. Never insert iframe-provided CSS into the editor.
    const target = "body" + path.map(index => ` > :nth-child(${index + 1})`).join("")
    const declarations = paddingSides.filter(side => padding[side] !== undefined)
        .map(side => `    padding-${side}: ${padding[side]}px !important;`)
    return `${target} {\n${declarations.join("\n")}\n}`
}

function validMeasurements(measurements) {
    if (measurements === null) return true
    const { tag, selector, margin, border, padding, content } = measurements ?? {}
    const validSides = (values, length) => Array.isArray(values) && values.length === length && Array.from(values).every(Number.isFinite)
    return typeof tag === "string" && /^[\w:-]{1,64}$/.test(tag)
        && typeof selector === "string" && selector.length > 0 && selector.length <= 256
        && validSides(margin, 4) && validSides(border, 4) && validSides(padding, 4) && validSides(content, 2)
}

export default function usePreviewBoxModel(html) {
    const [enabled, setEnabled] = useState(false)
    const [measurements, setMeasurements] = useState(null)
    const [paddingDraft, setPaddingDraft] = useState(null)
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
                })
            }
            if (event.data?.type !== "visualizer-box-model-selected") return
            const { path } = event.data
            if (!Array.isArray(path) || path.length > 64) return
            const indexes = Array.from(path)
            if (indexes.every(index => Number.isSafeInteger(index) && index >= 0 && index <= 0xffffffff)) {
                selectedPath.current = indexes
                setPaddingDraft(null)
            }
        }
        window.addEventListener("message", receiveSelection)
        return () => window.removeEventListener("message", receiveSelection)
    }, [enabled])

    function restoreSelection() {
        if (!enabled) return
        setPaddingDraft(null)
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
        setPaddingDraft(null)
        setEnabled(previous => !previous)
    }

    function adjustPadding(side, delta) {
        const path = selectedPath.current
        if (!path || !measurements) return
        const value = paddingDraft?.[side] ?? measurements.padding[paddingSides.indexOf(side)]
        const next = { ...paddingDraft, [side]: Math.max(0, Number((value + delta).toFixed(2))) }
        setPaddingDraft(next)
        frameRef.current?.contentWindow?.postMessage({ type: "visualizer-box-model-padding-draft", rule: paddingRule(path, next) }, "*")
    }

    function applyPadding(session) {
        if (!paddingDraft || !selectedPath.current) return false
        session.appendCssRule(paddingRule(selectedPath.current, paddingDraft))
        resetPadding()
        return true
    }

    function resetPadding() {
        setPaddingDraft(null)
        frameRef.current?.contentWindow?.postMessage({ type: "visualizer-box-model-padding-draft", rule: "" }, "*")
    }

    return { enabled, frameRef, measurements, restoreSelection, toggle, paddingDraft, adjustPadding, applyPadding, resetPadding }
}
