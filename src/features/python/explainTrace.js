import { loopStep } from "./traceLoops.js"

function frameLabel(step) {
    return step.stack[0]?.name ?? "Python"
}

export function formatTrackedValue(value, quoteStrings = false) {
    if (value.type === "str") {
        if (!quoteStrings) return value.display ?? value.text
        return value.display !== undefined && !value.display.includes("\\") && !value.text.endsWith("…")
            ? JSON.stringify(value.display) : value.text
    }
    const collection = collectionParts(value, quoteStrings)
    if (!collection) return value.text
    const { opening, entries, closing } = collection
    return opening + entries.join(", ") + closing
}

const pythonTypeNames = {
    int: "integer", float: "floating-point number", complex: "complex number", bool: "Boolean",
    str: "string", list: "list", tuple: "tuple", dict: "dictionary", set: "set",
    frozenset: "frozen set", range: "range", deque: "deque", NoneType: "NoneType value",
    bytes: "bytes object", bytearray: "bytearray object",
}

export function pythonTypeName(value) {
    return Object.hasOwn(pythonTypeNames, value.type) ? pythonTypeNames[value.type] : `${value.type} object`
}

export function uniformItemType(value) {
    if (!value.items?.length || value.items.length !== value.size) return null
    const [first] = value.items
    if (!value.items.every(item => item.type === first.type)) return null
    const name = pythonTypeName(first)
    const plural = first.type === "dict" ? "dictionaries" : `${name}s`
    return { name, plural }
}

export function collectionParts(value, quoteStrings = false) {
    if (!value.items) return null
    const entries = value.items.map(item => {
        const text = formatTrackedValue(item, quoteStrings)
        return value.type === "dict" ? `${quoteStrings ? item.label : item.label.replace(/^(["'])(.*)\1$/, "$2")}: ${text}` : text
    })
    const omitted = Math.max(0, (value.size ?? value.items.length) - value.items.length)
    if (omitted > 0) entries.push("…")
    if (["dict", "set", "frozenset"].includes(value.type)) {
        if (value.type !== "dict" && !entries.length) return { opening: "Empty set", entries, closing: "", omitted }
        return { opening: "{", entries, closing: "}", omitted }
    }
    if (value.type === "tuple") return { opening: "(", entries, closing: entries.length === 1 ? ",)" : ")", omitted }
    return { opening: "[", entries, closing: "]", omitted }
}

const methodDescriptions = {
    list: {
        append: ["Add to the end of the list", "adds one item to the end of the list"],
        extend: ["Add items to the end of the list", "adds each item from the input to the end of the list"],
        insert: ["Insert an item into the list", "puts an item at the position given in the call"],
        pop: ["Take an item out of the list", "removes an item and gives it back, using the last item if no position is given"],
        remove: ["Remove a matching item", "finds and removes the first item that matches the input"],
        copy: ["Copy the list", "creates a separate list with the same items"],
        sort: ["Sort the list", "reorders the items in this list"],
        reverse: ["Reverse the list", "reverses the order of the items in this list"],
    },
    deque: {
        append: ["Add to the back of the queue", "puts one item at the back of the queue"],
        appendleft: ["Add to the front of the queue", "puts one item at the front of the queue"],
        popleft: ["Take from the front of the queue", "removes the first item and gives it back"],
        pop: ["Take from the back of the queue", "removes the last item and gives it back"],
    },
    set: {
        add: ["Add an item to the set", "keeps one copy of the item in the set"],
        remove: ["Remove an item from the set", "removes the given item from the set"],
    },
    dict: {
        get: ["Look up a dictionary key", "looks for a key and gives back its value, or uses the fallback if the key is missing"],
        pop: ["Remove a dictionary entry", "removes a key and gives back the value it held"],
    },
}

function methodOperation(step, statement) {
    if (!statement?.method || !statement.receiver) return null
    const variables = step.stack[0]?.variables
    const receiver = variables?.find(variable => variable.name === statement.receiver)?.value
    const methods = receiver?.items && Object.hasOwn(methodDescriptions, receiver.type) ? methodDescriptions[receiver.type] : null
    const description = methods && Object.hasOwn(methods, statement.method) ? methods[statement.method] : null
    if (!description) return null
    const argument = variables?.find(variable => variable.name === statement.argumentName)?.value ?? statement.argumentValue
    return { description, receiver, argument }
}

const updateTitles = {
    Add: "Add to",
    Sub: "Subtract from",
    Mult: "Multiply",
    Div: "Divide",
    FloorDiv: "Floor-divide",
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
        default: {
            const operation = methodOperation(step, statement)
            if (operation) return operation.description[0]
            switch (statement?.kind) {
                case "Assign":
                case "AnnAssign": return statement.writeTo ? `Update an item in ${statement.writeTo}`
                    : statement.names?.length ? `Set ${statement.names.join(", ")}` : "Store a value"
                case "AugAssign": {
                    const verb = Object.hasOwn(updateTitles, statement.operator) ? updateTitles[statement.operator] : "Update"
                    return statement.names?.length ? `${verb} ${statement.names.join(", ")}` : "Update a value"
                }
                case "For": return "For loop"
                case "While": return "While loop"
                case "If": return "Check a condition"
                case "Print": return "Print a value"
                case "Return": return "Prepare a return value"
                case "FunctionDef":
                case "AsyncFunctionDef": return `Define ${statement.name}()`
                case "Import":
                case "ImportFrom": return "Bring in code to reuse"
                case "ClassDef": return "Define a class"
                case "Delete": return "Remove a name or item"
                case "Break": return "Leave the loop"
                case "Continue": return "Go to the next loop pass"
                case "Try": return "Try code that might raise an error"
                case "ExceptHandler": return statement.exceptionType ? `Handle ${statement.exceptionType}` : "Handle the error"
                case "Raise": return "Signal an error"
                case "Pass": return "Leave this block empty"
                default: return statement?.method ? `Call .${statement.method}()`
                    : statement?.callName ? `Call ${statement.callName}()` : "Evaluate the statement"
            }
        }
    }
}

