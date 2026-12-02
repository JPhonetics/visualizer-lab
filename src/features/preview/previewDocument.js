import { previewBoxModelScript } from "./previewBoxModel.js"
import { previewConsoleScript } from "./previewConsoleBridge.js"

function guardPreviewNavigation() {
    window.addEventListener("click", event => {
        const link = event.target.closest?.("a, area")
        const href = link?.getAttribute("href") ?? link?.getAttribute("xlink:href")
        if (href != null && (!href.startsWith("#") || link.target)) event.preventDefault()
    }, true)
}

// Parse in an inert, detached document: no user HTML is attached to the app DOM.
// Serialization is consumed only by the sandboxed iframe. The CSS switch controls
// the CSS editor layer; inline HTML styles remain part of the HTML document.
export default function createPreviewDocument({ html = "", css = "", javascript = "" }, {
    isCssEnabled = true,
    isJsEnabled = true,
    inspectBoxModel = false,
    boxModelSourceMap,
    captureConsole = false,
} = {}) {
    const document = new DOMParser().parseFromString(html, "text/html")
    const trustedTools = captureConsole || inspectBoxModel
    let nonce
    if (!isJsEnabled && trustedTools) {
        nonce = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, "0")).join("")
        for (const meta of document.querySelectorAll('meta[http-equiv="refresh" i]')) meta.remove()
        for (const frame of document.querySelectorAll("iframe")) frame.setAttribute("sandbox", "")
    }

    if (captureConsole || nonce) {
        const bridge = document.createElement("script")
        // The attribute must survive serialization into srcdoc.
        if (nonce) bridge.setAttribute("nonce", nonce)
        bridge.textContent = [
            nonce && `(${guardPreviewNavigation.toString()})()`,
            captureConsole && previewConsoleScript,
        ].filter(Boolean).join(";\n")
        document.head.prepend(bridge)
    }
    if (!document.head.querySelector("meta[charset]")) {
        const charset = document.createElement("meta")
        charset.setAttribute("charset", "UTF-8")
        document.head.prepend(charset)
    }
    if (!document.head.querySelector('meta[name="viewport"]')) {
        const viewport = document.createElement("meta")
        viewport.name = "viewport"
        viewport.content = "width=device-width, initial-scale=1.0"
        document.head.append(viewport)
    }
    if (isCssEnabled && css) {
        const style = document.createElement("style")
        style.dataset.editorLayer = "css"
        // Raw-text closing tags must not terminate the generated layer early.
        style.textContent = css.replace(/<\/style/gi, "<\\/style")
        document.head.append(style)
    }
    if (inspectBoxModel) {
        const inspector = document.createElement("script")
        if (nonce) inspector.setAttribute("nonce", nonce)
        inspector.textContent = previewBoxModelScript(boxModelSourceMap)
        document.body.append(inspector)
    }
    if (nonce) {
        // Place the policy before any authored head content. The opaque iframe
        // still isolates both trusted tools and authored code from the app.
        const policy = document.createElement("meta")
        policy.httpEquiv = "Content-Security-Policy"
        policy.content = `script-src 'nonce-${nonce}'; script-src-attr 'none'; frame-src 'none'; object-src 'none'; worker-src 'none'; base-uri 'none'; form-action 'none'`
        document.head.prepend(policy)
    }
    if (isJsEnabled && javascript) {
        const script = document.createElement("script")
        script.dataset.editorLayer = "javascript"
        script.textContent = javascript.replace(/<\/script/gi, "<\\/script")
        document.body.append(script)
    }
    return "<!doctype html>\n" + document.documentElement.outerHTML
}
