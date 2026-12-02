import { css } from "@codemirror/lang-css"
import { html } from "@codemirror/lang-html"

const htmlParser = html().language.parser
const cssParser = css().language.parser

function indexHtml(source) {
    const elements = new Map()
    const insertions = []
    let marker = "data-box-model-source"
    const lowerSource = source.toLowerCase()
    while (lowerSource.includes(marker)) marker += "-"

    htmlParser.parse(source).iterate({
        enter({ name, node }) {
            if (name !== "Element") return
            const tag = node.firstChild
            const tagName = tag?.getChild("TagName")
            if (!tagName || !["EndTag", "SelfCloseEndTag"].includes(tag.lastChild?.name)) return
            elements.set(tag.from, { from: tag.from, to: tag.to, end: node.to })
            insertions.push({ at: tagName.to, text: ` ${marker}="${tag.from}"` })
        },
    })
    if (!insertions.length) return { elements, paths: [] }

    // Let the browser resolve implied nodes, such as tbody, and HTML error recovery.
    // These temporary attributes exist only in this detached parse.
    const chunks = []
    let offset = 0
    for (const { at, text } of insertions) {
        chunks.push(source.slice(offset, at), text)
        offset = at
    }
    chunks.push(source.slice(offset))
    const { body } = new DOMParser().parseFromString(chunks.join(""), "text/html")
    const paths = []
    function visit(element, path) {
        const markerValue = element.getAttribute(marker)
        if (markerValue !== null) {
            paths.push({ from: Number(markerValue), path, tag: element.localName, id: element.id })
        }
        Array.from(element.children).forEach((child, index) => visit(child, [...path, index]))
    }
    visit(body, [])
    return { elements, paths }
}

function indexCss(source) {
    const rules = new Map()
    cssParser.parse(source).iterate({
        enter({ name, node, from }) {
            if (name !== "RuleSet") return
            const block = node.getChild("Block")
            if (!block) return false
            let parent = node.parent
            while (parent && parent.name !== "RuleSet") parent = parent.parent
            const parentSelector = parent && rules.get(parent.from)?.selector
            if (parent && !parentSelector) return false

            const selectors = []
            for (let part = node.firstChild; part && part.from < block.from; part = part.nextSibling) {
                if (part.name === "," || part.name === "Comment") continue
                const nesting = []
                part.cursor().iterate(({ name, from, to }) => {
                    if (name === "NestingSelector") nesting.push({ from, to })
                })
                let selector = source.slice(part.from, part.to)
                if (parentSelector) {
                    const ancestor = `:is(${parentSelector})`
                    if (nesting.length) {
                        for (const range of nesting.reverse()) {
                            selector = selector.slice(0, range.from - part.from) + ancestor + selector.slice(range.to - part.from)
                        }
                    } else selector = ancestor + " " + selector
                }
                selectors.push(selector)
            }
            if (selectors.length) rules.set(from, { from, to: node.to, end: node.to, selector: selectors.join(", ") })
        },
    })
    return rules
}

export function createBoxModelSourceIndex({ html, css }, isCssEnabled) {
    const { elements, paths } = indexHtml(html)
    const rules = isCssEnabled ? indexCss(css) : new Map()
    return {
        html: elements,
        css: rules,
        frame: { paths, selectors: Array.from(rules, ([from, { selector }]) => [from, selector]) },
    }
}

export function sourceAt(ranges, { from, to }) {
    let match
    for (const range of ranges.values()) {
        if (range.from > from) break
        if (from < range.end && to <= range.end) match = range
    }
    return match?.from
}