export function describeTraceStep(trace, index, hideIndex = false) {
    const step = trace.steps[index]
    const statement = trace.statements[step.line]
    if (step.event === "line" && statement?.kind === "For") {
        const { current, exhausted, loops } = loopStep(trace, index)
        const nested = loops?.some(loop => loop.line !== step.line && step.line >= loop.body[0] && step.line <= loop.body[1])
        const title = nested ? "Nested for loop" : "For loop"
        if (hideIndex) return title
        if (exhausted) return nested ? "End nested for loop" : "End for loop"
        if (!current) return title
        const label = current.pass === 0 ? (nested ? "Start nested for loop" : "Start for loop") : title
        const position = current.index != null ? ` · Index ${current.index}` : ""
        return `${label}${position}`
    }
    if (!hideIndex && step.event === "line" && statement?.kind === "While" && conditionStep(trace, index) === false) {
        return "End while loop"
    }
    const title = describeStep(step, statement)
    const names = statement?.names
    if (step.event === "line" && ["Assign", "AnnAssign"].includes(statement?.kind)
        && names?.length && title === `Set ${names.join(", ")}`) {
        const changes = lineOutcome(trace, index)?.changes
        const assigned = names.map(name => changes?.find(change => change.name === name))
        if (assigned.every(change => change?.after && !change.before)) return `Create ${names.join(", ")}`
        if (assigned.every(change => change?.after && change.before)) return `Update ${names.join(", ")}`
    }
    return title
}

function nextInScope(trace, index) {
    const id = trace.steps[index].stack[0]?.id
    return trace.steps.findIndex((candidate, position) =>
        position > index && candidate.stack[0]?.id === id
        && (["line", "return", "exception"].includes(candidate.event) || (candidate.event === "finish" && !trace.entry?.trim())),
    )
}

export function lineOutcome(trace, index) {
    const step = trace.steps[index]
    if (step.event !== "line" || !step.stack[0]) return null
    const later = trace.steps[nextInScope(trace, index)]
    if (!later || later.event === "exception" || later.unwinding) return null

    const before = new Map(step.stack[0].variables.map(({ name, value }) => [name, value]))
    const after = new Map(later.stack[0].variables.map(({ name, value }) => [name, value]))
    const names = new Set([...before.keys(), ...after.keys()])
    const changes = [...names].filter(name => JSON.stringify(before.get(name)) !== JSON.stringify(after.get(name)))
        .map(name => ({ name, before: before.get(name), after: after.get(name) }))
    const output = later.output?.startsWith(step.output ?? "") ? later.output.slice((step.output ?? "").length) : ""
    return { changes, output }
}

const errorHints = {
    AttributeError: "Look at the type of the value before the dot. Check that this type has the attribute or method you named.",
    IndexError: "Check the index and the collection length. For example, a list of three items has forward indices 0, 1, and 2.",
    IndentationError: "Check the spaces at the start of this line. Lines in the same block should start at the same indentation.",
    KeyError: "Check which keys are in the dictionary and compare them with the key you looked up.",
    NameError: "Check the spelling and see whether Python has assigned this name in a scope this line can access.",
    SyntaxError: "Check the marked line and the line just above it for missing colons, matching brackets, or quotes.",
    TypeError: "Check the value types on this line and what the operation expects. For a function call, also check the number of arguments.",
    ZeroDivisionError: "Look at the number on the right of the division operator. Add a check for zero before dividing.",
}

export function errorHint(step) {
    const name = step.detail?.split(":")[0]
    return Object.hasOwn(errorHints, name) ? errorHints[name] : undefined
}

export function explainFunctionDefinition(statement, callFrame) {
    const parameters = statement.parameters ?? callFrame?.variables.filter(variable => variable.parameter).map(variable => variable.name)
    const names = new Intl.ListFormat("en", { type: "conjunction" }).format(parameters ?? [])
    const purpose = "A parameter is a variable the function’s instructions can use to access the object it receives."
    const inputs = parameters?.length === 1
        ? `${names} is the function’s parameter. It is defined inside the parentheses and names the input the function expects. ${purpose}`
        : parameters?.length
            ? `${names} are the function’s parameters. They are defined inside the parentheses and name the inputs the function expects. ${purpose}`
            : parameters ? "The parentheses are empty because this function has no parameters."
                : `Names inside the parentheses are called parameters. ${purpose}`
    return `This line defines the function ${statement.name}. The colon (:) marks the end of the definition line. The indented lines below are the instructions that run when the function is called.\n\n${inputs}`
}

export function conditionStep(trace, index) {
    const step = trace.steps[index]
    const statement = trace.statements[step.line]
    if (step.event !== "line" || !["If", "While"].includes(statement?.kind)) return null
    const next = trace.steps[nextInScope(trace, index)]
    const [start, end] = statement.body ?? []
    if (next?.event !== "line" || !(start > step.line) || (next.line >= step.line && next.line <= statement.headerEnd)) return null
    return next.line >= start && next.line <= end
}

export function arithmeticStep(trace, index) {
    const step = trace.steps[index]
    const statement = trace.statements[step.line]
    if (step.event !== "line" || statement?.kind !== "AugAssign" || statement.method || statement.callName
        || !["Add", "Sub"].includes(statement.operator)) return null
    const [name] = statement.names ?? []
    if (!name) return null
    const later = trace.steps[nextInScope(trace, index)]
    if (!later || later.event === "exception" || later.unwinding) return null
    const currentValue = name => step.stack[0]?.variables.find(variable => variable.name === name)?.value
    const before = currentValue(name)
    const after = later.stack[0]?.variables.find(variable => variable.name === name)?.value
    let argument = statement.argumentName
    let operand = argument ? currentValue(argument) : statement.argumentValue
    if (statement.readIndex) {
        const collection = currentValue(statement.readFrom)
        const indexValue = currentValue(statement.readIndex)
        const index = indexValue?.type === "int" ? Number(indexValue.text) : NaN
        if (["list", "tuple"].includes(collection?.type) && Number.isSafeInteger(index)) {
            operand = collection.items?.[index < 0 ? index + collection.size : index]
            argument = `${statement.readFrom}[${statement.readIndex}]`
        }
    }
    if (![before, operand, after].every(value => ["int", "float"].includes(value?.type))) return null
    return { name, before, after, operand, argument, subtract: statement.operator === "Sub" }
}

