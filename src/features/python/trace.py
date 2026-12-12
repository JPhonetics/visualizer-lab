"""Record source-line events for a single Python run in the browser worker."""

import ast
import contextlib
import io
import json
import sys
from collections import deque
from itertools import islice
from time import perf_counter

try:
    import tracemalloc
except ImportError:
    tracemalloc = None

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
        return {"type": name, "text": repr(value[:100]) + ("…" if len(value) > 100 else ""),
                "display": repr(value[:100])[1:-1] + ("…" if len(value) > 100 else ""), "size": len(value)}
    if kind is int and value.bit_length() > 400:
        return {"type": name, "text": f"Integer with {value.bit_length()} bits"}
    if kind in (int, float, bool, complex, type(None)):
        return {"type": name, "text": repr(value)}
    if kind in (list, tuple, dict, set, frozenset, range, deque):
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


def observed_value(value, objects, memory):
    view = preview(value)
    kind = type(value)
    if kind in (str, int, float, bool, complex, type(None), list, tuple, dict, set, frozenset, range, deque):
        identity = id(value)
        # Keep references in bounded tables so Python cannot reuse a displayed identity during the run.
        if identity in memory or len(memory) < MAX_STEPS * 4:
            view["memoryId"], _ = memory.setdefault(identity, (len(memory) + 1, value))
        if kind in (list, dict, set, deque) and (identity in objects or len(objects) < MAX_STEPS * 2):
            view["objectId"], _ = objects.setdefault(identity, (len(objects) + 1, value))
    return view


def variables(values, objects, memory, parameters=()):
    result = []
    for name, value in values.items():
        if name.startswith("__"):
            continue
        view = observed_value(value, objects, memory)
        result.append({"name": name, "value": view, "parameter": name in parameters})
        if len(result) == 18:
            break
    return result


def referenced_names(statement):
    """Find names read in this statement's own expressions, outside nested bodies."""
    names = {}
    pending = list(ast.iter_child_nodes(statement))
    while pending:
        node = pending.pop()
        if isinstance(node, (ast.stmt, ast.Lambda, ast.ListComp, ast.SetComp, ast.DictComp, ast.GeneratorExp)):
            continue
        if isinstance(node, ast.Name) and isinstance(node.ctx, ast.Load):
            names[node.id] = None
        pending.extend(ast.iter_child_nodes(node))
    return list(names)


def statements(tree):
    result = {}
    for node in ast.walk(tree):
        if not isinstance(node, (ast.stmt, ast.ExceptHandler)):
            continue
        kind = type(node).__name__
        details = {"kind": kind}
        references = referenced_names(node)
        if references:
            details["references"] = references
        if isinstance(node, (ast.Assign, ast.AnnAssign, ast.AugAssign)):
            targets = node.targets if isinstance(node, ast.Assign) else [node.target]
            details["names"] = [target.id for target in targets if isinstance(target, ast.Name)]
            if not isinstance(node, ast.AugAssign) and isinstance(node.value, ast.Name):
                details["assignedFrom"] = node.value.id
            if len(targets) == 1 and isinstance(targets[0], ast.Subscript) and isinstance(targets[0].value, ast.Name):
                details["writeTo"] = targets[0].value.id
            if isinstance(node.value, ast.Subscript) and isinstance(node.value.value, ast.Name):
                details["readFrom"] = node.value.value.id
                if isinstance(node, ast.AugAssign) and isinstance(node.value.slice, ast.Name):
                    details["readIndex"] = node.value.slice.id
            if isinstance(node, ast.AugAssign):
                details["operator"] = type(node.op).__name__
                if isinstance(node.value, ast.Name):
                    details["argumentName"] = node.value.id
                elif isinstance(node.value, ast.Constant):
                    details["argumentValue"] = preview(node.value.value)
        if isinstance(node, ast.ExceptHandler) and isinstance(node.type, ast.Name):
            details["exceptionType"] = node.type.id
        if isinstance(node, ast.Return) and isinstance(node.value, ast.Name):
            details["returnName"] = node.value.id
        if isinstance(node, ast.For):
            if isinstance(node.iter, ast.Name):
                details["iterable"] = node.iter.id
            details["names"] = [target.id for target in ast.walk(node.target)
                                if isinstance(target, ast.Name) and isinstance(target.ctx, ast.Store)]
        if isinstance(node, (ast.If, ast.For, ast.While)):
            details["body"] = [node.body[0].lineno, node.body[-1].end_lineno]
            details["headerEnd"] = (node.iter if isinstance(node, ast.For) else node.test).end_lineno
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            details["name"] = node.name
            args = node.args
            parameters = [*args.posonlyargs, *args.args]
            if args.vararg:
                parameters.append(args.vararg)
            parameters.extend(args.kwonlyargs)
            if args.kwarg:
                parameters.append(args.kwarg)
            details["parameters"] = [parameter.arg for parameter in parameters]
        value = getattr(node, "value", None)
        if isinstance(value, ast.Call):
            function = value.func
            if isinstance(function, ast.Name):
                details["callName"] = function.id
                if isinstance(node, ast.Expr) and function.id == "print":
                    details["kind"] = "Print"
                    details["printNames"] = [item.id for item in value.args if isinstance(item, ast.Name)]
                    if value.args and isinstance(value.args[0], ast.Constant) and isinstance(value.args[0].value, str):
                        details["printLabel"] = preview(value.args[0].value)
            if isinstance(function, ast.Attribute):
                details["method"] = function.attr
                if isinstance(function.value, ast.Name):
                    details["receiver"] = function.value.id
                if len(value.args) == 1:
                    argument = value.args[0]
                    if isinstance(argument, ast.Name):
                        details["argumentName"] = argument.id
                    elif isinstance(argument, ast.Constant):
                        details["argumentValue"] = preview(argument.value)
        result.setdefault(str(node.lineno), details)
    return result


