// This function is serialized into the sandboxed document. Keep it self-contained.
function runBoxModelInspector({ paths, selectors }) {
    // Capture source elements before the JavaScript editor layer runs. Keep their
    // identity even if that layer later moves them within the document.
    document.currentScript.remove()
    const resolvePath = path => path.reduce((element, index) => element?.children.item(index), document.body)
    const sourceElements = new Map()
    const elementSources = new WeakMap()
    const cssSelectors = new Map(selectors)
    for (const { from, path, tag, id } of paths) {
        const element = resolvePath(path)
        if (element?.localName !== tag || element.id !== id) continue
        sourceElements.set(from, element)
        elementSources.set(element, from)
    }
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
            tag: selected.localName, selector: describeSelector(selected), margin, border, padding,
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

    function matches(element, selector) {
        try {
            return element.matches(selector)
        } catch {
            return false
        }
    }

    function publishSource(language = null) {
        const css = []
        if (selected?.isConnected) {
            for (const [from, selector] of cssSelectors) {
                if (matches(selected, selector)) css.push(from)
            }
        }
        window.parent.postMessage({
            type: "visualizer-box-model-source",
            html: selected?.isConnected ? elementSources.get(selected) : undefined,
            css,
            language,
        }, "*")
    }

    function choose(element, language = null) {
        const path = []
        for (let current = element; current !== document.body; current = current.parentElement) {
            path.unshift(Array.prototype.indexOf.call(current.parentElement.children, current))
            if (path.length > 64) return
        }
        if (element !== selected) {
            draftStyle.remove()
            window.parent.postMessage({ type: "visualizer-box-model-selected", path }, "*")
            select(element)
        }
        publishSource(language)
    }

    document.addEventListener("DOMContentLoaded", () => document.documentElement.append(host), { once: true })
    window.addEventListener("resize", draw)
    window.addEventListener("scroll", draw, true)
    window.addEventListener("click", event => {
        const element = event.target
        if (!(element instanceof Element) || element === host || !document.body.contains(element)) return
        event.preventDefault()
        event.stopImmediatePropagation()
        choose(element)
    }, true)
    window.addEventListener("message", event => {
        if (event.source !== window.parent) return
        if (event.data?.type === "visualizer-box-model-clear") {
            draftStyle.remove()
            select(null)
            return
        }
        if (event.data?.type === "visualizer-box-model-pick-source") {
            const { language, from } = event.data
            let element
            if (language === "html") element = sourceElements.get(from)
            if (language === "css" && cssSelectors.has(from)) {
                const selector = cssSelectors.get(from)
                try {
                    const candidates = document.querySelectorAll(selector)
                    const visible = candidate => document.body.contains(candidate) && candidate.getClientRects().length > 0
                    element = selected?.isConnected && visible(selected) && matches(selected, selector)
                        ? selected
                        : Array.prototype.find.call(candidates, visible)
                } catch {
                    return
                }
            }
            if (!element?.isConnected || !document.body.contains(element) || !element.getClientRects().length) return
            element.scrollIntoView({ block: "nearest", inline: "nearest" })
            choose(element, language)
            return
        }
        if (event.data?.type === "visualizer-box-model-draft") {
            const { declarations, scope, selector } = event.data
            if (!selected?.isConnected || typeof declarations !== "string" || typeof selector !== "string") return
            if (declarations) {
                const target = scope === "selector" ? describeSelector(selected) : selector
                draftStyle.textContent = target + " {\n" + declarations + "\n}"
                document.head.append(draftStyle)
            } else draftStyle.remove()
            draw()
            return
        }
        if (event.data?.type !== "visualizer-box-model-restore") return
        if (!Array.isArray(event.data.path)) return
        select(resolvePath(event.data.path))
        publishSource()
    })
}

export function previewBoxModelScript(sourceMap = { paths: [], selectors: [] }) {
    return `(${runBoxModelInspector.toString()})(${JSON.stringify(sourceMap).replace(/</g, "\\u003c")})`
}
