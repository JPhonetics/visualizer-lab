export const playIconPath = "M8 5l12 7-12 7Z"

export function PlayIcon() {
    return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
        strokeLinejoin="round" aria-hidden="true">
        <path d={playIconPath} />
    </svg>
}

export function RunIcon() {
    return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="16" cy="4.5" r="2" />
        <path d="m5 10 3-3 4 1 4 3 4-2M12 8l-2 5 5 2 2 6M10 13l-3 5H3" />
    </svg>
}

export function ResetIcon() {
    return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 4v6h6M4.5 10a8 8 0 1 1 1 7" />
    </svg>
}

export function QuizIcon() {
    return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 5H6a2 2 0 0 0-2 2v13a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V7a2 2 0 0 0-2-2h-3M9 13l2 2 4-4" />
        <rect x="9" y="3" width="6" height="4" rx="1" />
    </svg>
}
