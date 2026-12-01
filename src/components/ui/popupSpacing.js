export function getPopupGap() {
    return Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--popup-gap"))
}
