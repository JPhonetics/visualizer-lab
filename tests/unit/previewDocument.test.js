import { expect, it } from "vitest"

import createPreviewDocument from "../../src/features/preview/previewDocument.js"

const parse = (html) => new DOMParser().parseFromString(html, "text/html")

it("assembles fragments and full documents without running them in the app", () => {
    const result = parse(createPreviewDocument({
        html: '<!doctype html><html><head><title>Example</title></head><body><h1>Hello</h1><script>window.previewEscaped = true</script></body></html>',
        css: "h1 { color: green; }",
        javascript: "document.title = 'Script title'",
    }))
    expect(result.title).toBe("Example")
    expect(result.querySelector("h1").textContent).toBe("Hello")
    expect(result.querySelector("style[data-editor-layer]").textContent).toContain("green")
    expect(result.querySelector("script[data-editor-layer]").textContent).toContain("Script title")
    expect(result.querySelector('meta[name="viewport"]')).not.toBeNull()
    expect(window.previewEscaped).toBeUndefined()
})

it("omits disabled editor layers while retaining HTML markup", () => {
    const result = parse(createPreviewDocument({
        html: '<p style="color:red">HTML styling</p>',
        css: "p { color: green; }",
        javascript: "alert(1)",
    }, { isCssEnabled: false, isJsEnabled: false }))
    expect(result.querySelector("p").getAttribute("style")).toBe("color:red")
    expect(result.querySelector("[data-editor-layer]")).toBeNull()
})

it("does not let closing-tag text terminate generated script or style layers", () => {
    const result = parse(createPreviewDocument({
        html: "<p>Content</p>",
        css: 'p::after { content: "</style><h1>not HTML</h1>"; }',
        javascript: 'const example = "</script><h1>not HTML</h1>";',
    }))
    expect(result.querySelectorAll("h1")).toHaveLength(0)
    expect(result.querySelectorAll("script")).toHaveLength(1)
    expect(result.querySelectorAll("style")).toHaveLength(1)
    expect(result.querySelector("script").textContent).toContain("<\\/script")
})

it("only injects the Box Model inspector when requested", () => {
    const source = { html: "<p>Content</p>" }
    expect(parse(createPreviewDocument(source)).querySelector("script")).toBeNull()
    expect(parse(createPreviewDocument(source, { inspectBoxModel: true })).querySelector("script").textContent)
        .toContain("visualizer-box-model-selected")
})

it("installs console capture before author scripts", () => {
    const source = { html: "<script>console.log('author')</script>" }
    const scripts = parse(createPreviewDocument(source, { captureConsole: true })).querySelectorAll("script")
    expect(scripts[0].textContent).toContain("visualizer-preview-console")
    expect(scripts[1].textContent).toContain("author")
})

it("allows only nonced tools when user JavaScript is off", () => {
    const result = parse(createPreviewDocument({
        html: '<head><script>author()</script><meta http-equiv="refresh" content="0"></head><body><iframe srcdoc="example"></iframe></body>',
        javascript: "editor()",
    }, { captureConsole: true, inspectBoxModel: true, isJsEnabled: false }))
    const policy = result.head.firstElementChild
    const trusted = [...result.querySelectorAll("script[nonce]")]
    expect(policy.httpEquiv).toBe("Content-Security-Policy")
    expect(trusted).toHaveLength(2)
    expect(trusted[0].nonce).toMatch(/^[0-9a-f]{32}$/)
    expect(trusted[1].nonce).toBe(trusted[0].nonce)
    expect(policy.content).toContain(`script-src 'nonce-${trusted[0].nonce}'`)
    expect(result.querySelector("script:not([nonce])").textContent).toBe("author()")
    expect(result.querySelector("script[data-editor-layer]")).toBeNull()
    expect(result.querySelector('meta[http-equiv="refresh"]')).toBeNull()
    expect(result.querySelector("iframe").getAttribute("sandbox")).toBe("")
})