function explainLoop({ current, exhausted, loops }, targets = []) {
    if (exhausted) {
        const source = typeof exhausted === "string" ? ` in ${exhausted}` : ""
        const nested = loops.at(-1)?.nested
        const title = nested ? "Nested loop" : "Loop"
        const label = nested ? "nested loop" : "loop"
        const binding = targets.length > 1 ? "the loop variables receive its values"
            : `${targets[0] ?? "the loop variable"} references it`
        return `${title} complete. There are no more items${source}.\n\nThe ${nested ? "nested " : ""}for loop returns to its opening line to check for another item. If there is one, ${binding} and the indented instructions run again. If there are no more items, the ${label} ends and Python moves to the next line outside the ${label}.`
    }
    if (!current) return null
    const { name, index, pass, bindings } = current
    const outer = loops.at(-2)
    const bindingNames = bindings.map(binding => binding.name).join(" and ")
    const next = index == null ? "item" : "index"
    const source = name ? ` in ${name}` : ""
    if (pass !== 0) {
        const names = bindingNames || "the loop variable"
        const item = index == null ? "the next item" : "the item at the next index"
        const update = bindings.length > 1 ? `updates ${names} with values from ${item}`
            : `updates ${names} to reference ${item}`
        const values = bindings.length > 1 ? "values" : "value"
        return `Pass complete. Move on to the next item${source}.\n\nThe ${outer ? "nested " : ""}for loop returns to its opening line and ${update}. The indented instructions then run again with the updated ${values}.`
    }

    const binding = bindings.length > 1 ? ` and split each item into values for ${bindingNames}`
        : bindingNames ? ` and give the current item the name ${bindingNames}` : ""
    const action = `Go through the items${source} one at a time${binding}.`
    const plainAction = name && bindings.length === 1
        ? `Go through ${name} one item at a time and call the current item ${bindingNames}.`
        : action
    const target = bindings.length === 1
        ? `Next comes the loop variable, ${bindingNames}, which references the current item on each pass.`
        : "Next come the loop variables, which receive values from the current item on each pass."
    const input = name ? `This is followed by the in keyword and the object to loop through, ${name}.`
        : "This is followed by the in keyword and the code that tells Python what to loop through."
    const opening = outer ? "A for loop inside another loop is a nested loop. It uses the same syntax, starting with the for keyword."
        : "The for keyword tells Python to start a loop."
    const syntax = `${opening} ${target} ${input} The colon (:) marks the end of the opening line.`
    const item = bindings.length === 1 ? bindingNames : "item"
    const first = index != null ? "The loop begins at the first position, called index 0. " : ""
    const repeat = `${first}The indented instructions run for the current ${item}, and then the loop moves to the next ${next}. It repeats this process until there are no more items${source}.`
    if (!outer) return `${plainAction}\n\n${syntax}\n\n${repeat}`

    const parentSource = outer.name ? ` in ${outer.name}` : ""
    const context = `For each item${parentSource}, ${plainAction[0].toLowerCase()}${plainAction.slice(1)}`
    const start = index != null ? "at index 0" : "from the beginning"
    const nested = `For each item${parentSource}, the nested loop starts ${start}${source}. The indented instructions run for the current ${item}, then the inner loop moves to the next ${next}. When the nested loop finishes, the outer loop can move to its next item${parentSource}.`
    return `${context}\n\n${syntax}\n\n${nested}`
}

function sameObject(first, second) {
    return Boolean(first?.memoryId && first.memoryId === second?.memoryId)
}

function sharedAssignment(step, statement, outcome) {
    const source = statement?.assignedFrom
    if (!source || statement.names?.length !== 1) return null
    const [name] = statement.names
    const change = outcome?.changes.find(change => change.name === name)
    const original = step.stack[0]?.variables.find(variable => variable.name === source)
    if (!sameObject(original?.value, change?.after)) return null
    return { original: source, name, value: change.after, created: !change.before }
}

function isAssignment(statement) {
    return ["Assign", "AnnAssign"].includes(statement?.kind)
}

function createdAssignments(statement, outcome) {
    if (!isAssignment(statement)) return []
    return outcome?.changes.filter(change => !change.before && change.after && statement.names?.includes(change.name)) ?? []
}

const newAssignmentSyntax = "Variables are created using the assignment operator =. "
    + "The name goes on the left, and the value or expression goes on the right. "
    + "Python works out the right side, then uses the variable name to reference the resulting object in memory. "
    + "Variable names usually use snake_case, with lowercase words separated by underscores."

const updateOperators = {
    Add: ["+=", "adds the value on the right to the current value on the left"],
    Sub: ["-=", "subtracts the value on the right from the current value on the left"],
    Mult: ["*=", "multiplies the current value on the left by the value on the right"],
    Div: ["/=", "divides the current value on the left by the value on the right"],
    FloorDiv: ["//=", "divides the current value on the left by the value on the right and rounds down"],
    Mod: ["%=", "divides the current value on the left by the value on the right and keeps the remainder"],
    Pow: ["**=", "raises the current value on the left to the power on the right"],
    BitAnd: ["&=", "keeps the bits set in both values, or keeps the items that are in both sets"],
    BitOr: ["|=", "keeps the bits set in either value, or combines the entries of two collections that support this operator"],
    BitXor: ["^=", "keeps the bits set in exactly one value, or keeps the items that appear in exactly one set"],
    LShift: ["<<=", "shifts the bits of the current value to the left by the number on the right"],
    RShift: [">>=", "shifts the bits of the current value to the right by the number on the right"],
    MatMult: ["@=", "multiplies the matrices on the left and right"],
}

