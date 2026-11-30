import { expect, it, vi } from "vitest"

import createUuid from "../../src/utils/createUuid.js"

it("uses native randomUUID when the browser provides it", () => {
    const randomUUID = vi.fn(() => "12345678-1234-4234-8234-123456789abc")
    vi.stubGlobal("crypto", { randomUUID })
    expect(createUuid()).toBe("12345678-1234-4234-8234-123456789abc")
    expect(randomUUID).toHaveBeenCalledOnce()
})

it("creates a version 4 UUID when randomUUID is unavailable on an HTTP origin", () => {
    const bytes = Uint8Array.from({ length: 16 }, (_, index) => index)
    vi.stubGlobal("crypto", { getRandomValues: target => { target.set(bytes); return target } })
    expect(createUuid()).toBe("00010203-0405-4607-8809-0a0b0c0d0e0f")
})

it("reports unavailable generation when Web Crypto is blocked", () => {
    vi.stubGlobal("crypto", {})
    expect(createUuid()).toBeNull()
})
