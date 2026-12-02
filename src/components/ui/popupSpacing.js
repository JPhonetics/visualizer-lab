export function getPopupGap() {
    return Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--popup-gap"))
}

export function getPopupInlineBounds(boundary) {
    const gap = getPopupGap()
    const left = Math.max(0, boundary?.getBoundingClientRect().left ?? 0) + gap
    return { left, right: document.documentElement.clientWidth - gap }
}

export function placePopup(popup, x, y, boundary) {
    const viewport = document.documentElement
    const edge = getPopupGap()
    const { left, right } = getPopupInlineBounds(boundary)
    if (boundary) popup.style.maxWidth = `${Math.max(0, right - left)}px`
    popup.style.left = `${Math.max(left, Math.min(x, right - popup.offsetWidth))}px`
    popup.style.top = `${Math.max(edge, Math.min(y, viewport.clientHeight - popup.offsetHeight - edge))}px`
}