function assignmentSyntax(step, statement, created, outcome) {
    if (step.event !== "line") return null
    if (statement?.kind === "AugAssign") {
        const operator = Object.hasOwn(updateOperators, statement.operator) ? updateOperators[statement.operator] : null
        if (!operator) return "This update uses the current value on the left and the value on the right, then stores the result back in the same place."
        const [symbol, action] = operator
        return `The ${symbol} operator ${action}, then stores the result back in the same place.`
    }
    const paragraphs = []
    if (isAssignment(statement)) {
        if (statement.writeTo) {
            paragraphs.push("The brackets are part of the assignment target on the left of =. They select the entry to update inside the existing collection.")
        } else if (created.length && created.length === statement.names?.length) {
            paragraphs.push(newAssignmentSyntax)
        } else if (created.length) {
            paragraphs.push("Python works out the result on the right of = and assigns its values to the names on the left. A new name starts referring to its assigned object. An existing name gets reassigned.")
        } else if (statement.names?.length && outcome) {
            paragraphs.push("In an assignment with =, Python works out the value or expression on the right first. The existing name on the left then refers to the resulting object in memory.")
        }
    }
    if (statement?.method && outcome?.changes.some(({ name, before, after }) => name === statement.receiver
        && before?.objectId && before.objectId === after?.objectId)) {
        paragraphs.push(`The dot selects a method on the object ${statement.receiver} refers to, and the parentheses call it. The method changes that existing object, so any other name referring to it sees the change too.`)
    }
    return paragraphs.join("\n\n")
}

function createVariable(name, value) {
    return `Assign ${value} to a new variable named ${name}.`
}

export function printDetails(step, statement) {
    if (step.event !== "line" || statement?.kind !== "Print") return null
    const names = new Set(statement.printNames ?? [])
    const variables = [...names].map(name => step.stack[0]?.variables.find(variable => variable.name === name)).filter(Boolean)
    return { label: statement.printLabel && formatTrackedValue(statement.printLabel, true), variables }
}

export function resultOfStep(step) {
    return (step.event === "finish" || (step.event === "return" && !step.unwinding)) ? step.result : null
}

function calculationResult({ name, before, operand, after, argument, subtract }) {
    const action = subtract ? "Subtracting" : "Adding"
    if (before.type === "int" && after.type === "int") {
        const input = argument ? `${argument} (${operand.text})` : operand.text
        const operator = subtract ? "-" : "+"
        return `Current ${name} (${before.text}) ${operator} ${input} = updated ${name} (${after.text}).`
    }
    return `${name} is currently ${before.text}. ${action} ${operand.text} brings ${name} to ${after.text}.`
}

function sharedIntegerNote(step, name, value, updates, preferredName) {
    if (value.type !== "int") return null
    const matches = step.stack[0]?.variables.filter(variable => variable.name !== name
        && sameObject(value, variable.value) && !updates.some(change => change.name === variable.name)) ?? []
    const match = matches.find(variable => variable.name === preferredName) ?? matches[0]
    return match ? `${match.name} already references the integer ${value.text}. Python reuses that object in memory, and ${name} now references it too.` : null
}

function updateResult({ name, before, after }, sharedNote) {
    const current = formatTrackedValue(before, true)
    const updated = formatTrackedValue(after, true)
    if (sameObject(before, after)) {
        return `${name} still references the same ${pythonTypeName(after)} in memory. Its contents change from ${current} to ${updated}.`
    }
    if (sharedNote) return `${name} currently references ${current}. ${sharedNote}`
    if (current === updated && before.memoryId && after.memoryId) {
        return `${name} currently references ${current}. It now references a different object with the same displayed value, ${updated}.`
    }
    return `${name} currently references ${current}. ${referenceNote(name, after)}`
}

function referenceNote(name, value, { sourceName } = {}) {
    const location = sourceName ? `already in ${sourceName}` : "in memory"
    return `${name} now references the ${pythonTypeName(value)} ${formatTrackedValue(value, true)} ${location}.`
}

function loopPickNote({ index, pass, bindings, nested }) {
    const ordinal = ["first", "second", "third", "fourth"][pass]
    const item = ordinal ? `the ${ordinal} item` : "the next item"
    const [binding] = bindings
    if (index == null) return `The loop picks ${item}.`
    if (bindings.length === 1) {
        const selection = `${item} is ${formatTrackedValue(binding.value, true)}`
        if (pass === 0) return `At index ${index}, ${selection}.`
        return nested ? `Moves to index ${index}, where ${selection}.` : `Moving to index ${index}, ${selection}.`
    }
    return `The loop picks ${item} at index ${index}.`
}

