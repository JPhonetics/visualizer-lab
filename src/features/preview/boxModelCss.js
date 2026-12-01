import { cssLanguage } from "@codemirror/lang-css"

export const sides = ["top", "right", "bottom", "left"]
const padding = sides.map(side => "padding-" + side)
const properties = [...sides.map(side => "margin-" + side), "padding", ...padding,
    ...sides.flatMap(side => ["border-" + side + "-width", "border-" + side + "-style"]), "width", "height"]

function declaration(property, value, important) {
    return `${property}: ${value}${important ? " !important" : ""}`
}

export function adjustmentRule(selector, draft, important = false) {
    const declarations = properties.filter(property => draft[property] !== undefined)
        .map(property => `    ${declaration(property, draft[property], important)};`)
    return `${selector} {\n${declarations.join("\n")}\n}`
}

function removeDeclaration(source, node, close) {
    const end = source[node.to] === ";" ? node.to + 1 : node.to
    const lineStart = source.lastIndexOf("\n", node.from - 1) + 1
    const lineEnd = source.indexOf("\n", end)
    if (lineEnd !== -1 && lineEnd < close && !source.slice(lineStart, node.from).trim() && !source.slice(end, lineEnd).trim()) {
        return { from: lineStart, to: lineEnd + 1 }
    }
    return { from: node.from, to: end }
}

export function adjustmentChange(source, selector, draft) {
    const root = cssLanguage.parser.parse(source).topNode
    const block = root.getChildren("RuleSet").map(rule => rule.getChild("Block"))
        .findLast(candidate => candidate && source.slice(candidate.parent.from, candidate.from).trim() === selector)
    const close = block?.getChild("}")
    const updates = { ...draft }

    if (!close) {
        if (padding.every(property => updates[property] && updates[property] === updates[padding[0]])) {
            updates.padding = updates[padding[0]]
            for (const property of padding) delete updates[property]
        }
        return [{ from: source.length, insert: (source.length ? "\n\n" : "") + adjustmentRule(selector, updates) + "\n" }]
    }

    const entries = block.getChildren("Declaration").map(node => ({
        node,
        property: source.slice(node.from, node.getChild(":")?.from).trim().toLowerCase(),
        important: Boolean(node.getChild("Important")),
        hasComment: source.slice(node.from, node.to).includes("/*"),
    })).filter(entry => properties.includes(entry.property))
    const changes = []
    const paddingEntries = entries.filter(entry => entry.property === "padding" || padding.includes(entry.property))
    const paddingValues = padding.map(property => {
        const last = paddingEntries.findLast(entry => entry.property === property || entry.property === "padding")
        if (updates[property] !== undefined) return updates[property]
        if (last?.property === property) {
            const value = source.slice(last.node.getChild(":").to, last.node.getChild("Important")?.from ?? last.node.to).trim()
            if (/^\d+(?:\.\d+)?px$/.test(value)) return value
        }
    })
    const priorities = new Set(paddingEntries.map(entry => entry.important))
    const uniform = paddingValues[0] && paddingValues.every(value => value === paddingValues[0])
    const canReplacePadding = paddingValues.every(Boolean) && priorities.size <= 1
        && !paddingEntries.some(entry => entry.hasComment) && padding.some(property => updates[property] !== undefined)

    if (canReplacePadding && paddingEntries.length) {
        const [first, ...rest] = paddingEntries
        const indent = source.slice(source.lastIndexOf("\n", first.node.from - 1) + 1, first.node.from)
        const insert = uniform ? declaration("padding", paddingValues[0], first.important)
            : padding.map((property, index) => declaration(property, paddingValues[index], first.important))
                .join(";\n" + (indent.trim() ? "    " : indent))
        changes.push({ from: first.node.from, to: first.node.to, insert })
        for (const entry of rest) changes.push(removeDeclaration(source, entry.node, close.from))
        for (const property of padding) delete updates[property]
    } else if (canReplacePadding && uniform) {
        updates.padding = paddingValues[0]
        for (const property of padding) delete updates[property]
    }

    const additions = []
    for (const property of properties) {
        if (updates[property] === undefined) continue
        const existing = entries.findLast(entry => entry.property === property)
        const shorthand = padding.includes(property) ? entries.findLast(entry => entry.property === "padding") : null
        const important = entries.some(entry => entry.important
            && (entry.property === property || (shorthand && entry.property === "padding")))
        const insert = declaration(property, updates[property], important)
        // A later padding shorthand would override an earlier longhand.
        if (existing && !existing.hasComment && (!shorthand || shorthand.node.from < existing.node.from)) {
            changes.push({ from: existing.node.from, to: existing.node.to, insert })
        } else additions.push(insert)
    }

    if (additions.length) {
        const lineStart = source.lastIndexOf("\n", close.from - 1) + 1
        const closingIndent = source.slice(lineStart, close.from)
        const inlineClose = Boolean(closingIndent.trim())
        const insertAt = inlineClose ? close.from : lineStart
        const previous = block.getChildren("Declaration").at(-1)
        const needsSemicolon = previous && source[previous.to] !== ";"
        if (needsSemicolon && previous.to < insertAt) changes.push({ from: previous.to, insert: ";" })
        changes.push({
            from: insertAt,
            insert: (inlineClose ? (needsSemicolon && previous.to === insertAt ? ";\n" : "\n") : "")
                + additions.map(text => "    " + text + ";\n").join(""),
        })
    }
    return changes
}
