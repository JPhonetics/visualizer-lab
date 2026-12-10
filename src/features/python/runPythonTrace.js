import harness from "./trace.py?raw"
import workerSource from "./traceWorker.js?raw"

const runtime = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/"
const maxResultSize = 4_000_000

function runInFrame() {
    window.addEventListener("message", event => {
        if (event.source !== window.parent || event.data?.type !== "python-run") return
        let worker
        let workerUrl
        try {
            workerUrl = URL.createObjectURL(new Blob([event.data.workerSource], { type: "text/javascript" }))
            worker = new Worker(workerUrl)
            // Only the private port is relayed. The program can access the
            // worker's global postMessage through Pyodide, but not this port.
            const channel = new MessageChannel()
            channel.port1.onmessage = message => {
                URL.revokeObjectURL(workerUrl)
                window.parent.postMessage({ ...message.data, phase: message.data.type, type: "python-trace" }, "*")
                if (message.data.type !== "running") worker.terminate()
            }
            worker.onerror = () => {
                URL.revokeObjectURL(workerUrl)
                window.parent.postMessage({ type: "python-trace", message: "The browser could not start Python." }, "*")
            }
            worker.postMessage(event.data, [channel.port2])
        } catch {
            if (workerUrl) URL.revokeObjectURL(workerUrl)
            worker?.terminate()
            window.parent.postMessage({ type: "python-trace", message: "The browser could not start Python." }, "*")
        }
    }, { once: true })
}

function validValue(value, depth = 0) {
    return value && typeof value.text === "string" && typeof value.type === "string"
        && (value.display === undefined || typeof value.display === "string")
        && (value.memoryId === undefined || (Number.isSafeInteger(value.memoryId) && value.memoryId > 0 && value.memoryId <= 1680))
        && (value.items === undefined || (depth < 2 && Array.isArray(value.items) && value.items.length <= 8
            && value.items.every(item => typeof item.label === "string" && validValue(item, depth + 1))))
}

function parseTrace(result) {
    if (typeof result !== "string" || result.length > maxResultSize) throw new Error("This run produced too much trace data. Try a smaller input.")
    const trace = JSON.parse(result)
    const events = new Set(["line", "call", "return", "exception", "finish", "error", "limit"])
    const validFrame = frame => Number.isInteger(frame.id) && typeof frame.name === "string"
        && Array.isArray(frame.variables) && frame.variables.length <= 18
        && frame.variables.every(variable => typeof variable.name === "string" && validValue(variable.value))
    if (!trace || !Array.isArray(trace.steps) || !trace.steps.length || trace.steps.length > 421
        || !trace.steps.every(step => events.has(step.event) && Number.isInteger(step.line) && Number.isInteger(step.depth) && typeof step.output === "string"
            && (step.detail === undefined || typeof step.detail === "string")
            && (step.result === undefined || validValue(step.result))
            && Array.isArray(step.stack) && step.stack.length <= 11 && step.stack.every(validFrame))
        || typeof trace.call !== "string" || (trace.callLine != null && !Number.isInteger(trace.callLine))
        || typeof trace.entry !== "string" || !Number.isFinite(trace.calls) || !Number.isFinite(trace.peakStack)
        || (trace.executionMs != null && (!Number.isFinite(trace.executionMs) || trace.executionMs < 0))
        || (trace.peakPythonBytes != null && (!Number.isSafeInteger(trace.peakPythonBytes) || trace.peakPythonBytes < 0))
        || !trace.visits || !Object.values(trace.visits).every(Number.isFinite)
        || !trace.statements || !Object.values(trace.statements).every(item => item && typeof item.kind === "string"
            && ["callName", "method", "receiver", "argumentName", "operator", "iterable", "returnName", "readFrom", "readIndex", "writeTo", "exceptionType", "assignedFrom"].every(key => item[key] === undefined || typeof item[key] === "string")
            && (item.argumentValue === undefined || validValue(item.argumentValue))
            && (item.printLabel === undefined || validValue(item.printLabel))
            && (item.headerEnd === undefined || Number.isInteger(item.headerEnd))
            && (item.name === undefined || typeof item.name === "string")
            && ["names", "parameters", "references", "printNames"].every(key => item[key] === undefined
                || (Array.isArray(item[key]) && item[key].every(name => typeof name === "string")))
            && (item.body === undefined || (Array.isArray(item.body) && item.body.every(Number.isInteger))))) {
        throw new Error("Python returned an invalid trace.")
    }
    return trace
}

export function runPythonTrace(job, { signal, onRunning } = {}) {
    return new Promise((resolve, reject) => {
        const frame = document.createElement("iframe")
        frame.hidden = true
        frame.title = "Isolated Python runtime"
        frame.setAttribute("sandbox", "allow-scripts")
        const nonce = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, "0")).join("")
        // The frame has an opaque origin. The worker inherits this policy and
        // can load the pinned runtime, with no access to application storage.
        frame.srcdoc = `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'nonce-${nonce}' 'wasm-unsafe-eval' ${runtime}; connect-src ${runtime}; worker-src blob:; base-uri 'none'; form-action 'none'"><script nonce="${nonce}">(${runInFrame.toString()})()</script>`

        let timeout = setTimeout(() => finish(new Error("Python took too long to load. Check your connection and try again.")), 45_000)
        function finish(error, result) {
            clearTimeout(timeout)
            window.removeEventListener("message", receive)
            signal?.removeEventListener("abort", cancel)
            frame.remove()
            if (error) reject(error)
            else resolve(result)
        }
        function cancel() {
            finish(new DOMException("Run cancelled", "AbortError"))
        }
        function receive(event) {
            if (event.source !== frame.contentWindow || event.origin !== "null" || event.data?.type !== "python-trace") return
            const { phase, message, result } = event.data
            if (phase === "running") {
                clearTimeout(timeout)
                timeout = setTimeout(() => finish(new Error("This run exceeded 8 seconds. Try a smaller input or check for an endless loop.")), 8_000)
                onRunning?.()
            } else if (message) {
                finish(new Error(`Python could not run. ${message}`))
            } else {
                try { finish(null, parseTrace(result)) }
                catch (error) { finish(error) }
            }
        }
        if (signal?.aborted) { cancel(); return }
        signal?.addEventListener("abort", cancel, { once: true })
        window.addEventListener("message", receive)
        frame.addEventListener("load", () => {
            frame.contentWindow?.postMessage({ type: "python-run", runtime, harness, job, workerSource }, "*")
        }, { once: true })
        document.body.append(frame)
    })
}
