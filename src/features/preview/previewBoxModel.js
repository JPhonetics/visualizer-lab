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
        </style>
        <div class="layer margin" hidden></div>
        <div class="layer border" hidden></div>
        <div class="layer padding" hidden></div>
        <div class="layer content" hidden></div>
    `

    let selected = null
    let lastMeasurements
    const draftStyle = document.createElement("style")
    const observer = new ResizeObserver(draw)

    function publish(measurements) {
        const next = JSON.stringify(measurements)
        if (next === lastMeasurements) return
        lastMeasurements = next
        window.parent.postMessage({ type: "visualizer-box-model-measured", measurements }, "*")
    }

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

    function describeSelector(element) {
        let selector = CSS.escape(element.localName)
        if (element.id && element.id.length <= 128) {
            const id = "#" + CSS.escape(element.id)
            if (selector.length + id.length <= 256) selector += id
        }
        for (const name of element.classList) {
            if (name.length > 128) break
            const classSelector = "." + CSS.escape(name)
            if (selector.length + classSelector.length > 256) break
            selector += classSelector
        }
        return selector
    }

    function selectorOptions(element) {
        const tag = CSS.escape(element.localName)
        const count = selector => document.querySelectorAll(selector).length
        const candidates = []
        if (element.id && element.id.length <= 128) {
            candidates.push({ kind: "id", name: element.id, count: count("#" + CSS.escape(element.id)) })
        }
        for (const name of element.classList) {
            if (candidates.length >= 8) break
            if (name.length <= 128) {
                candidates.push({ kind: "class", name, count: count(tag + "." + CSS.escape(name)) })
            }
        }
        candidates.push({ kind: "tag", name: element.localName, count: count(tag) })
        return candidates
    }

    function draw() {
        const hasSelection = Boolean(selected?.isConnected)
        for (const layer of shadow.querySelectorAll(".layer")) layer.hidden = !hasSelection
        if (!hasSelection) {
            publish(null)
            return
        }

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

        publish({
            tag: selected.localName, selector: describeSelector(selected), candidates: selectorOptions(selected), margin, border, padding,
            content: [Math.max(0, contentBox.width), Math.max(0, contentBox.height)],
            dimensions: [parseFloat(style.width) || borderBox.width, parseFloat(style.height) || borderBox.height],
            hiddenBorders: sides.map(side => ["none", "hidden"].includes(style.getPropertyValue("border-" + side + "-style")) ? 1 : 0),
        })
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
        draftStyle.remove()

        const path = []
        for (let current = element; current !== document.body; current = current.parentElement) {
            path.unshift(Array.prototype.indexOf.call(current.parentElement.children, current))
            if (path.length > 64) return
        }
        window.parent.postMessage({ type: "visualizer-box-model-selected", path }, "*")
        select(element)
    }, true)
    window.addEventListener("message", event => {
        if (event.source !== window.parent) return
        if (event.data?.type === "visualizer-box-model-clear") {
            draftStyle.remove()
            select(null)
            return
        }
        if (event.data?.type === "visualizer-box-model-draft") {
            if (!selected?.isConnected || typeof event.data.rule !== "string") return
            draftStyle.textContent = event.data.rule
            document.head.append(draftStyle)
            draw()
            return
        }
        if (event.data?.type !== "visualizer-box-model-restore") return
        if (!Array.isArray(event.data.path)) return
        select(event.data.path.reduce((element, index) => element?.children.item(index), document.body))
    })
}

export const previewBoxModelScript = `(${runBoxModelInspector.toString()})()`
