import { useEffect, useRef, useState } from "react"

export default function usePreviewBoxModel(html) {
    const [enabled, setEnabled] = useState(false)
    const frameRef = useRef(null)
    const selectedPath = useRef(null)

    useEffect(() => {
        selectedPath.current = null
    }, [html])

    useEffect(() => {
        if (!enabled) return
        function receiveSelection(event) {
            if (event.origin !== "null" || event.source !== frameRef.current?.contentWindow) return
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
        if (enabled && selectedPath.current) {
            // Sandboxed srcdoc has an opaque origin. Only the current frame gets indexes.
            frameRef.current?.contentWindow?.postMessage({
                type: "visualizer-box-model-restore",
                path: selectedPath.current,
            }, "*")
        }
    }

    function toggle() {
        selectedPath.current = null
        setEnabled(previous => !previous)
    }

    return { enabled, frameRef, restoreSelection, toggle }
}
