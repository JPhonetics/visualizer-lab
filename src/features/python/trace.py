"""Record source-line events for a single Python run in the browser worker."""

import ast
import contextlib
import io
import json
import sys
from itertools import islice

SOURCE_FILE = "<your Python>"
MAX_STEPS = 420
MAX_OUTPUT = 4000
MAX_STACK = 10


class TraceLimit(BaseException):
    pass


class Output(io.StringIO):
    def write(self, text):
        remaining = max(0, MAX_OUTPUT - self.tell())
        super().write(text[:remaining])
        return len(text)


def preview(value, depth=0):
    kind = type(value)
    name = type.__getattribute__(kind, "__name__")
    if kind is str:
        return {"type": name, "text": repr(value[:100]) + ("…" if len(value) > 100 else "")}
    if kind is int and value.bit_length() > 400:
        return {"type": name, "text": f"Integer with {value.bit_length()} bits"}
    if kind in (int, float, bool, complex, type(None)):
        return {"type": name, "text": repr(value)}
    if kind in (list, tuple, dict, set, frozenset, range):
        size = len(value) if kind is not range else None
        if depth == 2 or kind is range:
            return {"type": name, "text": repr(value) if kind is range and all(int.bit_length(n) < 400 for n in (value.start, value.stop, value.step)) else f"{name} with {size if size is not None else 'many'} items"}
        if kind is dict:
            entries = [{"label": preview(key, 2)["text"], **preview(item, depth + 1)}
                       for key, item in islice(value.items(), 8)]
        else:
            entries = [{"label": str(index), **preview(item, depth + 1)}
                       for index, item in enumerate(islice(value, 8))]
        return {"type": name, "text": f"{size} {'item' if size == 1 else 'items'}",
                "size": size, "items": entries}
    return {"type": name, "text": f"<{name}>"}


def variables(values, parameters=()):
    result = []
    for name, value in values.items():
        if name.startswith("__"):
            continue
        result.append({"name": name, "value": preview(value), "parameter": name in parameters})
        if len(result) == 18:
            break
    return result


def statements(tree):
    result = {}
    for node in ast.walk(tree):
        if not isinstance(node, ast.stmt):
            continue
        kind = type(node).__name__
        details = {"kind": kind}
        if isinstance(node, (ast.Assign, ast.AnnAssign, ast.AugAssign)):
            targets = node.targets if isinstance(node, ast.Assign) else [node.target]
            details["names"] = [target.id for target in targets if isinstance(target, ast.Name)]
        if isinstance(node, (ast.If, ast.For, ast.While)):
            details["body"] = [node.body[0].lineno, node.body[-1].end_lineno]
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            details["name"] = node.name
        if isinstance(node, ast.Expr) and isinstance(node.value, ast.Call):
            if isinstance(node.value.func, ast.Name) and node.value.func.id == "print":
                details["kind"] = "Print"
        result.setdefault(str(node.lineno), details)
    return result


def run(job):
    source, entry, args = job["source"], job["entry"], job["args"]
    steps, frames, visits = [], {}, {}
    raising = set()
    output = Output()
    namespace = {"__name__": "__main__"}
    last_line = 0
    peak_stack = 0
    calls = 0
    error = None
    limited = False
    returned = None
    description = {}

    def snapshot(frame):
        stack = []
        depth = 0
        while frame:
            if frame.f_code.co_filename == SOURCE_FILE and frame.f_code.co_name != "<module>":
                depth += 1
                if len(stack) < MAX_STACK:
                    frame_id = frames.setdefault(frame, len(frames) + 1)
                    count = frame.f_code.co_argcount + frame.f_code.co_kwonlyargcount
                    if frame.f_code.co_flags & 4:
                        count += 1
                    if frame.f_code.co_flags & 8:
                        count += 1
                    stack.append({"id": frame_id, "name": frame.f_code.co_name,
                                  "variables": variables(frame.f_locals, frame.f_code.co_varnames[:count])})
            frame = frame.f_back
        stack.append({"id": 0, "name": "Global scope", "variables": variables(namespace)})
        return stack, depth

    def trace(frame, event, argument):
        nonlocal last_line, peak_stack, calls
        if frame.f_code.co_filename != SOURCE_FILE:
            return None
        if event == "call" and frame.f_code.co_name == "<module>":
            return trace
        if event == "return" and frame.f_code.co_name == "<module>":
            return trace
        if event not in ("call", "line", "return", "exception"):
            return trace
        if len(steps) >= MAX_STEPS:
            raise TraceLimit()
        line = frame.f_lineno
        last_line = line
        stack, depth = snapshot(frame)
        peak_stack = max(peak_stack, depth)
        step = {"event": event, "line": line, "stack": stack, "depth": depth, "output": output.getvalue()}
        if event == "line":
            raising.discard(frame)
            visits[str(line)] = visits.get(str(line), 0) + 1
        elif event == "call":
            calls += 1
        elif event == "return":
            if frame in raising:
                step["unwinding"] = True
                raising.discard(frame)
            else:
                step["result"] = preview(argument)
        else:
            raising.add(frame)
            step["detail"] = type.__getattribute__(argument[0], "__name__")[:100]
        steps.append(step)
        return trace

    try:
        tree = ast.parse(source, filename=SOURCE_FILE)
        description = statements(tree)
        compiled = compile(tree, SOURCE_FILE, "exec")
        with contextlib.redirect_stdout(output), contextlib.redirect_stderr(output):
            sys.settrace(trace)
            try:
                exec(compiled, namespace)
                if entry:
                    fn = namespace.get(entry)
                    if not callable(fn):
                        raise ValueError(f"No callable named {entry!r} was found.")
                    if isinstance(args, dict):
                        returned = preview(fn(**args))
                    else:
                        returned = preview(fn(*args))
            finally:
                sys.settrace(None)
    except TraceLimit:
        limited = True
    except BaseException as exc:
        if isinstance(exc, SyntaxError):
            last_line = exc.lineno or 0
        error = f"{type.__getattribute__(type(exc), '__name__')}: {str(exc)[:400]}"
    terminal = {"event": "limit" if limited else "error" if error else "finish",
                "line": last_line, "stack": snapshot(None)[0], "depth": 0, "output": output.getvalue()}
    if returned is not None:
        terminal["result"] = returned
    if error:
        terminal["detail"] = error
    steps.append(terminal)
    return {"steps": steps, "statements": description, "visits": visits,
            "peakStack": peak_stack, "calls": calls, "limited": limited}


json.dumps(run(json.loads(trace_job)), ensure_ascii=True)
