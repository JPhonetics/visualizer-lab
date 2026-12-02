export function getPopupGap() {
    return Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--popup-gap"))
}

export function placePopup(popup, x, y) {
    const viewport = document.documentElement
    const edge = getPopupGap()
    popup.style.left = `${Math.max(edge, Math.min(x, viewport.clientWidth - popup.offsetWidth - edge))}px`
    popup.style.top = `${Math.max(edge, Math.min(y, viewport.clientHeight - popup.offsetHeight - edge))}px`
}
