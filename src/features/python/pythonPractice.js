import { explainFunctionDefinition, lineOutcome } from "./explainTrace.js"

const numericLiteral = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i

export function canPredict(value) {
    if (!value) return false
    if (value.type === "int" || value.type === "float") return numericLiteral.test(value.text)
    if (value.type === "str") return !value.text.endsWith("…")
    if (["bool", "NoneType"].includes(value.type)) return true
    return ["list", "tuple"].includes(value.type) && value.items?.length === value.size
        && value.items.every(canPredict)
}

function literalText(value, quoteStrings) {
    if (value.type === "str") {
        const display = value.display ?? value.text.slice(1, -1)
        return quoteStrings || display.includes("\\") ? value.text : JSON.stringify(display)
    }
    if (!value.items) return value.text
    const items = value.items.map(item => literalText(item, quoteStrings))
    return value.type === "tuple" ? `(${items.join(",")}${items.length === 1 ? "," : ""})` : `[${items.join(",")}]`
}

function ignoreFormatting(text) {
    // The string alternatives are consumed whole. Only trim whitespace around
    // collection punctuation and accept a trailing comma in a list.
    return text.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|,\s*(?=\])|\s+/g,
        (match, offset) => {
            if (match.startsWith(",")) return ""
            if (!/^\s/.test(match)) return match
            const left = text[offset - 1]
            const right = text[offset + match.length]
            return ["[", "(", ","].includes(left) || ["]", ")", ","].includes(right) ? "" : " "
        })
}

export function matchesPrediction(guess, value) {
    if (!canPredict(value)) return false
    const text = guess.trim()
    if (value.type === "int") return /^[+-]?\d+$/.test(text) && BigInt(text) === BigInt(value.text)
    if (value.type === "float") return numericLiteral.test(text) && Number(text) === Number(value.text)
    if (value.type === "str" && text === value.display) return true
    if (value.type === "bool" || value.type === "NoneType") return text.toLowerCase() === value.text.toLowerCase()
    return [literalText(value, true), literalText(value, false)].some(candidate =>
        ignoreFormatting(candidate) === ignoreFormatting(text))
}

export function predictionForStep(trace, raw) {
    const step = trace.steps[raw]
    if (step.event === "finish" && canPredict(step.result)) {
        return { prompt: "What value does the function return?", value: step.result }
    }
    if (step.event !== "line") return null
    const statement = trace.statements[step.line]
    if (statement?.body?.[0] > step.line && (statement.headerEnd ?? step.line) === step.line) {
        const frame = step.stack[0]?.id
        const next = trace.steps.slice(raw + 1).find(candidate => candidate.stack[0]?.id === frame
            && ["line", "exception", "return"].includes(candidate.event))
        if (next?.event === "line") {
            const entered = next.line >= statement.body[0] && next.line <= statement.body[1]
            if (["If", "While"].includes(statement.kind)) {
                return {
                    prompt: "Does this condition evaluate to True or False?",
                    value: { type: "bool", text: entered ? "True" : "False" },
                }
            }
            if (statement.kind === "For" && entered) {
                const variable = next.stack[0].variables.find(variable =>
                    statement.names?.includes(variable.name) && canPredict(variable.value))
                if (variable) return {
                    prompt: `What value will ${variable.name} hold when the loop picks its next item?`,
                    value: variable.value,
                }
            }
        }
    }
    const changes = lineOutcome(trace, raw)?.changes ?? []
    const change = changes.find(item => item.name === statement?.receiver && canPredict(item.after))
        ?? changes.find(item => canPredict(item.after))
    if (!change) return null
    return {
        prompt: statement?.kind === "For"
            ? `What value will ${change.name} hold after the loop picks its next item?`
            : `What will ${change.name} be after this line runs?`,
        value: change.after,
    }
}

export function explainPracticeStep(step, statement) {
    if (step.event === "finish") return "A function call gives back the value reached by its return statement."
    if (step.event === "return") return "Python sends a value back to the code that called this function."
    if (step.event === "call") return "Python gives the inputs names inside the function, then starts its instructions."
    if (step.event !== "line") return "Follow the highlighted code to see what Python does next."
    switch (statement?.kind) {
        case "FunctionDef":
        case "AsyncFunctionDef": return explainFunctionDefinition(statement)
        case "For": return "The loop asks for the next item. If there is one, Python assigns it to the loop variable and runs the indented code."
        case "If":
        case "While": return "Python checks the condition. If it is true, Python runs the indented code."
        case "AugAssign":
            if (statement.operator === "Add") return "The += operator adds the value on the right to the current value on the left, then saves the result back under the same name."
            if (statement.operator === "Sub") return "The -= operator subtracts the value on the right from the current value on the left, then saves the result back under the same name."
            return "Start with the value on the left. Use the operator and the value on the right, then save the result back on the left."
        case "Assign":
        case "AnnAssign": return "Work out the value on the right of the equals sign, then store it under the name on the left."
        case "Return": return "The expression after return is the value this function gives back."
        case "Print": return "Python works out the values inside the parentheses, then writes them to Terminal output."
        default:
            if (statement?.method === "append") return "The value inside the parentheses is added as one item at the end of the list or queue."
            if (statement?.method) return "The name before the dot is the value the method acts on. The parentheses hold any inputs."
            return "Read the highlighted instruction and follow what it does to the values in this step."
    }
}
