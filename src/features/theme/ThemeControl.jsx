import { useEffect, useState } from "react"

import Button from "../../components/ui/Button.jsx"
import { getSavedTheme, THEME_OPTIONS, THEME_STORAGE_KEY, watchThemePreference } from "./themePreference.js"

// ==============================
// THEME CONTROL
// ==============================

// Summary:
// ThemeControl manages the application's color theme.
//
// The user can cycle between:
//
// System
// Light
// Dark
//
// "System" follows the operating system/browser preference.
//
// Key concepts:
//
// useState
// -> stores the user's selected theme preference.
//
// useEffect
// -> applies the selected theme to the document and watches
//    the operating system when System mode is selected.
//
// localStorage
// -> remembers the user's theme after a browser refresh.
//
// matchMedia()
// -> browser API used to check whether the operating system
//    currently prefers dark mode.
//
// Used by:
// TopBar.jsx
//
// Uses:
// Button.jsx
//
// See:
// src/index.css
// -> defines the actual Light and Dark CSS variables.


function ThemeControl() {

    // ==============================
    // THEME PREFERENCE STATE
    // ==============================

    // We use a lazy useState initializer here.
    //
    // React calls getSavedTheme() when this component is first
    // created instead of calling it during every render.

    const [themePreference, setThemePreference] = useState(
        getSavedTheme,
    )


    useEffect(() => {
        const stopWatching = watchThemePreference(themePreference)
        try {
            localStorage.setItem(THEME_STORAGE_KEY, themePreference)
        } catch {
            // Theme still works for this session when storage is unavailable.
        }
        return stopWatching
    }, [themePreference])


    // ==============================
    // CYCLE THEME
    // ==============================

    // Each click moves to the next option:
    //
    // System -> Light -> Dark -> System
    //
    // indexOf() finds the current theme's position.
    //
    // % THEME_OPTIONS.length wraps us back to index 0 after
    // reaching the final option.

    function handleThemeChange() {
        const currentIndex = THEME_OPTIONS.indexOf(
            themePreference,
        )

        const nextIndex =
            (currentIndex + 1) % THEME_OPTIONS.length

        setThemePreference(
            THEME_OPTIONS[nextIndex],
        )
    }


    // ==============================
    // THEME ICON
    // ==============================

    // We derive the icon directly from themePreference.
    //
    // This does not need another useState because the value can
    // always be calculated from existing state.

    const themeIcon = {
        dark: "☾",
        light: "☀",
        system: "◐",
    }[themePreference]


    // Capitalize the first letter for tooltips:
    //
    // system
    // -> System

    const themeLabel =
        themePreference.charAt(0).toUpperCase()
        + themePreference.slice(1)


    return (
        <Button
            className="icon-button"
            title={`Theme: ${themeLabel}`}
            aria-label={`Theme: ${themeLabel}. Click to change theme.`}
            onClick={handleThemeChange}
        >
            {themeIcon}
        </Button>
    )
}

export default ThemeControl