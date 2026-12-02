export const sides = ["top", "right", "bottom", "left"]
const padding = sides.map(side => "padding-" + side)
const properties = [...sides.map(side => "margin-" + side), ...padding,
    ...sides.flatMap(side => ["border-" + side + "-width", "border-" + side + "-style"]), "width", "height"]

function declaration(property, value, important) {
    return `${property}: ${value}${important ? " !important" : ""}`
}

export function adjustmentRule(selector, draft, important = false) {
    const declarations = properties.filter(property => draft[property] !== undefined)
        .map(property => `    ${declaration(property, draft[property], important)};`)
    return `${selector} {\n${declarations.join("\n")}\n}`
}
