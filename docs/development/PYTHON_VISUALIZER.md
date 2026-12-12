# Python Visualizer

## First milestone

- Open Python from the visualizer selector or directly at `/python`.
- Edit Python in CodeMirror and start from a built-in example or the local draft.
- Run the top-level program or type a Python function call such as
  `running_total([3, 5, 2, 8])`. Capture source line visits, calls, returns, exceptions, and
  printed output.
- Step backward and forward, play or pause, or select any recorded step. Show
  which line is active, local and global values, parameters and the call stack.
- Explain each recorded step in beginner-friendly language in the execution
  panel. Use the timeline below to jump by step number, action and source line. Show concrete assignment changes when the trace can attribute
  them to a line.
- Teach worst-case time and auxiliary space on the worked examples. For
  edited code, report counts for the observed input instead of guessing Big O.
  A second successful run with the same code and different arguments compares
  its line visits with the previous run in a comparison chart.
- Use Next to follow nested calls. The line outcome compares recorded values and
  printed text before and after a line in that scope.
- Match object numbers to identify shared lists, dictionaries and sets.
  Object numbers are assigned for one run. The shared-list lesson shows how
  changing a list through one name affects another name pointing to it.
- Compare preset inputs to follow successful, missing-target and exception
  paths. Common Python exceptions show a short debugging hint.

## Design references

Python Tutor demonstrates how stepping backward and showing local scope can make
calls and state easier to follow. Thonny demonstrates breaking execution into
small reasoning steps. Visualizer Lab puts the active line, actual parameter
values, and a plain-language explanation together, with a compact step timeline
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
and makes bounded previews of values. Changes beyond those previews may not be visible. It limits execution to 420 events and
uses a separate wall-clock timeout for code that does not generate line events.
The first runtime load requires a network connection. The workspace does not
install Python packages or prompt for standard input. Examples include the
function call at the end of the editor. The runner captures the result of a
final standalone call to a function defined in the same file. Other top-level
statements run as ordinary Python code. Saved drafts with a separate call
are migrated into the editor when opened. Templates with presets show an
Example inputs picker below the selected template, including the original input. Selecting a preset
updates the function call and brings it into view. Select Run to record
steps for that input. Shared walkthroughs use the recorded values to show loop
bindings, indexed list and tuple picks, and simple numeric updates. Nested
loops keep each active list and index visible. Condition cards show whether
execution entered the indented block. The Binary search walkthrough also shows
which positions have been ruled out. Shared list shows one card per
variable. Matching addresses show which variables reference the same list. The editor
shares the Frontend editing
commands that apply to Python.

Big O labels apply to the unchanged lesson implementation and its stated input
assumptions. Observed line visits and stack depth describe that run. Execution time measures
wall-clock duration after code compilation. Peak Python memory measures Python
allocations during that same interval. Both include trace recording overhead
and exclude loading the runtime. Peak Python memory excludes browser and
WebAssembly heap capacity.

## Verification

Run the normal checks and the Python browser spec. The real-runtime browser
tests need access to the pinned CDN. The example matrix opens every displayed
step in all bundled examples, checks their explanations and graphic bounds,
and verifies the final values. The Pages browser spec verifies direct
navigation and refresh on the built artifact.

Bundled examples and editor scripts share the step explanations and value cards.
Each explanation starts with the action in plain English, followed by how the
syntax works. “What this means” uses the trace for specific values, loop
positions, decisions, exceptions, and results.
When Python records a result the walkthrough can explain it under “What this
means”. A print step shows the output produced by that line. A return step
shows the returned value without repeating earlier terminal output.

The Call Stack & Variables pane shows values after the current line when the trace
captures the change. It and the execution cards show simulated memory addresses
for recorded objects. An address stays with the same object for the
run, so a list and its copy have different addresses. Execution cards wrap
collection values between entries and offer an expanded recorded preview when
the inline value does not fit. The tracer also tracks
the last selected index for each indexed loop. A simple
function definition and its call are presented as a starting point. Leading
imports can appear in the same starting point, with their visits still counted
in the raw trace. A final explicit return can combine multiple recorder events
into one lesson step.
The raw trace still supplies line visits, input comparisons and playback.

The resizable and collapsible Templates sidebar groups lessons by Python basics, algorithm patterns, search
and sort, and data structures. Open or close each category from its heading.
Hover over or focus a template’s info button to see what it does, why to use it,
and a real-world example. The template that matches the editor is highlighted,
including when its inputs change. Editing the function removes the highlight.
Run always executes the code currently in the editor. The fixed and variable sliding-window lessons
illustrate moving boundaries and maintaining a running sum or a set. Queue and
graph lessons use Python's deque, whose items appear in the trace in queue order. The linked-list templates
cover singly linked, doubly linked, and circular lists.
Tracked cards are compared with the preceding displayed step so a changed value
is marked consistently when stepping forward, backward, or jumping in the timeline.

Editor and Execution start at equal widths and share resize limits. Templates
and Call Stack & Variables share their own limits and collapse independently.

Complexity sits below Execution at the bottom of the desktop workspace. Drag
the divider above it, or focus the divider and press Up or Down, to change its
height. Select the Complexity heading to collapse the panel or reopen it at
its previous height. The complexity details scroll inside the panel.
Input size sits beside Time and Space. For templates with known dimensions,
it uses the values recorded at function entry, before the code can modify
the inputs. When input size is unavailable, the card shows a dash.

The execution panel keeps playback above the current visuals. Explanation
sits beneath Editor. Both detail panels start at 220 pixels and can resize
independently up to half their column height. Explanation opens at that limit
when a new run produces steps. The Explanation heading toggles the panel, and
the setting carries across steps in the current run. The editor highlights
the active source line. Click the current step in the step-list header to
collapse or expand the list.

The explanation uses Python syntax and captured values to describe common
operations. Before and after diagrams
highlight visible collection changes and share one diagram for aliases of the
same object. Variable cards are grouped by call, with waiting callers above the
running call. The running call opens automatically, and waiting callers can be
opened to inspect their variables. Cards use compact text and keep their
first-seen order within a call. The final return appears above the variables.

## Quiz

Turn on Quiz to see the current instruction and the values from
before it runs. The step can ask for the next loop item, a condition's truth
value, or the result of a change. Checking or revealing a prediction unlocks
the usual explanation and visual. The timeline initially shows only visited
steps in this mode so later branches do not give away the answer.

Save a prediction for the function's return and compare it with the captured
result at the final step. The checker supports complete previews of numbers,
booleans, strings, None, lists and tuples. Other results remain available through
Reveal step. Answer text is compared in the browser and is never executed or
saved with the draft.

This design applies the Predict, Run and Investigate stages of PRIMM, with
action labels such as “Add to total” to connect the syntax with the purpose of
that step. The regular trace remains available for reviewing worked examples.

- [Sentance, Waite and Kallia on PRIMM](https://www.tandfonline.com/doi/abs/10.1080/08993408.2019.1608781)
- [Lister and colleagues on tracing skills](https://doi.org/10.1145/1044550.1041673)
- [Margulieux, Morrison and Decker on subgoal labels](https://link.springer.com/article/10.1186/s40594-020-00222-7)
