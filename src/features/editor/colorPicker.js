// CSS named colors include aliases such as aqua/cyan and gray/grey.
const names = `aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato transparent turquoise violet wheat white whitesmoke yellow yellowgreen`.split(" ")
const namedColors = new Set(names)
export const cssColorNames = names
let namesByColor
let context

export function cssColor(value) {
    const text = value.trim().toLowerCase()
    if (!namedColors.has(text) && !/^(#[\da-f]{3,8}|(?:rgba?|hsla?)\([\d.%+\-,/\s]*(?:(?:deg|grad|rad|turn)[\d.%+\-,/\s]*)?\))$/.test(text)) return null
    if (!CSS.supports("color", text)) return null
    context ??= document.createElement("canvas").getContext("2d")
    if (!context) return null
    context.fillStyle = text
    const color = context.fillStyle
    if (color.startsWith("#")) return [1, 3, 5].map(offset => parseInt(color.slice(offset, offset + 2), 16)).concat(1)
    const rgba = /^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/.exec(color)
    if (!rgba) return null
    return [Number(rgba[1]), Number(rgba[2]), Number(rgba[3]), Number(rgba[4] ?? 1)]
}

export function colorCodes([red, green, blue, alpha]) {
    const alphaByte = Math.round(alpha * 255)
    const channels = alpha === 1 ? [red, green, blue] : [red, green, blue, alphaByte]
    const hex = "#" + channels.map(value => value.toString(16).padStart(2, "0")).join("")
    const rgb = alpha === 1 ? `rgb(${red} ${green} ${blue})` : `rgb(${red} ${green} ${blue} / ${alpha})`
    return { hex, rgb }
}

export function colorNames(color) {
    if (!namesByColor) {
        namesByColor = new Map()
        for (const name of names) {
            const color = cssColor(name)
            if (!color) continue
            const key = color.join(",")
            const matches = namesByColor.get(key) ?? []
            matches.push(name)
            namesByColor.set(key, matches)
        }
    }
    return namesByColor.get(color.join(",")) ?? []
}

export function wheelColor(x, y) {
    const saturation = Math.min(1, Math.hypot(x, y))
    const hue = (Math.atan2(x, -y) / Math.PI * 3 + 6) % 6
    const channel = offset => {
        const step = (hue + offset) % 6
        return Math.round(255 * (1 - saturation * Math.max(0, Math.min(step, 4 - step, 1))))
    }
    return [channel(5), channel(3), channel(1)]
}

export function wheelPoint([red, green, blue]) {
    const max = Math.max(red, green, blue)
    const delta = max - Math.min(red, green, blue)
    if (!delta) return [50, 50]
    const hue = max === red ? (green - blue) / delta : max === green ? 2 + (blue - red) / delta : 4 + (red - green) / delta
    const angle = hue * Math.PI / 3
    const radius = delta / max * 50
    return [50 + Math.sin(angle) * radius, 50 - Math.cos(angle) * radius]
}
