export const sides = ["top", "right", "bottom", "left"]
const padding = sides.map(side => "padding-" + side)
const properties = [...sides.map(side => "margin-" + side), ...padding,
    ...sides.flatMap(side => ["border-" + side + "-width", "border-" + side + "-style"]), "width", "height"]

export function adjustmentDeclarations(draft) {
    return properties.filter(property => draft[property] !== undefined)
        .map(property => `${property}: ${draft[property]} !important;`).join("\n")
}