export function stepImplications(trace, index, loop, detail, outcome) {
    const step = trace.steps[index]
    const statement = trace.statements[step.line]
    const updates = outcome?.changes.filter(({ before, after }) => before && after
        && !["function", "type", "module"].includes(after.type)) ?? []
    const shared = sharedAssignment(step, statement, outcome)
    const explainUpdate = change => updateResult(change, change.name === shared?.name ? null
        : sharedIntegerNote(step, change.name, change.after, updates))
    const updateNotes = updates.map(explainUpdate)
    if (shared) {
        const { original, name, value, created } = shared
        const type = pythonTypeName(value)
        return [
            ...updateNotes,
            `${name} and ${original} now reference the same ${type} in memory, ${formatTrackedValue(value, true)}.`,
            ...(created && value.objectId ? [
                value.type === "list" ? "Lists are mutable, so edits to the shared list are visible through both variables."
                    : `As long as both variables reference the same ${type}, edits to its contents through either name are visible through both.`,
                `If either variable is assigned a different object, the other still references the original ${type}.`,
            ] : []),
        ]
    }

    const result = resultOfStep(step)
    if (result) {
        const value = formatTrackedValue(result, true)
        return [statement?.returnName && !result.items
            ? `${statement.returnName} references the ${pythonTypeName(result)} ${value}. The function returns ${value}.`
            : `The function returns ${value}.`]
    }
    if (step.event === "call") {
        const parameters = step.stack[0]?.variables.filter(variable => variable.parameter) ?? []
        return parameters.length ? parameters.map(({ name, value }) =>
            `${name} references the ${pythonTypeName(value)} ${formatTrackedValue(value, true)} for this call.`)
            : ["This call starts without any parameters to fill in."]
    }
    if (step.event === "exception") return [`Python raised ${step.detail} while running line ${step.line}.`]
    if (step.event === "error") return step.detail ? [step.detail] : []
    if (step.event === "finish" && step.output) return [`The terminal displays ${step.output.trimEnd()}.`]
    if (step.event !== "line") return []
    const later = trace.steps[nextInScope(trace, index)]
    if (later?.event === "exception") return [`This line raises ${later.detail}.`]
    if (statement?.kind === "Return" && later?.event === "return" && resultOfStep(later)) {
        return [`The return value is ${formatTrackedValue(later.result, true)}.`]
    }
    if (statement?.kind === "Try" && later?.event === "line") return [`Execution enters the try block on line ${later.line}.`]
    if (statement?.kind === "ExceptHandler" && later?.event === "line") {
        return [`The ${statement.exceptionType ?? "exception"} handler runs its indented code starting on line ${later.line}.`]
    }
    if (loop?.exhausted) {
        const outer = loop.loops.find(item => item.line === loop.nextLine)
        const subject = step.stack[0]?.id ? "The function" : "Python"
        const { exhausted, passes } = loop
        const source = typeof exhausted === "string" ? ` in ${exhausted}` : ""
        const nested = loop.loops.at(-1)?.nested
        const label = nested ? "nested loop" : "loop"
        const count = passes === 0 ? `There were no items to go through${source}.`
            : passes === 1 ? `The ${label} went through the only item${source}.`
                : `The ${label} went through all ${passes} items${source}.`
        const next = outer
            ? `${subject} returns to the outer loop on line ${loop.nextLine} to check for the next item${outer.name ? ` in ${outer.name}` : ""}.`
            : `${subject} moves to the next line outside the ${label}, line ${loop.nextLine}.`
        return [count, next]
    }

    const condition = conditionStep(trace, index)
    if (condition !== null) {
        const outcomeNote = condition ? "The condition is true, so the indented lines run."
            : statement.kind === "While" ? "The condition is false, so the loop ends."
                : "The condition is false, so the indented lines are skipped."
        return [detail?.what ?? outcomeNote, ...updateNotes, detail?.why].filter(Boolean)
    }

    const calculation = arithmeticStep(trace, index)
    if (calculation) {
        const { name, argument, before, after } = calculation
        const preferredName = argument === statement.argumentName ? argument : undefined
        return [
            calculationResult(calculation),
            ...updates.filter(change => change.name !== name).map(explainUpdate),
            sameObject(before, after)
                ? `${name} still references the same ${pythonTypeName(after)} object, ${after.text}.`
                : sharedIntegerNote(step, name, after, updates, preferredName) ?? referenceNote(name, after),
        ]
    }

    if (printDetails(step, statement) && outcome?.output) {
        return [outcome.output === "\n" ? "The terminal displays a blank line." : `The terminal displays ${outcome.output.trimEnd()}.`, ...updateNotes]
    }
    if (statement?.method === "copy") {
        const receiver = methodOperation(step, statement)?.receiver
        const assigned = outcome?.changes.find(change => change.after?.type === "list" && statement.names?.includes(change.name))
        if (receiver?.type === "list" && assigned && assigned.name !== statement.receiver
            && receiver.memoryId && assigned.after.memoryId && !sameObject(receiver, assigned.after)) {
            return [
                `${statement.receiver} and ${assigned.name} both contain ${formatTrackedValue(receiver, true)}. Their different memory addresses show they are separate lists.`,
                "Adding, removing, or replacing an item in either list leaves the other list's contents as they were.",
                "The two lists start out holding references to the same items. If one item is itself a list, editing that inner list is visible through both copies. This is called a shallow copy.",
                ...updateNotes,
            ]
        }
    }

    if (step.event === "line" && statement?.method === "append") {
        const argument = methodOperation(step, statement)?.argument
        const receiverChange = updates.find(change => change.name === statement.receiver)
        const updated = receiverChange?.after
        const aliases = updated?.objectId && updates.filter(change => change.name !== statement.receiver
            && change.before.objectId === receiverChange.before.objectId && change.after.objectId === updated.objectId)
            .map(change => change.name)
        if (updated?.type === "list" && argument && aliases?.length) {
            const prefix = statement.argumentName
                ? `${statement.argumentName} references ${formatTrackedValue(argument, true)}. It`
                : formatTrackedValue(argument, true)
            return [
                `${prefix} gets added to the end of the list that ${[...aliases, statement.receiver].join(" and ")} ${aliases.length === 1 ? "both reference" : "reference"} in memory.`,
                `The list currently contains ${formatTrackedValue(receiverChange.before, true)}. It updates to ${formatTrackedValue(updated, true)}.`,
                ...updates.filter(change => change.name !== statement.receiver && !aliases.includes(change.name)).map(explainUpdate),
            ]
        }
    }

    const creationNotes = createdAssignments(statement, outcome).map(({ name, after }) =>
        referenceNote(name, after))
    const unchanged = outcome && later?.stack[0]?.variables.filter(({ name, value }) =>
        (statement?.names?.includes(name) || name === statement?.writeTo || name === statement?.receiver)
        && !outcome.changes.some(change => change.name === name) && !["function", "module", "type"].includes(value.type))
    const unchangedNotes = unchanged?.map(({ name, value }) =>
        `${name} still references the ${pythonTypeName(value)} ${formatTrackedValue(value, true)} after this line.`) ?? []
    const operation = methodOperation(step, statement)
    if (operation) {
        const input = operation.argument && (statement.argumentName
            ? `${statement.argumentName} holds ${formatTrackedValue(operation.argument, true)}.`
            : `The argument is ${formatTrackedValue(operation.argument, true)}.`)
        return [
            input,
            ...updateNotes,
            ...creationNotes,
            ...unchangedNotes,
        ].filter(Boolean)
    }
    if (creationNotes.length) {
        return [detail?.what, ...updateNotes, ...creationNotes, detail?.why].filter(Boolean)
    }

    const outer = loop?.loops?.at(-2)
    const current = loop?.current
    if (current) {
        const namedSource = step.stack[0]?.variables.find(({ name }) => name === current.name)?.value
        const directItem = current.index != null && current.bindings.length === 1
            && sameObject(namedSource, current.source)
        const references = current.bindings.map(({ name, value }) => {
            const before = step.stack[0]?.variables.find(variable => variable.name === name)?.value
            return sameObject(before, value)
                ? `${name} still references the same ${pythonTypeName(value)} object, ${formatTrackedValue(value, true)}.`
                : referenceNote(name, value, { sourceName: directItem ? current.name : undefined })
        })
        const count = current.pass === 0 && current.source?.type === "list" ? current.source.size : undefined
        const itemType = count === undefined ? null : uniformItemType(current.source)
        const itemLabel = count === 1 ? itemType?.name ?? "item" : itemType?.plural ?? "items"
        const listNote = count === undefined ? null
            : `${current.name} references a list of ${count} ${itemLabel}.`
        if (outer) {
            const parentSource = outer.name ? ` over ${outer.name}` : ""
            const innerSource = current.name ? ` in ${current.name}` : ""
            const startIndex = current.index == null ? "" : " at index 0"
            const transition = `For each item in the outer loop${parentSource}, the nested loop starts over${startIndex} and goes through every item${innerSource}.`
            const outerReferences = outer.bindings.flatMap(({ name }) => {
                const value = step.stack[0].variables.find(variable => variable.name === name)?.value
                return value ? [`${name} references ${formatTrackedValue(value, true)}`] : []
            })
            const position = outer.index == null ? `on item ${outer.pass + 1}` : `at index ${outer.index}`
            const outerNote = outerReferences.length
                ? `Currently ${position}, ${outerReferences.join(" and ")}.`
                : loopPickNote(outer)
            return [
                current.pass === 0 ? transition : null,
                listNote,
                { label: outer.name ? `Outer loop (${outer.name})` : "Outer loop", notes: [outerNote] },
                { label: current.name ? `Nested loop (${current.name})` : "Nested loop", notes: [loopPickNote(current), ...references] },
            ].filter(Boolean)
        }

        return [listNote, loopPickNote(current), ...references].filter(Boolean)
    }

    const removed = outcome?.changes.filter(({ before, after }) => before && !after && statement?.kind === "Delete") ?? []
    const output = outcome?.output && `The terminal displays ${outcome.output.trimEnd()}.`
    return [
        ...updateNotes, ...unchangedNotes,
        ...removed.map(({ name, before }) => `${name} no longer refers to ${formatTrackedValue(before, true)} in this scope.`),
        output, detail?.why,
    ].filter(Boolean)
}

