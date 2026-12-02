const parsers = {
    html: { name: "html", plugins: () => [import("prettier/plugins/html")] },
    css: { name: "css", plugins: () => [import("prettier/plugins/postcss")] },
    javascript: { name: "babel", plugins: () => [import("prettier/plugins/babel"), import("prettier/plugins/estree")] },
}

export default async function formatEditorSource(language, source, cursorOffset) {
    const parser = parsers[language]
    const [{ formatWithCursor }, ...plugins] = await Promise.all([
        import("prettier/standalone"),
        ...parser.plugins(),
    ])
    return formatWithCursor(source, {
        parser: parser.name,
        plugins,
        cursorOffset,
        tabWidth: 4,
        htmlWhitespaceSensitivity: "css",
        bracketSameLine: true,
        embeddedLanguageFormatting: "off",
    })
}
