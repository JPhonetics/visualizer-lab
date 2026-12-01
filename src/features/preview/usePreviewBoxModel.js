import { useEffect, useRef, useState } from "react"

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
            }
        }
        window.addEventListener("message", receiveSelection)
        return () => window.removeEventListener("message", receiveSelection)
    }, [enabled])

    function restoreSelection() {
        if (!enabled) return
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
        setEnabled(previous => !previous)
    }

    return { enabled, frameRef, measurements, restoreSelection, toggle }
}
