import { useEffect, useId, useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"

import Button from "../../components/ui/Button.jsx"
import CloseIcon from "../../components/ui/CloseIcon.jsx"
import { getPopupGap, placePopup } from "../../components/ui/popupSpacing.js"
import { colorCodes, colorNames, cssColor, cssColorNames, wheelColor, wheelPoint } from "./colorPicker.js"

const channels = ["Red", "Green", "Blue"]
const moves = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }

async function copyCode(value) {
    try {
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(value)
            return true
        }
    } catch {
        // Try the selection-based fallback when browser permissions deny clipboard access.
    }
    const previousFocus = document.activeElement
    const text = document.createElement("textarea")
    text.value = value
    text.style.cssText = "position:fixed;opacity:0;pointer-events:none"
    document.body.append(text)
    text.select()
    try {
        return document.execCommand("copy")
    } catch {
        return false
    } finally {
        text.remove()
        previousFocus?.focus()
    }
}

function ColorNameField({ inputRef, name, rgb, onSelect }) {
    const listId = useId()
    const inputId = `${listId}-input`
    const [query, setQuery] = useState(null)
    const [active, setActive] = useState(-1)
    const shown = query !== null
    const matches = shown ? cssColorNames.filter(value => value.includes(query.trim().toLowerCase())) : []
    const activeId = matches[active] ? `${listId}-${matches[active]}` : undefined

    useEffect(() => {
        if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: "nearest" })
    }, [activeId])

    function close() {
        setQuery(null)
        setActive(-1)
    }

    function select(value) {
        onSelect(value)
        close()
    }

    return (
        <div className="editor-color-selection">
            <label htmlFor={inputId}>Color</label>
            <span className="editor-color-select" style={{ "--swatch": rgb }}>
                <input id={inputId} ref={inputRef} role="combobox" aria-autocomplete="list" aria-expanded={shown} aria-controls={shown ? listId : undefined}
                    aria-activedescendant={activeId} autoComplete="off" spellCheck={false}
                    value={query ?? (name || "Custom color")} placeholder={name || "Custom color"}
                    onFocus={event => event.currentTarget.select()} onClick={() => { if (!shown) setQuery("") }}
                    onChange={event => { setQuery(event.target.value); setActive(0) }} onBlur={close}
                    onKeyDown={event => {
                        if (event.key === "Escape" && shown) {
                            event.stopPropagation()
                            close()
                        } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                            event.preventDefault()
                            const count = shown ? matches.length : cssColorNames.length
                            if (!shown) setQuery("")
                            const step = event.key === "ArrowDown" ? 1 : -1
                            const next = active < 0 ? (step === 1 ? 0 : count - 1) : active + step
                            setActive(count ? (next + count) % count : -1)
                        } else if (event.key === "Enter" && shown && matches.length) {
                            event.preventDefault()
                            select(matches[active] ?? matches[0])
                        }
                    }} />
                {shown && <span id={listId} className="editor-color-options" role="listbox" aria-label="Colors">
                    {matches.map((value, index) => <span key={value} id={`${listId}-${value}`} role="option" aria-selected={value === name}
                        data-active={index === active || undefined} style={{ "--swatch": value }}
                        onMouseDown={event => event.preventDefault()} onClick={() => select(value)}>{value}</span>)}
                    {!matches.length && <span role="status">No matching colors</span>}
                </span>}
            </span>
        </div>
    )
}

