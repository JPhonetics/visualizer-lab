import { expect, it } from "vitest"

import { changedNames, explainStep } from "../../src/features/python/explainTrace.js"
import { matchingLesson, pythonLessons } from "../../src/features/python/lessons.js"

const frame = (total, id = 1) => ({
    id,
    name: "running_total",
    variables: [{ name: "total", value: { type: "int", text: String(total) } }],
})

it("explains actual assignment changes in the same call", () => {
    const trace = {
        steps: [
            { event: "line", line: 4, stack: [frame(3)] },
            { event: "line", line: 3, stack: [frame(8)] },
        ],
        statements: { 4: { kind: "AugAssign", names: ["total"] } },
    }
    expect(explainStep(trace, 0)).toContain("After this line, total = 8.")
    expect(changedNames(trace.steps[1].stack[0], trace.steps[0])).toEqual(new Set(["total"]))
    trace.steps[1].stack = [frame(8, 2)]
    expect(explainStep(trace, 0)).not.toContain("After this line")
})

it("explains whether a recorded condition entered its block", () => {
    const trace = {
        steps: [
            { event: "line", line: 3, stack: [frame(0)] },
            { event: "line", line: 5, stack: [frame(0)] },
        ],
        statements: { 3: { kind: "If", body: [4, 4] } },
    }
    expect(explainStep(trace, 0)).toContain("The condition is false")
    trace.steps[1].line = 4
    expect(explainStep(trace, 0)).toContain("The condition is true")
})

it("keeps Big O labels scoped to known implementations and entry functions", () => {
    const lesson = pythonLessons[0]
    expect(matchingLesson(lesson.source, lesson.entry)).toBe(lesson)
    expect(matchingLesson(lesson.source + "\nprint(42)", lesson.entry)).toBeUndefined()
    expect(matchingLesson(lesson.source, "")).toBeUndefined()
})