export function explainStep(trace, index) {
    const step = trace.steps[index]
    const statement = trace.statements[step.line]
    const outcome = lineOutcome(trace, index)
    if (step.event === "line" && statement?.method === "copy" && methodOperation(step, statement)?.receiver.type === "list") {
        const assigned = outcome?.changes.find(change => change.after?.type === "list" && statement.names?.includes(change.name))
        if (assigned) {
            const { name, before } = assigned
            const { receiver } = statement
            const action = before ? `Create a copy of ${receiver} and assign it to ${name}.`
                : `Create a copy of ${receiver} and name it ${name}.`
            return `${action}\n\nPython evaluates ${receiver}.copy() first. The .copy() method creates a new list with the same items. Then = makes ${name} refer to the new list.`
        }
    }
    const created = createdAssignments(statement, outcome)
    const calculation = arithmeticStep(trace, index)
    const shared = created.length === 1 ? sharedAssignment(step, statement, outcome) : null
    const action = explainStepAction(trace, index, created, outcome, calculation, shared)
    const reference = shared?.created
        ? `When assigning a variable to another variable, Python looks up the object ${shared.original} references in memory and makes ${shared.name} reference the same object.`
        : null
    const listMutation = shared?.created && shared.value.type === "list"
        ? "Mutable types such as lists, dictionaries, and sets can be edited in place. If two variables reference the same object, both show the edit. Immutable types such as integers, strings, and tuples cannot be changed in place. Assigning a different value makes only that variable reference a different object, which may already exist in memory."
        : null
    const syntax = assignmentSyntax(step, statement, created, outcome)
    const target = statement?.kind === "AugAssign" && statement.names?.length === 1 ? statement.names[0] : null
    const integerChange = outcome?.changes.find(({ name, before, after }) =>
        name === target && before?.type === "int" && after?.type === "int")
    const integerUpdate = calculation?.before.type === "int" && calculation.after.type === "int" || integerChange
        ? `Integers are immutable, which means they cannot change in place. Instead, Python calculates the result and updates ${target} to reference that integer object in memory. Python can reuse an existing integer object for that result.`
        : null
    return [action, syntax, [reference, listMutation].filter(Boolean).join(" "), integerUpdate].filter(Boolean).join("\n\n")
}

