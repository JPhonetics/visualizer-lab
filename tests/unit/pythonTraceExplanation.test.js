import { expect, it } from "vitest"

import { changedNames, conditionStep, describeTraceStep, errorHint, explainStep, lineOutcome, stepImplications, uniformItemType } from "../../src/features/python/explainTrace.js"
import { lessonSource, matchingLesson, pythonLessons } from "../../src/features/python/lessons.js"

it.each(pythonLessons)("ends $id at the function call", lesson => {
    expect(lessonSource(lesson)).toBe(lesson.source.trimEnd() + "\n\n" + lesson.call)
    for (const scenario of lesson.scenarios ?? []) {
        expect(lessonSource(lesson, scenario.call).endsWith(scenario.call)).toBe(true)
    }
})

const frame = (total, id = 1) => ({
    id,
    name: "running_total",
    variables: [{ name: "total", value: { type: "int", text: String(total) } }],
})

it("names a shared item type only when every list item was recorded", () => {
    const integer = { type: "int" }
    const decimal = { type: "float" }
    expect(uniformItemType({ size: 2, items: [integer, integer] })).toEqual({ name: "integer", plural: "integers" })
    expect(uniformItemType({ size: 2, items: [integer, decimal] })).toBeNull()
    expect(uniformItemType({ size: 3, items: [integer, integer] })).toBeNull()
    expect(uniformItemType({ size: 0, items: [] })).toBeNull()
})

it("explains variable creation before the value returned by a call", () => {
    const trace = {
        steps: [
            { event: "line", line: 2, stack: [{ ...frame(0), variables: [] }] },
            { event: "line", line: 3, stack: [frame(8)] },
        ],
        statements: { 2: { kind: "Assign", names: ["total"], callName: "sum" } },
    }
    const [action, syntax] = explainStep(trace, 0).split("\n\n")
    expect(action).toBe("Assign the result of the expression that calls sum() to a new variable named total.")
    expect(syntax).toContain("Variables are created using the assignment operator =.")
    expect(syntax).toContain("reference the resulting object in memory")
    expect(syntax).toContain("snake_case, with lowercase words separated by underscores")
    expect(stepImplications(trace, 0, null, null, lineOutcome(trace, 0))).toEqual(["total now references the integer 8 in memory."])
})

it.each([
    [{ type: "int", text: "0" }, "integer 0"],
    [{ type: "str", text: "'tea'", display: "tea" }, 'string "tea"'],
    [{ type: "list", text: "0 items", size: 0, items: [] }, "list []"],
    [{ type: "bool", text: "True" }, "Boolean True"],
    [{ type: "float", text: "2.5" }, "floating-point number 2.5"],
    [{ type: "NoneType", text: "None" }, "NoneType value None"],
    [{ type: "Customer", text: "<Customer>" }, "Customer object <Customer>"],
])("shows the recorded Python type for a plain assignment (%j)", (value, typedValue) => {
    const trace = {
        steps: [
            { event: "line", line: 2, stack: [{ ...frame(0), variables: [] }] },
            { event: "line", line: 3, stack: [{ ...frame(0), variables: [{ name: "total", value }] }] },
        ],
        statements: { 2: { kind: "Assign", names: ["total"] } },
    }
    expect(explainStep(trace, 0)).toContain("Assign the value")
    expect(stepImplications(trace, 0, null, null, lineOutcome(trace, 0))).toEqual([
        `total now references the ${typedValue} in memory.`,
    ])
})

it("explains actual assignment changes in the same call", () => {
    const trace = {
        steps: [
            { event: "line", line: 4, stack: [frame(3)] },
            { event: "line", line: 3, stack: [frame(8)] },
        ],
        statements: { 4: { kind: "AugAssign", names: ["total"] } },
    }
    expect(explainStep(trace, 0)).toContain("stores the result back")
    expect(explainStep(trace, 0)).not.toContain("8")
    expect(stepImplications(trace, 0, null, null, lineOutcome(trace, 0))).toEqual(["total currently references 3. total now references the integer 8 in memory."])
    expect(changedNames(trace.steps[1].stack[0], trace.steps[0])).toEqual(new Set(["total"]))
    trace.steps[1].stack = [frame(8, 2)]
    expect(stepImplications(trace, 0, null, null, lineOutcome(trace, 0))).toEqual([])
})

it("explains multiplication assignment before showing the observed values", () => {
    const trace = {
        steps: [
            { event: "line", line: 2, stack: [frame(4)] },
            { event: "line", line: 3, stack: [frame(12)] },
        ],
        statements: { 2: { kind: "AugAssign", names: ["total"], operator: "Mult" } },
    }
    const [action, syntax, memory] = explainStep(trace, 0).split("\n\n")
    expect(action).toBe("Multiply total by the value on the right.")
    expect(memory).toContain("Integers are immutable")
    expect(syntax).toContain("The *= operator multiplies the current value on the left by the value on the right")
    expect(stepImplications(trace, 0, null, null, lineOutcome(trace, 0))).toEqual(["total currently references 4. total now references the integer 12 in memory."])
})