export default function ColorPicker() {
    const [open, setOpen] = useState(false)
    const [color, setColor] = useState([255, 255, 255, 1])
    const [chosenName, setChosenName] = useState("")
    const [draft, setDraft] = useState(null)
    const [channelDraft, setChannelDraft] = useState(null)
    const [copyFeedback, setCopyFeedback] = useState(null)
    const trigger = useRef(null)
    const popup = useRef(null)
    const dropdown = useRef(null)
    const drag = useRef(null)
    const moved = useRef(false)
    const popupId = useId()
    const titleId = useId()
    const { hex, rgb } = colorCodes(color)
    const codes = { hex, rgb }
    const feedback = copyFeedback && codes[copyFeedback.field] === copyFeedback.value ? copyFeedback : null
    const names = open ? colorNames(color) : []
    const name = names.includes(chosenName) ? chosenName : names[0] ?? ""
    const [x, y] = wheelPoint(color)

    useLayoutEffect(() => {
        if (!open) return
        function position() {
            if (moved.current) {
                const { left, top } = popup.current.getBoundingClientRect()
                placePopup(popup.current, left, top)
                return
            }
            const { left, right, top, bottom } = trigger.current.getBoundingClientRect()
            const { width, height } = popup.current.getBoundingClientRect()
            const gap = getPopupGap()
            const below = bottom + gap
            const above = top - gap - height
            placePopup(popup.current, (left + right - width) / 2,
                below + height <= document.documentElement.clientHeight - gap ? below : above,
                trigger.current.closest(".editor-panel"))
        }
        moved.current = false
        position()
        dropdown.current.focus()
        const observer = new ResizeObserver(position)
        observer.observe(document.documentElement)
        observer.observe(popup.current)
        return () => observer.disconnect()
    }, [open])

    useEffect(() => {
        if (!open) return
        function outside(event) {
            if (!popup.current?.contains(event.target) && !trigger.current?.contains(event.target)) {
                setOpen(false)
                setDraft(null)
                setChannelDraft(null)
                setCopyFeedback(null)
            }
        }
        document.addEventListener("pointerdown", outside)
        return () => document.removeEventListener("pointerdown", outside)
    }, [open])

    function close() {
        setOpen(false)
        setDraft(null)
        setChannelDraft(null)
        setCopyFeedback(null)
        trigger.current.focus()
    }

    function pick(event) {
        const { left, top, width, height } = event.currentTarget.getBoundingClientRect()
        const next = wheelColor((event.clientX - left) / width * 2 - 1, (event.clientY - top) / height * 2 - 1)
        setColor(previous => [...next, previous[3]])
        setDraft(null)
    }

    function move(x, y) {
        moved.current = true
        placePopup(popup.current, x, y)
    }

    function updateCode(field, text) {
        const next = field === "hex" && !text.trim().startsWith("#") ? null : cssColor(text)
        setDraft({ field, text, valid: Boolean(next) })
        if (next) setColor(next)
    }

    function updateChannel(index, value) {
        setColor(previous => previous.map((channel, channelIndex) => channelIndex === index ? value : channel))
        setDraft(null)
    }

    function commitChannel() {
        if (!channelDraft) return
        const { index, text } = channelDraft
        if (text !== "") updateChannel(index, Math.min(255, Number(text)))
        setChannelDraft(null)
    }
    return (
        <>
            <Button ref={trigger} className="icon-button" aria-label="Color picker" title="Color picker" aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? popupId : undefined}
                onClick={() => open ? close() : setOpen(true)}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 3a9 9 0 1 0 0 18h1a1.8 1.8 0 0 0 1.4-2.9A1.8 1.8 0 0 1 15.8 15H18a3 3 0 0 0 3-3 9 9 0 0 0-9-9Z" />
                    <path fill="currentColor" stroke="none" d="M8.6 12a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 0 1 2.4 0Zm2-4a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 0 1 2.4 0Zm4.6-.8a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 0 1 2.4 0Zm3.3 3a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 0 1 2.4 0Z" />
                </svg>
            </Button>
            {open && createPortal(
                <section ref={popup} id={popupId} className="editor-color-popup" role="dialog" aria-labelledby={titleId}
                    onKeyDown={event => {
                        if (event.key !== "Escape") return
                        event.stopPropagation()
                        close()
                    }}>
                    <header onPointerDown={event => {
                        if (event.button !== 0 || event.target.closest(".icon-button")) return
                        const { left, top } = popup.current.getBoundingClientRect()
                        drag.current = { id: event.pointerId, x: event.clientX - left, y: event.clientY - top }
                        event.currentTarget.setPointerCapture(event.pointerId)
                        event.preventDefault()
                    }} onPointerMove={event => {
                        const offset = drag.current
                        if (offset?.id === event.pointerId) move(event.clientX - offset.x, event.clientY - offset.y)
                    }} onLostPointerCapture={() => { drag.current = null }}>
                        <h2><button className="editor-color-grip" type="button" aria-label="Move Color picker with the arrow keys" title="Drag to move Color picker" onKeyDown={event => {
                            const delta = moves[event.key]
                            if (!delta) return
                            event.preventDefault()
                            const { left, top } = popup.current.getBoundingClientRect()
                            move(left + delta[0], top + delta[1])
                        }}><span id={titleId}>Color picker</span></button></h2>
                        <Button className="icon-button" aria-label="Close color picker" onClick={close}><CloseIcon /></Button>
                    </header>
                    <div className="editor-color-fields">
                        <ColorNameField inputRef={dropdown} name={name} rgb={rgb} onSelect={value => {
                            const next = cssColor(value)
                            if (!next) return
                            setChosenName(value)
                            setColor(next)
                            setDraft(null)
                        }} />
                        <div className="editor-color-palette">
                            <div className="editor-color-wheel" aria-hidden="true" onPointerDown={event => {
                                if (event.button !== 0) return
                                event.currentTarget.setPointerCapture(event.pointerId)
                                pick(event)
                            }} onPointerMove={event => {
                                if (event.currentTarget.hasPointerCapture(event.pointerId)) pick(event)
                            }}>
                                <span style={{ left: `${x}%`, top: `${y}%`, background: rgb }} />
                            </div>
                            <div className="editor-color-channels">
                                {channels.map((label, index) => (
                                    <div className="editor-color-channel" key={label}>
                                        <span>{label}</span>
                                        <input className="editor-color-channel-value" type="text" inputMode="numeric" aria-label={`${label} value`}
                                            readOnly={channelDraft?.index !== index}
                                            value={channelDraft?.index === index ? channelDraft.text : color[index]}
                                            onDoubleClick={event => {
                                                setChannelDraft({ index, text: String(color[index]) })
                                                event.currentTarget.select()
                                            }}
                                            onChange={event => setChannelDraft({ index, text: event.target.value.replace(/\D/g, "").slice(0, 3) })}
                                            onBlur={commitChannel}
                                            onKeyDown={event => {
                                                if (event.key === "Enter") {
                                                    event.preventDefault()
                                                    if (channelDraft?.index === index) event.currentTarget.blur()
                                                    else {
                                                        setChannelDraft({ index, text: String(color[index]) })
                                                        event.currentTarget.select()
                                                    }
                                                } else if (event.key === "Escape" && channelDraft?.index === index) {
                                                    event.stopPropagation()
                                                    setChannelDraft(null)
                                                }
                                            }} />
                                        <input type="range" min="0" max="255" step="1" value={color[index]} aria-label={label} onChange={event => {
                                            updateChannel(index, Number(event.currentTarget.value))
                                        }} />
                                    </div>
                                ))}
                            </div>
                        </div>
                        <div className="editor-color-codes">
                            {Object.entries(codes).map(([field, value]) => {
                                const label = field === "hex" ? "Hex" : "RGB"
                                const copied = feedback?.field === field && feedback.copied
                                return <div key={field} className="editor-color-code">
                                    <label htmlFor={`${popupId}-${field}`}>{label}</label>
                                    <input id={`${popupId}-${field}`} value={draft?.field === field ? draft.text : value}
                                        aria-invalid={draft?.field === field && !draft.valid || undefined}
                                        autoComplete="off" spellCheck={false}
                                        onFocus={event => event.currentTarget.select()}
                                        onBlur={() => setDraft(null)}
                                        onChange={event => updateCode(field, event.target.value)} />
                                    <Button className="icon-button" aria-label={`Copy ${label}`} title={`Copy ${label}`} onClick={async () => {
                                        const success = await copyCode(value)
                                        setCopyFeedback({ field, value, copied: success })
                                        if (!success) popup.current?.querySelector(`input[id="${popupId}-${field}"]`)?.select()
                                    }}>
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                            {copied ? <path className="editor-color-copy-check" d="m5 12 4 4L19 6" /> : <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>}
                                        </svg>
                                    </Button>
                                </div>
                            })}
                        </div>
                        <span className="editor-color-copy-status" role="status">
                            {feedback && (feedback.copied ? `${feedback.field.toUpperCase()} copied` : "Copy unavailable. Press Ctrl+C or Command+C.")}
                        </span>
                    </div>
                </section>, document.body,
            )}
        </>
    )
}
