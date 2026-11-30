// Bundled examples use the same three-document shape as local projects. No
// external assets, storage, imports or runtime services are needed by starters.
const templates = [
    {
        id: "html-basics",
        name: "HTML basics",
        description: "A heading, paragraph and list to edit.",
        sources: {
            html: `<main>
    <h1>Hello, web!</h1>
    <p>Change this text in the HTML editor.</p>
    <ul>
        <li>HTML gives a page structure.</li>
        <li>CSS changes how it looks.</li>
        <li>JavaScript adds behavior.</li>
    </ul>
</main>`,
            css: `body {
    margin: 0;
    padding: 24px;
    font-family: system-ui, sans-serif;
    line-height: 1.6;
    color: #20332e;
    background: #f3f8f5;
}

main {
    max-width: 640px;
    margin: auto;
}`,
            javascript: "",
        },
    },
    {
        id: "responsive-cards",
        name: "Responsive cards",
        description: "Resize Preview to explore a responsive grid.",
        sources: {
            html: `<main>
    <h1>Responsive cards</h1>
    <div class="cards">
        <article><h2>Structure</h2><p>HTML describes your content.</p></article>
        <article><h2>Style</h2><p>CSS arranges and colors the page.</p></article>
        <article><h2>Explore</h2><p>Try phone, tablet and desktop Preview widths.</p></article>
    </div>
</main>`,
            css: `body {
    margin: 0;
    padding: 24px;
    font-family: system-ui, sans-serif;
    color: #20332e;
    background: #f3f8f5;
}

.cards {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
    gap: 16px;
}

article {
    padding: 20px;
    border: 1px solid #b8d0c5;
    border-radius: 12px;
    background: white;
}`,
            javascript: "",
        },
    },
    {
        id: "interactive-counter",
        name: "Interactive counter",
        description: "Use JavaScript to update a number, then try Reload.",
        sources: {
            html: `<main>
    <h1>Interactive counter</h1>
    <p>Count: <output id="count" aria-live="polite">0</output></p>
    <button id="increment" type="button">Add one</button>
    <button id="reset" type="button">Reset</button>
</main>`,
            css: `body {
    margin: 0;
    padding: 24px;
    font-family: system-ui, sans-serif;
    color: #20332e;
    background: #f3f8f5;
}

button {
    margin: 4px;
    padding: 10px 16px;
    border: 1px solid #365f4d;
    border-radius: 8px;
    color: white;
    background: #365f4d;
    font: inherit;
    cursor: pointer;
}

button:focus-visible {
    outline: 3px solid #155ab6;
    outline-offset: 3px;
}`,
            javascript: `let count = 0;
const output = document.querySelector("#count");

document.querySelector("#increment").addEventListener("click", () => {
    count += 1;
    output.textContent = String(count);
});

document.querySelector("#reset").addEventListener("click", () => {
    count = 0;
    output.textContent = String(count);
});`,
        },
    },
    {
        id: "profile-card",
        name: "Profile card",
        description: "Style a personal introduction with Flexbox.",
        sources: {
            html: `<main class="profile">
    <div class="avatar" aria-hidden="true">JD</div>
    <h1>Jordan Doe</h1>
    <p>Designer, developer and curious learner.</p>
    <ul class="skills" aria-label="Skills">
        <li>HTML</li><li>CSS</li><li>JavaScript</li>
    </ul>
    <a href="mailto:jordan@example.com">Say hello</a>
</main>`,
            css: `body {
    margin: 0;
    padding: 24px;
    font-family: system-ui, sans-serif;
    line-height: 1.6;
    color: #20332e;
    background: #f3f8f5;
}

.profile {
    max-width: 360px;
    margin: auto;
    padding: 24px;
    border: 1px solid #b8d0c5;
    border-radius: 16px;
    background: white;
    text-align: center;
}

.avatar {
    display: grid;
    place-items: center;
    width: 72px;
    height: 72px;
    margin: auto;
    border-radius: 50%;
    background: #365f4d;
    color: white;
    font-size: 24px;
}

.skills {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px;
    padding: 0;
    list-style: none;
}

.skills li {
    padding: 4px 10px;
    border-radius: 20px;
    background: #e2eee7;
}

a { color: #24563f; }
a:focus-visible { outline: 3px solid #155ab6; outline-offset: 3px; }`,
            javascript: "",
        },
    },
    {
        id: "expandable-faq",
        name: "Expandable FAQ",
        description: "Build expandable answers with native HTML details.",
        sources: {
            html: `<main>
    <h1>Frequently asked questions</h1>
    <details open>
        <summary>How does this work?</summary>
        <p>The details and summary elements provide disclosure behavior without JavaScript.</p>
    </details>
    <details>
        <summary>Can I use the keyboard?</summary>
        <p>Tab to a question, then press Enter or Space to expand or collapse it.</p>
    </details>
    <details>
        <summary>What can I customize?</summary>
        <p>Edit the questions, colors, spacing and borders.</p>
    </details>
</main>`,
            css: `body {
    margin: 0;
    padding: 24px;
    font-family: system-ui, sans-serif;
    line-height: 1.6;
    color: #20332e;
    background: #f3f8f5;
}

main { max-width: 640px; margin: auto; }

details {
    margin-bottom: 12px;
    padding: 16px;
    border: 1px solid #b8d0c5;
    border-radius: 10px;
    background: white;
}

summary { cursor: pointer; font-weight: 600; }
summary:focus-visible { outline: 3px solid #155ab6; outline-offset: 4px; }
details p { margin-bottom: 0; }`,
            javascript: "",
        },
    },
    {
        id: "greeting-form",
        name: "Greeting form",
        description: "Read a form field and display a friendly response.",
        sources: {
            html: `<main>
    <h1>A personal greeting</h1>
    <form id="greeting-form">
        <label for="name">Your name</label>
        <input id="name" name="name" required maxlength="60" autocomplete="given-name">
        <button type="submit">Say hello</button>
    </form>
    <p id="greeting" role="status"></p>
</main>`,
            css: `body {
    margin: 0;
    padding: 24px;
    font-family: system-ui, sans-serif;
    line-height: 1.6;
    color: #20332e;
    background: #f3f8f5;
}

main { max-width: 420px; margin: auto; }
form { display: grid; gap: 12px; }
input, button {
    min-width: 0;
    padding: 10px;
    border: 1px solid #365f4d;
    border-radius: 8px;
    font: inherit;
}
button { color: white; background: #365f4d; cursor: pointer; }
input:focus-visible, button:focus-visible {
    outline: 3px solid #155ab6;
    outline-offset: 3px;
}`,
            javascript: `const form = document.querySelector("#greeting-form");
const nameInput = document.querySelector("#name");
const greeting = document.querySelector("#greeting");

// Handle the button locally: Preview intentionally blocks form navigation.
form.querySelector("button").addEventListener("click", (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const name = nameInput.value.trim();
    greeting.textContent = name ? "Hello, " + name + "!" : "Please enter your name.";
});`,
        },
    },
    {
        id: "pricing-plans",
        name: "Pricing plans",
        description: "Compare three plans in a responsive grid.",
        sources: {
            html: `<main>
    <h1>Choose your plan</h1>
    <div class="plans">
        <article><h2>Starter</h2><p class="price">Free</p><p>For exploring new ideas.</p><ul><li>One workspace</li><li>Basic tools</li></ul></article>
        <article class="featured"><h2>Builder</h2><p class="price">$12 / month</p><p>For growing projects.</p><ul><li>Five workspaces</li><li>Extra tools</li></ul></article>
        <article><h2>Studio</h2><p class="price">$24 / month</p><p>For ambitious experiments.</p><ul><li>Unlimited workspaces</li><li>All tools</li></ul></article>
    </div>
    <p>Example prices for a fictional product.</p>
</main>`,
            css: `body {
    margin: 0;
    padding: 24px;
    font-family: system-ui, sans-serif;
    line-height: 1.6;
    color: #20332e;
    background: #f3f8f5;
}
main { max-width: 800px; margin: auto; }
button, input { font: inherit; }
button { cursor: pointer; }
:focus-visible { outline: 3px solid #155ab6; outline-offset: 3px; }

.plans { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr)); gap: 16px; }
article { padding: 20px; border: 1px solid #b8d0c5; border-radius: 12px; background: white; }
.featured { border: 3px solid #365f4d; }
.price { font-size: 24px; font-weight: bold; }`,
            javascript: "",
        },
    },
    {
        id: "data-table",
        name: "Data table",
        description: "Explore semantic tables with horizontal scrolling.",
        sources: {
            html: `<main>
    <h1>Project overview</h1>
    <div class="table-scroll" role="region" aria-label="Project table" tabindex="0">
        <table>
            <caption>Weekly project progress</caption>
            <thead><tr><th scope="col">Project</th><th scope="col">Owner</th><th scope="col">Status</th></tr></thead>
            <tbody>
                <tr><th scope="row">Website</th><td>Alex</td><td>In progress</td></tr>
                <tr><th scope="row">Style guide</th><td>Sam</td><td>Complete</td></tr>
                <tr><th scope="row">Prototype</th><td>Jamie</td><td>Planned</td></tr>
            </tbody>
        </table>
    </div>
</main>`,
            css: `body {
    margin: 0;
    padding: 24px;
    font-family: system-ui, sans-serif;
    line-height: 1.6;
    color: #20332e;
    background: #f3f8f5;
}
main { max-width: 800px; margin: auto; }
button, input { font: inherit; }
button { cursor: pointer; }
:focus-visible { outline: 3px solid #155ab6; outline-offset: 3px; }

.table-scroll { overflow-x: auto; }
table { width: 100%; min-width: 420px; border-collapse: collapse; background: white; }
caption { text-align: left; padding: 12px 0; }
th, td { padding: 12px; text-align: left; border-bottom: 1px solid #b8d0c5; }
thead { background: #dcece2; }`,
            javascript: "",
        },
    },
    {
        id: "article-layout",
        name: "Article layout",
        description: "Practice readable typography and responsive columns.",
        sources: {
            html: `<main>
    <header><p class="eyebrow">Field notes · 5 minute read</p><h1>Small steps, better designs</h1><p>Learning through observation and experimentation.</p></header>
    <div class="columns">
        <article><h2>Start with a question</h2><p>Every useful experiment begins with something you want to understand. Try changing one detail at a time.</p><blockquote>Make a small change, observe the result, and keep exploring.</blockquote><h2>Keep a record</h2><p>Write down what worked and what surprised you. Your next idea may begin with these notes.</p></article>
        <aside><h2>Try this</h2><ul><li>Change the line height.</li><li>Adjust the column widths.</li><li>Explore a different accent color.</li></ul></aside>
    </div>
</main>`,
            css: `body {
    margin: 0;
    padding: 24px;
    font-family: system-ui, sans-serif;
    line-height: 1.6;
    color: #20332e;
    background: #f3f8f5;
}
main { max-width: 800px; margin: auto; }
button, input { font: inherit; }
button { cursor: pointer; }
:focus-visible { outline: 3px solid #155ab6; outline-offset: 3px; }

header { padding-bottom: 20px; border-bottom: 1px solid #b8d0c5; }
h1 { font-size: clamp(28px, 5vw, 48px); line-height: 1.15; }
.eyebrow { color: #365f4d; font-weight: bold; }
.columns { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 24px; }
blockquote { margin: 20px 0; padding: 16px; border-left: 4px solid #365f4d; background: white; }
@media (max-width: 550px) { .columns { grid-template-columns: 1fr; } }`,
            javascript: "",
        },
    },
    {
        id: "dashboard-stats",
        name: "Dashboard stats",
        description: "Arrange summary metrics and native progress bars.",
        sources: {
            html: `<main>
    <h1>Learning dashboard</h1>
    <div class="stats">
        <article><h2>Lessons</h2><p class="metric">12</p><p>Completed this month</p></article>
        <article><h2>Experiments</h2><p class="metric">8</p><p>Ideas brought to life</p></article>
        <article><h2>Practice</h2><p class="metric">6 hrs</p><p>Time spent exploring</p></article>
    </div>
    <section><h2>Weekly goal</h2><label for="goal">3 of 5 sessions complete</label><progress id="goal" value="3" max="5">60%</progress></section>
</main>`,
            css: `body {
    margin: 0;
    padding: 24px;
    font-family: system-ui, sans-serif;
    line-height: 1.6;
    color: #20332e;
    background: #f3f8f5;
}
main { max-width: 800px; margin: auto; }
button, input { font: inherit; }
button { cursor: pointer; }
:focus-visible { outline: 3px solid #155ab6; outline-offset: 3px; }

.stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr)); gap: 16px; }
article, section { padding: 20px; border-radius: 12px; background: white; border: 1px solid #b8d0c5; }
section { margin-top: 20px; }
h2 { font-size: 18px; }
.metric { font-size: 32px; font-weight: bold; margin: 8px 0; }
progress { display: block; width: 100%; margin-top: 12px; accent-color: #365f4d; }`,
            javascript: "",
        },
    },
    {
        id: "color-playground",
        name: "Color playground",
        description: "Change a color input to restyle a swatch live.",
        sources: {
            html: `<main>
    <h1>Color playground</h1>
    <label for="color">Choose an accent color</label>
    <input id="color" type="color" value="#365f4d">
    <div id="swatch" aria-hidden="true"></div>
    <p>Selected color: <output id="color-value" for="color">#365f4d</output></p>
</main>`,
            css: `body {
    margin: 0;
    padding: 24px;
    font-family: system-ui, sans-serif;
    line-height: 1.6;
    color: #20332e;
    background: #f3f8f5;
}
main { max-width: 800px; margin: auto; }
button, input { font: inherit; }
button { cursor: pointer; }
:focus-visible { outline: 3px solid #155ab6; outline-offset: 3px; }

input { display: block; width: 80px; height: 44px; margin: 12px 0; }
#swatch { height: 180px; border-radius: 16px; background: #365f4d; border: 1px solid #20332e; }
output { font-family: monospace; }`,
            javascript: `const color = document.querySelector("#color");
const swatch = document.querySelector("#swatch");
const output = document.querySelector("#color-value");
color.addEventListener("input", () => {
    swatch.style.backgroundColor = color.value;
    output.textContent = color.value;
});`,
        },
    },
    {
        id: "task-checklist",
        name: "Task checklist",
        description: "Count completed tasks using native checkboxes.",
        sources: {
            html: `<main>
    <h1>Today’s experiments</h1>
    <ul class="tasks">
        <li><label><input type="checkbox"> Change a heading</label></li>
        <li><label><input type="checkbox"> Try a new color</label></li>
        <li><label><input type="checkbox"> Resize the Preview</label></li>
    </ul>
    <p role="status" id="summary">0 of 3 complete</p>
    <button id="reset-tasks" type="button">Reset checklist</button>
</main>`,
            css: `body {
    margin: 0;
    padding: 24px;
    font-family: system-ui, sans-serif;
    line-height: 1.6;
    color: #20332e;
    background: #f3f8f5;
}
main { max-width: 800px; margin: auto; }
button, input { font: inherit; }
button { cursor: pointer; }
:focus-visible { outline: 3px solid #155ab6; outline-offset: 3px; }

.tasks { list-style: none; padding: 0; }
.tasks li { padding: 12px; margin-bottom: 8px; border: 1px solid #b8d0c5; border-radius: 8px; background: white; }
label { display: flex; align-items: center; gap: 12px; cursor: pointer; }
input { width: 20px; height: 20px; accent-color: #365f4d; }
label:has(input:checked) { text-decoration: line-through; }
button { padding: 10px 16px; border: 1px solid #365f4d; border-radius: 8px; background: #365f4d; color: white; }`,
            javascript: `const tasks = [...document.querySelectorAll("input[type=checkbox]")];
const summary = document.querySelector("#summary");
function updateSummary() {
    const completed = tasks.filter(task => task.checked).length;
    summary.textContent = completed + " of " + tasks.length + " complete";
}
tasks.forEach(task => task.addEventListener("change", updateSummary));
document.querySelector("#reset-tasks").addEventListener("click", () => {
    tasks.forEach(task => { task.checked = false; });
    updateSummary();
});`,
        },
    },
    {
        id: "arithmetic-calculator",
        name: "Arithmetic calculator",
        description: "Calculate with two numbers and handle division by zero.",
        sources: {
            html: `<main>
    <h1>Arithmetic calculator</h1>
    <div class="controls">
        <label>First number<input id="first" type="number" step="any" value="12" required></label>
        <label>Operation<select id="operation"><option value="add">Add (+)</option><option value="subtract">Subtract (−)</option><option value="multiply">Multiply (×)</option><option value="divide">Divide (÷)</option></select></label>
        <label>Second number<input id="second" type="number" step="any" value="3" required></label>
        <button id="calculate" type="button">Calculate</button>
    </div>
    <p class="result" role="status" id="result">Result: 15</p>
    <p>Uses ordinary JavaScript numbers; decimal rounding may occur.</p>
</main>`,
            css: `body {
    margin: 0;
    padding: 24px;
    font-family: system-ui, sans-serif;
    line-height: 1.6;
    color: #20332e;
    background: #f3f8f5;
}
main { max-width: 480px; margin: auto; }
.controls { display: grid; gap: 12px; }
label { display: grid; gap: 4px; }
input, select, textarea, button {
    box-sizing: border-box;
    width: 100%;
    padding: 10px;
    font: inherit;
    border: 1px solid #365f4d;
    border-radius: 8px;
}
button { color: white; background: #365f4d; cursor: pointer; }
:focus-visible { outline: 3px solid #155ab6; outline-offset: 3px; }
.result { padding: 16px; border-radius: 8px; background: white; }
`,
            javascript: `const first = document.querySelector("#first");
const second = document.querySelector("#second");
const operation = document.querySelector("#operation");
const result = document.querySelector("#result");
function calculate() {
    if (!first.reportValidity() || !second.reportValidity()) return;
    const a = Number(first.value);
    const b = Number(second.value);
    if (operation.value === "divide" && b === 0) {
        result.textContent = "Cannot divide by zero.";
        return;
    }
    let answer;
    switch (operation.value) {
        case "add": answer = a + b; break;
        case "subtract": answer = a - b; break;
        case "multiply": answer = a * b; break;
        case "divide": answer = a / b; break;
    }
    result.textContent = Number.isFinite(answer) ? "Result: " + answer : "Result is outside the supported number range.";
}
document.querySelector("#calculate").addEventListener("click", calculate);
[first, second].forEach(input => input.addEventListener("keydown", event => {
    if (event.key === "Enter") calculate();
}));`,
        },
    },
    {
        id: "temperature-converter",
        name: "Temperature converter",
        description: "Convert Celsius and Fahrenheit with a live result.",
        sources: {
            html: `<main>
    <h1>Temperature converter</h1>
    <div class="controls">
        <label>Temperature<input id="temperature" type="number" step="any" value="0" required></label>
        <label>Convert from<select id="unit"><option value="celsius">Celsius</option><option value="fahrenheit">Fahrenheit</option></select></label>
    </div>
    <p class="result" id="converted" role="status">32 °F</p>
</main>`,
            css: `body {
    margin: 0;
    padding: 24px;
    font-family: system-ui, sans-serif;
    line-height: 1.6;
    color: #20332e;
    background: #f3f8f5;
}
main { max-width: 480px; margin: auto; }
.controls { display: grid; gap: 12px; }
label { display: grid; gap: 4px; }
input, select, textarea, button {
    box-sizing: border-box;
    width: 100%;
    padding: 10px;
    font: inherit;
    border: 1px solid #365f4d;
    border-radius: 8px;
}
button { color: white; background: #365f4d; cursor: pointer; }
:focus-visible { outline: 3px solid #155ab6; outline-offset: 3px; }
.result { padding: 16px; border-radius: 8px; background: white; }
`,
            javascript: `const temperature = document.querySelector("#temperature");
const unit = document.querySelector("#unit");
const output = document.querySelector("#converted");
function convert() {
    if (!temperature.validity.valid || temperature.value === "") {
        output.textContent = "Enter a valid temperature.";
        return;
    }
    const value = Number(temperature.value);
    const celsius = unit.value === "celsius";
    const converted = celsius ? value * 9 / 5 + 32 : (value - 32) * 5 / 9;
    output.textContent = Number.isFinite(converted)
        ? Number(converted.toFixed(2)) + (celsius ? " °F" : " °C")
        : "Temperature is outside the supported number range.";
}
temperature.addEventListener("input", convert);
unit.addEventListener("change", convert);`,
        },
    },
    {
        id: "text-counter",
        name: "Text counter",
        description: "Count words and Unicode code points while typing.",
        sources: {
            html: `<main>
    <h1>Text counter</h1>
    <label for="text">Write something</label>
    <textarea id="text" rows="6" placeholder="Start typing..."></textarea>
    <p class="result" id="counts" role="status">0 characters · 0 words</p>
    <p>Characters are counted as Unicode code points. Combined emoji can contain several.</p>
    <button id="clear" type="button">Clear text</button>
</main>`,
            css: `body {
    margin: 0;
    padding: 24px;
    font-family: system-ui, sans-serif;
    line-height: 1.6;
    color: #20332e;
    background: #f3f8f5;
}
main { max-width: 480px; margin: auto; }
.controls { display: grid; gap: 12px; }
label { display: grid; gap: 4px; }
input, select, textarea, button {
    box-sizing: border-box;
    width: 100%;
    padding: 10px;
    font: inherit;
    border: 1px solid #365f4d;
    border-radius: 8px;
}
button { color: white; background: #365f4d; cursor: pointer; }
:focus-visible { outline: 3px solid #155ab6; outline-offset: 3px; }
.result { padding: 16px; border-radius: 8px; background: white; }
`,
            javascript: `const text = document.querySelector("#text");
const counts = document.querySelector("#counts");
function count() {
    const trimmed = text.value.trim();
    const words = trimmed ? trimmed.split(/\\s+/u).length : 0;
    counts.textContent = Array.from(text.value).length + " characters · " + words + " words";
}
text.addEventListener("input", count);
document.querySelector("#clear").addEventListener("click", () => {
    text.value = "";
    count();
    text.focus();
});`,
        },
    },
    {
        id: "theme-switcher",
        name: "Theme switcher",
        description: "Switch a page theme using CSS variables and a toggle.",
        sources: {
            html: `<main>
    <h1>Theme switcher</h1>
    <p>This theme only changes the example inside Preview.</p>
    <button id="theme" type="button" aria-pressed="false">Dark theme</button>
    <article><h2>A small change in mood</h2><p>CSS variables keep your colors in one place.</p></article>
</main>`,
            css: `body {
    margin: 0;
    padding: 24px;
    font-family: system-ui, sans-serif;
    line-height: 1.6;
    color: #20332e;
    background: #f3f8f5;
}
main { max-width: 480px; margin: auto; }
.controls { display: grid; gap: 12px; }
label { display: grid; gap: 4px; }
input, select, textarea, button {
    box-sizing: border-box;
    width: 100%;
    padding: 10px;
    font: inherit;
    border: 1px solid #365f4d;
    border-radius: 8px;
}
button { color: white; background: #365f4d; cursor: pointer; }
:focus-visible { outline: 3px solid #155ab6; outline-offset: 3px; }
.result { padding: 16px; border-radius: 8px; background: white; }

body { --surface: #ffffff; --ink: #20332e; --page: #f3f8f5; background: var(--page); color: var(--ink); }
body.dark { --surface: #29332f; --ink: #e6f1eb; --page: #18231d; color-scheme: dark; }
article { padding: 20px; margin-top: 20px; border-radius: 12px; background: var(--surface); }
`,
            javascript: `const button = document.querySelector("#theme");
button.addEventListener("click", () => {
    const dark = document.body.classList.toggle("dark");
    button.setAttribute("aria-pressed", String(dark));
});`,
        },
    },
]

export const templateCatalog = Object.freeze(templates.map(template => Object.freeze({ ...template, sources: Object.freeze(template.sources) })))
export const findTemplate = id => templateCatalog.find(template => template.id === id)
