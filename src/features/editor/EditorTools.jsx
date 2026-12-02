import Button from "../../components/ui/Button.jsx"
import FontSizeControl from "./FontSizeControl.jsx"

function ToolIcon({ path }) {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={path} />
        </svg>
    )
}

export function EditorTextSize({ fontSize, onFontSizeChange }) {
    return (
        <FontSizeControl fontSize={fontSize} onFontSizeChange={onFontSizeChange}>
            <ToolIcon path="m2 20 5-16 5 16M4 14h6M15 7h7M18.5 3.5v7M15 17h7" />
        </FontSizeControl>
    )
}

export default function FormatCodeButton({ onFormat, formatting }) {
    return (
        <Button className="icon-button editor-tool-button" aria-label="Format code" title="Format the active language" disabled={formatting} onClick={onFormat}>
            <ToolIcon path="M10 5h11M10 10h8M10 15h11M10 20h8M3 6l-2 6 2 6M6 6l2 6-2 6" />
        </Button>
    )
}
