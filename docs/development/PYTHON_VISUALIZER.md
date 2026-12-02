# Python Visualizer

## First milestone

- Open Python from the visualizer selector or directly at `/python`.
- Edit Python in CodeMirror and start from a built-in example or the local draft.
- Run the top-level program or invoke a named function with JSON positional or
  named arguments. Capture source line visits, calls, returns, exceptions, and
  printed output.
- Step backward and forward, play or pause, or select any recorded step. Show
  which line is active, local and global values, parameters and the call stack.
- Explain each recorded step in beginner-friendly language beneath the
  visualization. Show concrete assignment changes when the trace can attribute
  them to a line.
- Teach worst-case time and auxiliary space on the four worked examples. For
  edited code, report counts for the observed input instead of guessing Big O.
  A second successful run with the same code and different arguments compares
  its line visits with the previous run.

## Design references

Python Tutor demonstrates how stepping backward and showing local scope can make
calls and state easier to follow. Thonny demonstrates breaking execution into
small reasoning steps. Visualizer Lab puts the active line, actual parameter
values, and a plain-language explanation together, with a full written timeline
and input comparisons below.

- [Python Tutor examples](https://pythontutor.com/articles/python-visualizer.html)
- [Thonny debugger](https://thonny.org/)
- [Pyodide worker guide](https://pyodide.org/en/stable/usage/webworker.html)

## Execution and limits

The React page reuses the editor session with CodeMirror's Python language
support. Run starts a fresh worker in an opaque-origin sandboxed iframe. The
worker loads pinned Pyodide assets from jsDelivr and runs the user's program with
CPython tracing. The source is passed to that browser runtime locally. The
application has no execution server or account requirement. A content security
policy restricts the runner's network access to the pinned runtime directory.

Run captures the trace first. Playback then starts at the first event and can be
rewound without rerunning code. The recorder follows the submitted source file
and makes bounded previews of values. It limits execution to 420 events and
uses a separate wall-clock timeout for code that does not generate line events.
The first runtime load requires a network connection. The workspace does not
install Python packages or prompt for standard input. Users can pass arguments
through the input panel.

Big O labels apply to the unchanged lesson implementation and its stated input
assumptions. Observed line visits and stack depth describe that run. They do not
measure elapsed time or every operation inside a Python built-in.

## Verification

Run the normal checks and the Python browser spec. The real-runtime browser
tests need access to the pinned CDN. The Pages browser spec verifies direct
navigation and refresh on the built artifact.