function explainStepAction(trace, index, created, outcome, calculation, shared) {
    const step = trace.steps[index]
    const statement = trace.statements[step.line]
    const frame = step.stack[0]
    const detail = trace.lessonId === "binary-search" && lessonStepDetail(trace, index)
    if (detail?.what && !created.length && !["If", "While"].includes(statement?.kind)) return detail.what
    const loop = explainLoop(loopStep(trace, index), statement?.names)
    if (loop) return loop
    if (calculation) {
        const { name, operand, argument, subtract } = calculation
        const direction = subtract ? "from" : "to"
        const input = argument ? `the value of ${argument}` : operand.text
        return `${subtract ? "Subtract" : "Add"} ${input} ${direction} ${name}.`
    }
    if (step.event === "call") {
        return `Start a call to ${frame.name}.\n\nA function call gives its parameters values for this call and starts running the indented instructions.`
    }
    if (step.event === "return") {
        if (step.unwinding) return "An exception leaves this function, so Python looks for a handler in the caller."
        return returnExplanation(statement, step.result)
    }
    if (step.event === "exception") return "Pause the usual flow because a line raised an error.\n\nAn exception tells Python that the line could not finish normally. A matching except block can handle it."
    if (step.event === "error") return "Stop this run because an error was not handled.\n\nPython reports the error when it cannot continue running the script."
    if (step.event === "limit") return "The recorder stopped this run after 420 events. Try a smaller argument to see a complete run."
    if (step.event === "finish") {
        return step.result ? returnExplanation(statement, step.result)
            : "Python reached the end of the program. Review the output or step backward to see how the values changed."
    }
    const operation = methodOperation(step, statement)
    if (operation) {
        const { receiver, argument, description } = operation
        if (statement.method === "append" && receiver.type === "list" && argument && statement.argumentName) {
            return `Add the object ${statement.argumentName} references to the end of ${statement.receiver}.\n\nThe .append() method adds the item inside the parentheses to the end of a list. Deques and arrays from Python's array module also have an .append() method that adds an item to the end of the collection.`
        }
        if (created.length === 1) {
            return `${createVariable(created[0].name, `the value returned by .${statement.method}() on ${statement.receiver}`)}\n\nThe .${statement.method}() method ${description[1]}.`
        }
        return `${description[0]}.\n\nUse .${statement.method}() on ${statement.receiver}. This method ${description[1]}.`
    }
    switch (statement?.kind) {
        case "Assign":
        case "AnnAssign": {
            if (created.length && created.length === statement.names?.length) {
                if (created.length === 1) {
                    const [change] = created
                    if (shared) return shared.value.type === "list"
                        ? `Give the list ${shared.original} references a second name, ${shared.name}, making the list accessible through either name.`
                        : "Give the same value a second name."
                    if (statement.readFrom) {
                        const address = frame?.variables.find(variable => variable.name === statement.readFrom)?.value.type === "dict" ? "key" : "index"
                        return createVariable(change.name, `the value from ${statement.readFrom} at the ${address} inside the brackets`)
                    }
                    if (detail?.what) return createVariable(change.name, "the value calculated on the right side of =")
                    if (statement.callName) return createVariable(change.name, `the result of the expression that calls ${statement.callName}()`)
                    if (statement.method) return createVariable(change.name, `the result of the expression that uses .${statement.method}()`)
                    return createVariable(change.name, `the value ${formatTrackedValue(change.after, true)}`)
                }
                return created.map(({ name, after }) => createVariable(name, `the value ${formatTrackedValue(after, true)}`)).join(" ")
            }
            if (statement.writeTo) {
                const address = frame?.variables.find(variable => variable.name === statement.writeTo)?.value.type === "dict" ? "key" : "index"
                return `Use the ${address} inside the brackets to choose where to store the value in ${statement.writeTo}. The value on the right goes into that spot.`
            }
            if (statement.readFrom && statement.names?.length === 1) {
                const address = frame?.variables.find(variable => variable.name === statement.readFrom)?.value.type === "dict" ? "key" : "index"
                return `Read the value from ${statement.readFrom} using the ${address} inside the brackets and store it in ${statement.names[0]}.`
            }
            return statement.names?.length
                ? `Work out the value on the right of = and store it in ${statement.names.join(", ")}.`
                : "Work out the value on the right of = and store it in the place shown on the left."
        }
        case "AugAssign": {
            const [name] = statement.names ?? []
            if (name && statement.operator === "Mult") return `Multiply ${name} by the value on the right.`
            if (name && ["Div", "FloorDiv"].includes(statement.operator)) return `Divide ${name} by the value on the right.`
            if (name && statement.operator === "Mod") return `Divide ${name} by the value on the right and keep the remainder.`
            if (name && statement.operator === "Pow") return `Raise ${name} to the power on the right.`
            return `Use the current value${name ? ` of ${name}` : " on the left"} and the value on the right to work out the updated value.`
        }
        case "FunctionDef":
        case "AsyncFunctionDef": {
            const next = trace.steps[index + 1]
            const callFrame = next?.event === "call" && next.stack[0]?.name === statement.name ? next.stack[0] : null
            return explainFunctionDefinition(statement, callFrame)
        }
        case "Return": return `Send the result back to the code that called the function.\n\n${returnStatementExplanation} The code after return tells the function what value to send back.`
        case "Print": {
            const printed = printDetails(step, statement)
            const names = printed.variables.map(variable => variable.name)
            const labeled = printed.label && names.length === 1 && statement.printNames?.length === 1
            const type = labeled && printed.variables[0].value.type === "list" ? "list " : "value "
            const action = labeled
                ? `Print the label ${printed.label} followed by the ${type}${names[0]} references.`
                : "Print the values inside the parentheses."
            return `${action}\n\nThe print() function displays its arguments in the terminal. You can pass more than one argument to print() by putting a comma between them. By default, print() puts one space between their values.`
        }
        case "Delete": return "Remove the specified name or item.\n\nThe del statement removes a name from its scope or removes an entry when the target uses brackets."
        case "For": return "Check for another item.\n\nA for loop runs the indented lines for each item it receives."
        case "If": return "Check whether this condition is true.\n\nAn if statement runs the code it controls when the condition is true. If the condition is false, that code is skipped."
        case "While": return "Check whether the loop should run another pass.\n\nA while loop checks its condition before each pass. It runs the indented lines when the condition is true and ends when it is false."
        case "Try": return "Run the indented lines that follow.\n\nA try block lets a matching except block handle an exception raised by those lines."
        case "ExceptHandler": return `Handle ${statement.exceptionType ?? "the error"} from the try block.\n\nWhen an exception matches an except clause, Python runs the indented lines under that clause.`
        case "Import":
        case "ImportFrom": return "Bring in the named code so the lines below can use it.\n\nThe import statement makes code from a module available by name."
        case "Break": return "Stop this loop early.\n\nThe break statement exits the nearest loop and moves to the next line outside it."
        case "Continue": return "Skip the rest of this pass.\n\nThe continue statement goes back to the loop header so the loop can check whether to run again."
        case "Pass": return "Leave this part of the code empty.\n\nThe pass statement fills a spot where Python expects an instruction and lets execution continue."
        default:
            if (statement?.method) return `Python calls the .${statement.method}() method${statement.receiver ? ` on ${statement.receiver}` : ""}.`
            if (statement?.callName) return `Call ${statement.callName}().\n\nPython works out any arguments inside the parentheses before starting the call.`
            return "Python evaluates the highlighted code."
    }
}

export function changedNames(frame, previous) {
    const previousFrame = previous?.stack.find(candidate => candidate.id === frame.id)
    const values = new Map(previousFrame?.variables.map(variable => [variable.name, JSON.stringify(variable.value)]))
    return new Set(frame.variables.filter(variable => values.get(variable.name) !== JSON.stringify(variable.value)).map(variable => variable.name))
}

