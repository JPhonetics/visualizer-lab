// Serialized into the sandbox before any user script runs.
function capturePreviewConsole() {
    const send = window.parent.postMessage.bind(window.parent)
    let remaining = 500

    function format(value) {
        try {
            if (value instanceof Error) return String(value).slice(0, 1000)
            if (value && typeof value === "object") return (JSON.stringify(value) ?? String(value)).slice(0, 1000)
            return String(value).slice(0, 1000)
        } catch {
            return "[Unserializable value]"
        }
    }

    function report(level, text) {
        if (remaining <= 0) return
        remaining--
        send({
            type: "visualizer-preview-console",
            level: remaining === 0 ? "warn" : level,
            text: remaining === 0 ? "Preview console limit reached. Reload Preview to capture more messages." : text.slice(0, 4000),
        }, "*")
    }

    for (const level of ["log", "info", "warn", "error", "debug"]) {
        const original = console[level]
        console[level] = function (...args) {
            Reflect.apply(original, console, args)
            if (remaining > 0) report(level, args.slice(0, 12).map(format).join(" "))
        }
    }

    window.addEventListener("error", event => {
        if (event instanceof ErrorEvent) report("error", event.message || "Uncaught JavaScript error")
    })
    window.addEventListener("unhandledrejection", event => {
        report("error", "Unhandled promise rejection: " + format(event.reason))
    })
}

export const previewConsoleScript = `(${capturePreviewConsole.toString()})()`
