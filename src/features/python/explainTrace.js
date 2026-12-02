function frameLabel(step) {
    return step.stack[0]?.name ?? "Python"
}

export function describeStep(step, statement) {
    const frame = frameLabel(step)
    switch (step.event) {
        case "call": return `Enter ${frame}()`
        case "return": return step.unwinding ? `Leave ${frame}() with an exception` : `Return from ${frame}()`
        case "exception": return `Raise ${step.detail}`
        case "finish": return "Finish the run"
        case "error": return "Stop with an error"
        case "limit": return "Stop at the trace limit"
        default:
            switch (statement?.kind) {
                case "Assign":
                case "AnnAssign": return "Store a value"
                case "AugAssign": return "Update a value"
                case "For": return "Check for the next item"
                case "While":
                case "If": return "Check a condition"
                case "Print": return "Print a value"
                case "Return": return "Prepare a return value"
                case "FunctionDef":
                case "AsyncFunctionDef": return `Define ${statement.name}()`
                default: return `Run line ${step.line}`
            }
    }
}

function nextChanges(trace, index, names) {
    const step = trace.steps[index]
    const frame = step.stack[0]
    const next = trace.steps[index + 1]
    if (!frame || next?.stack[0]?.id !== frame.id || next.event === "exception" || next.event === "error") return ""
    const changed = changedNames(next.stack[0], step)
    const values = next.stack[0].variables.filter(variable => changed.has(variable.name) && (!names?.length || names.includes(variable.name)))
    if (!values.length) return ""
    return ` After this line, ${values.slice(0, 3).map(variable => `${variable.name} = ${variable.value.text}`).join(", ")}.`
}

export function explainStep(trace, index) {
    const step = trace.steps[index]
    const statement = trace.statements[step.line]
    const frame = step.stack[0]
    const parameters = frame?.variables.filter(variable => variable.parameter) ?? []
    if (step.event === "call") {
        return parameters.length
            ? `Python starts this function with ${parameters.map(variable => `${variable.name} = ${variable.value.text}`).join(", ")}. These inputs are available inside this call.`
            : "Python starts a new function call and gives it its own local variables."
    }
    if (step.event === "return") {
        if (step.unwinding) return "An exception leaves this function, so Python looks for a handler in the caller."
        return `This call gives ${step.result?.text ?? "None"} back to whoever called it. Its local variables go away when the call ends.`
    }
    if (step.event === "exception") return `Python raised ${step.detail}. A matching exception handler may still recover from it.`
    if (step.event === "error") return step.detail
    if (step.event === "limit") return "The recorder stopped this run after 420 events. Try a smaller argument to see a complete run."
    if (step.event === "finish") return step.result
        ? `The selected function returned ${step.result.text}. A return value goes back to the caller. Printed text appears in Output.`
        : "Python reached the end of the program. Review the output or step backward to see how the values changed."
    if (statement?.body && frame) {
        const next = trace.steps.slice(index + 1).find(candidate =>
            candidate.stack[0]?.id === frame.id && ["line", "return", "exception"].includes(candidate.event),
        )
        if (next?.event === "line") {
            const [start, end] = statement.body
            const entersBody = next.line >= start && next.line <= end
            if (statement.kind === "For") return entersBody
                ? `Python found another item and will run the loop body at line ${next.line}.${nextChanges(trace, index)}`
                : `Python ran out of items and continues at line ${next.line}.`
            return entersBody
                ? `The condition is true, so Python enters the indented block at line ${next.line}.`
                : `The condition is false, so Python skips the block and continues at line ${next.line}.`
        }
    }
    switch (statement?.kind) {
        case "Assign":
        case "AnnAssign":
            return statement.names?.length
                ? `Python evaluates the expression on the right, then stores the result in ${statement.names.join(", ")}.${nextChanges(trace, index, statement.names)}`
                : "Python evaluates the expression and stores the result in the target."
        case "AugAssign": return `Python combines the current value${statement.names?.length ? ` of ${statement.names.join(", ")}` : ""} with the value on the right, then stores the result back in the same place.${nextChanges(trace, index, statement.names)}`
        case "FunctionDef":
        case "AsyncFunctionDef": return "Python gives this block a name so it can be called later. Defining the function does not run its body."
        case "Return": return "Python evaluates the expression after return. The next return step shows the value sent back to the caller."
        case "Print": return "Python evaluates the arguments and sends their text to Output. The next step shows what was printed."
        case "For": return "Python asks the iterable for another item before deciding whether to run the loop body."
        case "If":
        case "While": return "Python evaluates this condition before deciding whether to run the indented block."
        default: return "Python is about to execute the highlighted line. Advance a step to see any changes it made."
    }
}

export function changedNames(frame, previous) {
    const previousFrame = previous?.stack.find(candidate => candidate.id === frame.id)
    const values = new Map(previousFrame?.variables.map(variable => [variable.name, JSON.stringify(variable.value)]))
    return new Set(frame.variables.filter(variable => values.get(variable.name) !== JSON.stringify(variable.value)).map(variable => variable.name))
}