export function runningTotalGuide(trace, index) {
    if (trace.lessonId !== "running-total") return null
    const step = trace.steps[index]
    const kind = trace.statements[step.line]?.kind
    const frame = step.stack[0]
    if (frame?.name !== "running_total" || !["line", "call"].includes(step.event)) return null

    const values = Object.fromEntries(frame.variables.map(variable => [variable.name, variable.value]))
    const { numbers, number, total } = values
    const visits = trace.steps.slice(0, index).filter(earlier => earlier.event === "line"
        && earlier.stack[0]?.id === frame.id && trace.statements[earlier.line]?.kind === "For").length
    const hasPositions = ["list", "tuple"].includes(numbers?.type)
    const outcome = lineOutcome(trace, index)
    const next = trace.steps[index + 1]
    const nextKind = next?.event === "line" && next.stack[0]?.id === frame.id && trace.statements[next.line]?.kind
    const picked = kind === "For" && nextKind === "AugAssign"
    const item = picked ? next.stack[0].variables.find(variable => variable.name === "number")?.value : number
    const after = outcome && (outcome.changes.find(change => change.name === "total")?.after ?? total)
    const position = kind === "For" && picked ? visits : kind === "AugAssign" ? visits - 1 : null
    const active = hasPositions && position !== null && position >= 0 ? position : null

    return { numbers, total, item, after, active, kind, picked }
}

const returnStatementExplanation = "The return statement ends the function call and sends a value back to the code that called it."

function returnExplanation(statement, result) {
    if (!statement?.returnName || !result) return `Send the result back to the code that called the function.\n\n${returnStatementExplanation}`
    const action = result.type === "list" ? `Return the list that ${statement.returnName} references.`
        : `Send back the value of ${statement.returnName}.`
    return `${action}\n\n${returnStatementExplanation}`
}

export function lessonStepDetail(trace, index) {
    const step = trace.steps[index]
    const frame = step.stack[0]
    const kind = trace.statements[step.line]?.kind
    const running = runningTotalGuide(trace, index)
    if (running) {
        const why = {
            Assign: "The total needs a starting value. Starting at zero means nothing has been counted yet.",
            For: "The loop does the same job for each item. Indentation tells Python which instruction to repeat.",
            AugAssign: "Saving the new total lets the next pass start where this one left off.",
            Return: "The caller can save or use the answer because return sends the value out of the function.",
        }[kind]
        return why ? { why } : null
    }
    if (trace.lessonId !== "binary-search" || step.event !== "line" || frame?.name !== "binary_search") return null
    const values = Object.fromEntries(frame.variables.map(({ name, value }) => [name, value]))
    const statement = trace.statements[step.line]
    const line = trace.source.split("\n")[step.line - 1]?.trim()
    const getInt = name => values[name]?.type === "int" ? Number(values[name].text) : NaN
    const left = getInt("left")
    const right = getInt("right")
    const middle = getInt("middle")
    const numbers = values.numbers
    const target = values.target?.text
    const item = numbers?.items?.[middle]?.text
    let what
    let why
    if (line === "left = 0") {
        why = "left marks the first position we still need to search."
    } else if (line === "right = len(numbers) - 1") {
        what = "Count the items, then subtract 1 to get the last index."
        why = "Positions start at 0, so the last index is one less than the number of items."
    } else if (line === "while left <= right:" && Number.isFinite(left) && Number.isFinite(right)) {
        what = left <= right
            ? `The search range runs from index ${left} through ${right}. There is still at least one position to check.`
            : `The left edge (${left}) has passed the right edge (${right}). There are no positions left to check.`
        why = "The loop only repeats while at least one possible position remains."
    } else if (line === "middle = (left + right) // 2" && Number.isFinite(left) && Number.isFinite(right)) {
        what = "Add the two edges and divide by 2, rounding down, to find the middle index."
        why = "Looking in the middle lets us rule out one side of the search range after a comparison."
    } else if (statement?.kind === "If" && item !== undefined && target !== undefined) {
        const next = trace.steps[nextInScope(trace, index)]
        const entersBody = next?.event === "line" && next.line >= statement.body[0] && next.line <= statement.body[1]
        if (next?.event === "line") {
            what = line.includes("==")
                ? `Compare the value at index ${middle} (${item}) with the target (${target}). ${entersBody ? "They match, so return this index." : "They differ, so check which side might contain the target."}`
                : `Check if ${item} is smaller than ${target}. ${entersBody ? "It is, so keep the positions to the right." : "It is not, so keep the positions to the left."}`
            why = "The list must already be sorted from smallest to largest for this shortcut to work."
        }
    } else if (line === "left = middle + 1" || line === "right = middle - 1") {
        const rightSide = line.startsWith("left")
        what = `Move the ${rightSide ? "left" : "right"} edge one position ${rightSide ? "after" : "before"} the middle.`
        why = "The middle position was already checked. The new range leaves it out."
    } else if (line === "return -1") {
        what = "Send back -1. In this function, -1 means the target was never found."
        why = "The search range is empty, so there is no matching index to return."
    }
    return { what, why, search: numbers?.type === "list" ? { numbers, left, right, middle, target, kind, line } : null }
}

export function presentationSteps(trace) {
    const { steps, statements, entry } = trace
    const firstInstruction = steps.findIndex(step =>
        step.event !== "line" || !["Import", "ImportFrom"].includes(statements[step.line]?.kind))
    const definition = steps[firstInstruction]
    const statement = statements[definition?.line]
    const starting = definition?.event === "line" && ["FunctionDef", "AsyncFunctionDef"].includes(statement?.kind)
        && statement.name === entry
    const startingIndex = starting ? firstInstruction : 0
    const setupLines = steps.slice(0, startingIndex).map(step => step.line)
    const entryStep = steps[startingIndex + 1]
    const skipEntry = starting && entryStep?.event === "call" && entryStep.stack[0]?.name === entry
    const end = steps.length - 1
    const returned = steps[end - 1]
    const returnLine = steps[end - 2]
    const mergedReturn = steps[end].event === "finish" && steps[end].result && returned?.event === "return" && returned.stack[0]?.name === entry
        && returnLine?.event === "line" && returnLine.line === returned.line
        && returnLine.stack[0]?.id === returned.stack[0]?.id && statements[returned.line]?.kind === "Return"
    return {
        starting,
        setupLines,
        mergedReturn,
        indices: steps.map((_, index) => index).filter(index => index >= startingIndex
            && !(skipEntry && index === startingIndex + 1) && !(mergedReturn && (index === end - 1 || index === end - 2))),
    }
}