it("uses different step titles for creating and changing a variable", () => {
    const trace = {
        steps: [
            { event: "line", line: 2, stack: [{ ...frame(0), variables: [] }] },
            { event: "line", line: 3, stack: [frame(0)] },
            { event: "line", line: 4, stack: [frame(8)] },
            { event: "line", line: 5, stack: [frame(8)] },
        ],
        statements: Object.fromEntries([2, 3, 4].map(line => [line, { kind: "Assign", names: ["total"] }])),
    }
    expect(describeTraceStep(trace, 0)).toBe("Create total")
    expect(describeTraceStep(trace, 1)).toBe("Update total")
    expect(describeTraceStep(trace, 2)).toBe("Set total")
})

it("explains whether a recorded condition entered its block", () => {
    const trace = {
        steps: [
            { event: "line", line: 3, stack: [frame(0)] },
            { event: "line", line: 5, stack: [frame(0)] },
        ],
        statements: { 3: { kind: "If", body: [4, 4] } },
    }
    expect(stepImplications(trace, 0, null, null, lineOutcome(trace, 0))[0]).toContain("The condition is false")
    trace.steps[1].line = 4
    expect(stepImplications(trace, 0, null, null, lineOutcome(trace, 0))[0]).toContain("The condition is true")
})

it("recognizes a false condition when the next step jumps back to an enclosing loop", () => {
    const trace = {
        steps: [
            { event: "line", line: 6, stack: [frame(0)] },
            { event: "line", line: 3, stack: [frame(0)] },
        ],
        statements: { 6: { kind: "If", body: [7, 8], headerEnd: 6 } },
    }
    expect(conditionStep(trace, 0)).toBe(false)
    expect(stepImplications(trace, 0, null, null, lineOutcome(trace, 0))[0]).toContain("The condition is false")
})

it("keeps Big O labels scoped to known implementations and entry functions", () => {
    const lesson = pythonLessons[0]
    expect(matchingLesson(lesson.source, lesson.entry)).toBe(lesson)
    expect(matchingLesson(lesson.source + "\nprint(42)", lesson.entry)).toBeUndefined()
    expect(matchingLesson(lesson.source, "")).toBeUndefined()
})

it("follows the same caller across nested calls and captures its result and output", () => {
    const trace = { steps: [
        { event: "line", stack: [frame(3)], output: "Earlier\n", depth: 1 },
        { event: "call", stack: [frame(100, 2), frame(3)], depth: 2 },
        { event: "return", stack: [frame(100, 2), frame(3)], depth: 2 },
        { event: "line", stack: [frame(8)], output: "Earlier\nNested\n", depth: 1 },
    ] }
    expect(lineOutcome(trace, 0)).toEqual({
        changes: [{ name: "total", before: { type: "int", text: "3" }, after: { type: "int", text: "8" } }],
        output: "Nested\n",
    })
    trace.steps[3].event = "exception"
    expect(lineOutcome(trace, 0)).toBeNull()
})

it("gives actionable hints for known Python errors", () => {
    expect(errorHint({ detail: "ZeroDivisionError: division by zero" })).toContain("right of the division")
    expect(errorHint({ detail: "ValueError" })).toBeUndefined()
})

it("does not infer the outcome of an inline condition from line events alone", () => {
    const trace = {
        steps: [
            { event: "line", line: 3, stack: [frame(0)] },
            { event: "line", line: 4, stack: [frame(8)] },
        ],
        statements: { 3: { kind: "If", body: [3, 3] } },
    }
    expect(explainStep(trace, 0)).toContain("Check whether this condition is true.")
    expect(stepImplications(trace, 0, null, null, lineOutcome(trace, 0))).toEqual(["total currently references 0. total now references the integer 8 in memory."])
})

it("recovers function parameters from the recorded call in older traces", () => {
    const trace = {
        steps: [
            { event: "line", line: 1, stack: [] },
            { event: "call", line: 1, stack: [{ name: "shared_list", variables: [
                { name: "items", parameter: true },
                { name: "new_item", parameter: true },
            ] }] },
        ],
        statements: { 1: { kind: "FunctionDef", name: "shared_list" } },
    }
    expect(explainStep(trace, 0)).toContain("items and new_item are the function’s parameters. They are defined inside the parentheses and name the inputs the function expects.")
    trace.steps.pop()
    expect(explainStep(trace, 0)).not.toContain("has no parameters")
    trace.statements[1].parameters = []
    expect(explainStep(trace, 0)).toContain("has no parameters")
})