def run(job):
    source = job["source"]
    call = ""
    call_line = None
    entry = ""
    invocation = None
    steps, frames, visits, objects, memory = [], {}, {}, {}, {}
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
    execution_ms = None
    peak_python_bytes = None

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
                                  "variables": variables(frame.f_locals, objects, memory, frame.f_code.co_varnames[:count])})
            frame = frame.f_back
        stack.append({"id": 0, "name": "Global scope", "variables": variables(namespace, objects, memory)})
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
                step["result"] = observed_value(argument, objects, memory)
        else:
            raising.add(frame)
            step["detail"] = type.__getattribute__(argument[0], "__name__")[:100]
        steps.append(step)
        return trace

    try:
        tree = ast.parse(source, filename=SOURCE_FILE)
        description = statements(tree)
        compiled = compile(tree, SOURCE_FILE, "exec")
        last = tree.body[-1] if tree.body else None
        expression = last.value if isinstance(last, ast.Expr) else None
        # Capture a final bare call to a function defined in this file. Other scripts
        # execute normally, including final print calls and assignments.
        if isinstance(expression, ast.Call) and isinstance(expression.func, ast.Name):
            name = expression.func.id
            if any(isinstance(node, ast.FunctionDef) and node.name == name for node in tree.body[:-1]):
                entry = name
                call = ast.get_source_segment(source, expression)
                call_line = last.lineno
                invocation = compile(ast.Expression(body=expression), "<function call>", "eval")
                compiled = compile(ast.Module(body=tree.body[:-1], type_ignores=tree.type_ignores), SOURCE_FILE, "exec")
        with contextlib.redirect_stdout(output), contextlib.redirect_stderr(output):
            if tracemalloc is not None:
                tracemalloc.start()
            started = perf_counter()
            sys.settrace(trace)
            try:
                exec(compiled, namespace)
                if invocation:
                    last_line = call_line
                    returned = observed_value(eval(invocation, namespace), objects, memory)
            finally:
                sys.settrace(None)
                execution_ms = (perf_counter() - started) * 1000
                if tracemalloc is not None and tracemalloc.is_tracing():
                    peak_python_bytes = tracemalloc.get_traced_memory()[1]
                    tracemalloc.stop()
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
            "entry": entry, "call": call, "callLine": call_line, "peakStack": peak_stack, "calls": calls, "limited": limited,
            "executionMs": execution_ms, "peakPythonBytes": peak_python_bytes}


json.dumps(run(json.loads(trace_job)), ensure_ascii=True)
