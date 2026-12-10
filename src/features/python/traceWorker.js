// This source is loaded as a classic Blob worker inside the opaque runner frame.
self.onmessage = async event => {
    const { runtime, harness, job } = event.data
    const output = event.ports[0]
    self.onmessage = null
    try {
        self.importScripts(runtime + "pyodide.js")
        const python = await self.loadPyodide({ indexURL: runtime })
        const namespace = python.toPy({ trace_job: JSON.stringify(job) })
        output.postMessage({ type: "running" })
        try {
            const result = python.runPython(harness, { globals: namespace })
            output.postMessage({ type: "result", result })
        } finally {
            namespace.destroy()
        }
    } catch (error) {
        output.postMessage({ type: "error", message: String(error.message).slice(0, 300) })
    }
}
