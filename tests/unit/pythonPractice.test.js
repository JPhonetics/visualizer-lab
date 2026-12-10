import { expect, it } from "vitest"

import { canPredict, matchesPrediction, predictionForStep } from "../../src/features/python/pythonPractice.js"

const int = number => ({ type: "int", text: String(number) })
const word = { type: "str", text: "'ice cream'", display: "ice cream" }

it("checks scalar and collection predictions without evaluating code", () => {
    expect(matchesPrediction("  +18  ", int(18))).toBe(true)
    expect(matchesPrediction("8 + 10", int(18))).toBe(false)
    expect(matchesPrediction("1 8", int(18))).toBe(false)
    expect(matchesPrediction("[1 8]", { type: "list", items: [int(18)], size: 1 })).toBe(false)
    expect(matchesPrediction("true", { type: "bool", text: "True" })).toBe(true)
    expect(matchesPrediction("ice cream", word)).toBe(true)
    const list = { type: "list", items: [int(7), word], size: 2 }
    expect(matchesPrediction('[ 7, "ice cream", ]', list)).toBe(true)
    expect(matchesPrediction("[7,'icecream']", list)).toBe(false)
    expect(matchesPrediction("(7)", { type: "tuple", items: [int(7)], size: 1 })).toBe(false)
    expect(matchesPrediction("(7,)", { type: "tuple", items: [int(7)], size: 1 })).toBe(true)
    expect(canPredict({ ...list, size: 10 })).toBe(false)
})

it("asks about an observed condition and avoids guessing the result of an inline condition", () => {
    const stack = [{ id: 1, variables: [] }]
    const trace = {
        steps: [{ event: "line", line: 4, stack }, { event: "line", line: 6, stack }],
        statements: { 4: { kind: "If", body: [5, 5] } },
    }
    expect(predictionForStep(trace, 0)?.value.text).toBe("False")
    trace.steps[1].line = 5
    expect(predictionForStep(trace, 0)?.value.text).toBe("True")
    trace.statements[4].body = [4, 4]
    expect(predictionForStep(trace, 0)).toBeNull()
    trace.statements[4] = { kind: "If", body: [7, 7], headerEnd: 5 }
    expect(predictionForStep(trace, 0)).toBeNull()
})
