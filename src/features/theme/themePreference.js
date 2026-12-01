export const THEME_OPTIONS = ["system", "light", "dark"]
export const THEME_STORAGE_KEY = "visualizerLab.theme"

export function getSavedTheme() {
    try {
        const savedTheme = localStorage.getItem(THEME_STORAGE_KEY)
        return THEME_OPTIONS.includes(savedTheme) ? savedTheme : "system"
    } catch {
        return "system"
    }
}

// Keep the selected preference and resolved theme separate for the CSS palette.
export function watchThemePreference(preference) {
    const systemTheme = window.matchMedia("(prefers-color-scheme: dark)")
    function applyTheme() {
        const resolved = systemTheme.matches ? "dark" : "light"
        document.documentElement.dataset.theme = preference === "system" ? resolved : preference
        document.documentElement.dataset.themePreference = preference
    }

    applyTheme()
    if (preference === "system") systemTheme.addEventListener("change", applyTheme)
    return () => systemTheme.removeEventListener("change", applyTheme)
}
