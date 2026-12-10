import { render, screen } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"

import CoffeeSupport from "../../src/components/layout/CoffeeSupport.jsx"

afterEach(() => vi.unstubAllEnvs())

it("opens the configured Stripe payment page in a new tab", () => {
    const href = "https://buy.stripe.com/test_example123"
    vi.stubEnv("VITE_STRIPE_SUPPORT_URL", href)
    render(<CoffeeSupport />)

    const link = screen.getByRole("link", { name: "Support Visualizer Lab (opens in a new tab)" })
    expect(link).toHaveAttribute("href", href)
    expect(link).toHaveAttribute("target", "_blank")
    expect(link).toHaveAttribute("rel", "noopener noreferrer")
})

it("uses the public donation link when the build has no override", () => {
    vi.stubEnv("VITE_STRIPE_SUPPORT_URL", "")
    render(<CoffeeSupport />)

    const link = screen.getByRole("link", { name: "Support Visualizer Lab (opens in a new tab)" })
    expect(link).toHaveAttribute("href", "https://donate.stripe.com/eVq14pafJ7vY5yC9ro4Ni00")
})

it.each(["https://buy.stripe.com/", "https://buy.stripe.com.example/test_example123", "http://buy.stripe.com/test_example123"])(
    "disables the cup when the override is invalid (%s)",
    href => {
        vi.stubEnv("VITE_STRIPE_SUPPORT_URL", href)
        render(<CoffeeSupport />)

        expect(screen.getByRole("button", { name: "Support Visualizer Lab" })).toBeDisabled()
        expect(screen.queryByRole("link")).not.toBeInTheDocument()
    },
)
