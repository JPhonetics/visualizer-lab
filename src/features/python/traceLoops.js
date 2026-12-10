const loopCache = new WeakMap()

export function loopStep(trace, index) {
    if (!loopCache.has(trace)) {
        const frames = new Map()
        const steps = trace.steps.map((step, position) => {
            const frame = step.stack[0]
            if (!frame || step.event !== "line") return {}
            if (!frames.has(frame.id)) frames.set(frame.id, new Map())
            const active = frames.get(frame.id)
            for (const [line, loop] of active) {
                if (step.line !== line && (step.line < loop.body[0] || step.line > loop.body[1])) active.delete(line)
            }

            const statement = trace.statements[step.line]
            if (statement?.kind !== "For" || !statement.body || statement.body[0] <= step.line) {
                return { loops: [...active.values()] }
            }
            const next = trace.steps.slice(position + 1).find(candidate => candidate.stack[0]?.id === frame.id
                && ["line", "return", "exception"].includes(candidate.event))
            const [start, end] = statement.body
            if (next?.event !== "line" || (next.line >= step.line && next.line <= statement.headerEnd)) {
                return { loops: [...active.values()] }
            }
            const previous = active.get(step.line)
            const snapshot = frame.variables.find(variable => variable.name === statement.iterable)?.value
            // Reassigning the iterable's name does not restart the loop or replace its iterator.
            const source = previous && (previous.source?.type === "tuple" || previous.source?.objectId !== snapshot?.objectId)
                ? previous.source
                : snapshot ?? previous?.source
            const nested = [...active.keys()].some(line => line !== step.line)
            const context = { line: step.line, nested, body: statement.body, name: statement.iterable, source }
            if (next.line < start || next.line > end) {
                active.delete(step.line)
                const ending = { ...context, bindings: previous?.bindings ?? [], index: null }
                return { loops: [...active.values(), ending], exhausted: statement.iterable ?? true, nextLine: next.line, passes: (previous?.pass ?? -1) + 1 }
            }

            const bindings = next.stack[0].variables.filter(variable => statement.names?.includes(variable.name))
            const pass = (previous?.pass ?? -1) + 1
            const sequential = ["list", "tuple"].includes(source?.type)
            const current = { ...context, bindings, pass, index: sequential ? pass : null }
            active.set(step.line, current)
            return { current, loops: [...active.values()] }
        })
        loopCache.set(trace, steps)
    }
    return loopCache.get(trace)[index] ?? {}
}
