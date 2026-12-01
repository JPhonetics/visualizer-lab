// This function is serialized into the sandboxed document. Keep it self-contained.
function runBoxModelInspector() {
    const sides = ["top", "right", "bottom", "left"]
    const host = document.createElement("div")
    const shadow = host.attachShadow({ mode: "open" })
    shadow.innerHTML = `
        <style>
            :host { all: initial; position: fixed; inset: 0; z-index: 2147483647; pointer-events: none; }
            .layer { position: fixed; box-sizing: border-box; border-style: solid; }
            .margin { border-color: #86efacb3; }
            .border { border-color: #fbbf24cc; }
            .padding { border-color: #38bdf8b3; }
            .content { border: 0; background: #818cf866; }
            .panel { position: fixed; inset: auto 8px 8px; width: max-content; max-width: calc(100% - 16px);
                box-sizing: border-box; padding: 8px 10px; border-radius: 8px; background: #172033;
                color: #f8fafc; box-shadow: 0 2px 8px #0006; font: 12px/1.4 system-ui, sans-serif; }
            dl { margin: 5px 0 0; display: grid; grid-template-columns: auto 1fr; gap: 2px 8px; }
            dt { font-weight: 600; }
            dd { margin: 0; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
            small { color: #cbd5e1; }
        </style>
        <div class="layer margin" hidden></div>
        <div class="layer border" hidden></div>
        <div class="layer padding" hidden></div>
        <div class="layer content" hidden></div>
        <div class="panel" role="status" aria-label="Box Model measurements">
            <strong>Box Model</strong> <span id="element"></span>
            <div id="prompt">Click an element to inspect its spacing.</div>
            <div id="metrics" hidden>
                <small>Top · Right · Bottom · Left</small>
                <dl>
                    <dt style="color:#86efac">Margin</dt><dd id="margin"></dd>
                    <dt style="color:#fbbf24">Border</dt><dd id="border"></dd>
                    <dt style="color:#38bdf8">Padding</dt><dd id="padding"></dd>
                    <dt style="color:#a5b4fc">Content</dt><dd id="content"></dd>
                </dl>
            </div>
        </div>
    `

    let selected = null
    const observer = new ResizeObserver(draw)

    function drawLayer(name, rect, widths = [0, 0, 0, 0]) {
        const layer = shadow.querySelector("." + name)
        Object.assign(layer.style, {
            left: rect.x + "px",
            top: rect.y + "px",
            width: Math.max(0, rect.width) + "px",
            height: Math.max(0, rect.height) + "px",
            borderWidth: widths.map(value => value + "px").join(" "),
        })
    }

    function inset(rect, [top, right, bottom, left]) {
        return { x: rect.x + left, y: rect.y + top, width: rect.width - left - right, height: rect.height - top - bottom }
    }

    function draw() {
        const hasSelection = Boolean(selected?.isConnected)
        for (const layer of shadow.querySelectorAll(".layer")) layer.hidden = !hasSelection
        shadow.getElementById("prompt").hidden = hasSelection
        shadow.getElementById("metrics").hidden = !hasSelection
        shadow.getElementById("element").textContent = hasSelection ? "<" + selected.localName + ">" : ""
        if (!hasSelection) return

        const style = getComputedStyle(selected)
        const margin = sides.map(side => parseFloat(style.getPropertyValue("margin-" + side)) || 0)
        const border = sides.map(side => parseFloat(style.getPropertyValue("border-" + side + "-width")) || 0)
        const padding = sides.map(side => parseFloat(style.getPropertyValue("padding-" + side)) || 0)
        const borderBox = selected.getBoundingClientRect()
        const visibleMargin = margin.map(value => Math.max(0, value))
        const paddingBox = inset(borderBox, border)
        const contentBox = inset(paddingBox, padding)
        drawLayer("margin", inset(borderBox, visibleMargin.map(value => -value)), visibleMargin)
        drawLayer("border", borderBox, border)
        drawLayer("padding", paddingBox, padding)
        drawLayer("content", contentBox)

        const px = number => Number(number.toFixed(2)) + " px"
        for (const [name, values] of [["margin", margin], ["border", border], ["padding", padding]]) {
            shadow.getElementById(name).textContent = values.map(px).join(" · ")
        }
        shadow.getElementById("content").textContent = px(Math.max(0, contentBox.width)) + " × " + px(Math.max(0, contentBox.height))
    }

    function select(element) {
        observer.disconnect()
        selected = element
        if (selected) observer.observe(selected)
        draw()
    }

    document.addEventListener("DOMContentLoaded", () => document.documentElement.append(host), { once: true })
    window.addEventListener("resize", draw)
    window.addEventListener("scroll", draw, true)
    window.addEventListener("click", event => {
        const element = event.target
        if (!(element instanceof Element) || element === host || !document.body.contains(element)) return
        event.preventDefault()
        event.stopImmediatePropagation()
        select(element)

        const path = []
        for (let current = element; current !== document.body; current = current.parentElement) {
            path.unshift(Array.prototype.indexOf.call(current.parentElement.children, current))
            if (path.length > 64) return
        }
        window.parent.postMessage({ type: "visualizer-box-model-selected", path }, "*")
    }, true)
    window.addEventListener("message", event => {
        if (event.source !== window.parent || event.data?.type !== "visualizer-box-model-restore") return
        if (!Array.isArray(event.data.path)) return
        select(event.data.path.reduce((element, index) => element?.children.item(index), document.body))
    })
}

export const previewBoxModelScript = `(${runBoxModelInspector.toString()})()`
