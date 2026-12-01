import { closeSearchPanel, findNext, findPrevious, getSearchQuery, replaceAll, replaceNext, SearchQuery, setSearchQuery } from "@codemirror/search"
import { runScopeHandlers } from "@codemirror/view"

const MATCH_LIMIT = 1000

function matchSummary(state, query) {
    if (!query.valid) return { total: 0, selected: 0 }
    const selection = state.selection.main
    const cursor = query.getCursor(state)
    let total = 0
    let selected = 0
    for (let match = cursor.next(); !match.done && total <= MATCH_LIMIT; match = cursor.next()) {
        total++
        if (selection.from === match.value.from && selection.to === match.value.to) selected = total
    }
    return { total, selected }
}

// Use CodeMirror's query, navigation, and replacement commands with our layout.
export default function createSearchPanel(view) {
    const dom = document.createElement("div")
    dom.className = "cm-search project-search-panel"
    dom.innerHTML = `
        <div class="project-search-find">
            <input type="text" name="find" placeholder="Find" aria-label="Find" main-field>
            <div class="project-search-options" role="group" aria-label="Find options">
                <label title="Match case"><input type="checkbox" name="case" aria-label="Match case"><span aria-hidden="true">Aa</span></label>
                <label title="Match whole word"><input type="checkbox" name="word" aria-label="Match whole word"><span aria-hidden="true">W</span></label>
                <label title="Use regular expressions"><input type="checkbox" name="regexp" aria-label="Use regular expressions"><span aria-hidden="true">.*</span></label>
            </div>
        </div>
        <input type="text" name="replace" placeholder="Replace" aria-label="Replace">
        <div class="project-search-navigation">
            <span role="status"></span>
            <button type="button" name="previous" aria-label="Previous match" title="Previous match">↑</button>
            <button type="button" name="next" aria-label="Next match" title="Next match">↓</button>
        </div>
        <div class="project-search-actions">
            <button type="button" name="replace-one">Replace</button>
            <button type="button" name="replace-all">Replace all</button>
            <button type="button" name="reset">Reset</button>
            <button type="button" name="close">Close</button>
        </div>
    `
    const fields = {
        search: dom.querySelector('[name="find"]'),
        replace: dom.querySelector('[name="replace"]'),
        caseSensitive: dom.querySelector('[name="case"]'),
        wholeWord: dom.querySelector('[name="word"]'),
        regexp: dom.querySelector('[name="regexp"]'),
    }
    const status = dom.querySelector('[role="status"]')
    const matchButtons = [...dom.querySelectorAll('button[name="previous"], button[name="next"], button[name^="replace-"]')]

    function sync() {
        const query = getSearchQuery(view.state)
        for (const [name, field] of Object.entries(fields)) {
            if (field.type === "checkbox") field.checked = query[name]
            else if (field.value !== query[name]) field.value = query[name]
        }

        const { total, selected } = matchSummary(view.state, query)
        const count = total > MATCH_LIMIT ? `${MATCH_LIMIT}+` : total
        const message = `${selected} of ${count} ${total === 1 ? "match" : "matches"}`
        if (status.textContent !== message) status.textContent = message
        if (total === 0 && matchButtons.includes(document.activeElement)) fields.search.focus()
        for (const button of matchButtons) button.disabled = total === 0
    }

    dom.addEventListener("input", () => {
        const config = Object.fromEntries(Object.entries(fields).map(([name, field]) => [
            name, field.type === "checkbox" ? field.checked : field.value,
        ]))
        view.dispatch({ effects: setSearchQuery.of(new SearchQuery(config)) })
    })
    const commands = {
        previous: findPrevious,
        next: findNext,
        "replace-one": replaceNext,
        "replace-all": replaceAll,
        close: closeSearchPanel,
        reset: () => {
            view.dispatch({ effects: setSearchQuery.of(new SearchQuery({ search: "" })) })
            fields.search.focus()
        },
    }
    for (const button of dom.querySelectorAll("button")) {
        button.addEventListener("click", () => commands[button.name](view))
    }
    dom.addEventListener("keydown", event => {
        if (runScopeHandlers(view, event, "search-panel")) {
            event.preventDefault()
        } else if (event.key === "Enter" && event.target === fields.search) {
            event.preventDefault()
            if (event.shiftKey) findPrevious(view)
            else findNext(view)
        } else if (event.key === "Enter" && event.target === fields.replace) {
            event.preventDefault()
            replaceNext(view)
        }
    })

    return {
        dom,
        top: true,
        mount() {
            sync()
            fields.search.focus()
            fields.search.select()
        },
        update(update) {
            if (update.docChanged || update.selectionSet || getSearchQuery(update.startState) !== getSearchQuery(update.state)) sync()
        },
    }
}
