import Button from "../ui/Button.jsx"

const defaultSupportUrl = "https://donate.stripe.com/eVq14pafJ7vY5yC9ro4Ni00"
const stripePaymentOrigins = new Set(["https://buy.stripe.com", "https://donate.stripe.com"])

function paymentLinkHref(value) {
    if (!value) return null

    try {
        const url = new URL(value)
        if (!stripePaymentOrigins.has(url.origin)) return null
        if (url.username || url.password || url.pathname === "/") return null
        return url.href
    } catch {
        return null
    }
}

export default function CoffeeSupport() {
    const href = paymentLinkHref(import.meta.env.VITE_STRIPE_SUPPORT_URL?.trim() || defaultSupportUrl)
    const icon = (
        <svg className="coffee-cup-icon" viewBox="0 0 24 24" stroke="#334155" strokeWidth="1.3" strokeLinejoin="round" aria-hidden="true">
            <path fill="#fff" d="M5.5 7.5h13l-1.7 13a1 1 0 0 1-1 .9H8.2a1 1 0 0 1-1-.9z" />
            <path fill="#fff" d="m5.2 5.5 1.5-2.6h10.6l1.5 2.6H20V8H4V5.5z" />
        </svg>
    )

    if (!href) {
        return <Button className="icon-button" aria-label="Support Visualizer Lab" title="Stripe support link is not set up yet" disabled>
            {icon}
        </Button>
    }

    return <a className="button button-default icon-button" href={href} target="_blank" rel="noopener noreferrer"
        aria-label="Support Visualizer Lab (opens in a new tab)" title="Support Visualizer Lab on Stripe">
        {icon}
    </a>
}
