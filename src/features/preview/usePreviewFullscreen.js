import { useEffect, useRef, useState } from "react"

export default function usePreviewFullscreen() {
    const fullscreenRef = useRef(null)
    const [isFullscreen, setIsFullscreen] = useState(false)
    const [fullscreenError, setFullscreenError] = useState("")

    useEffect(() => {
        function syncFullscreen() {
            setIsFullscreen(Boolean(fullscreenRef.current && document.fullscreenElement === fullscreenRef.current))
        }
        document.addEventListener("fullscreenchange", syncFullscreen)
        return () => document.removeEventListener("fullscreenchange", syncFullscreen)
    }, [])

    async function toggleFullscreen() {
        const target = fullscreenRef.current
        if (!target) return
        setFullscreenError("")
        try {
            if (document.fullscreenElement === target) await document.exitFullscreen()
            else await target.requestFullscreen()
        } catch {
            setFullscreenError("Could not change Preview fullscreen mode.")
        }
    }

    return { fullscreenRef, fullscreenError, isFullscreen, onFullscreenToggle: document.fullscreenEnabled ? toggleFullscreen : undefined }
}
