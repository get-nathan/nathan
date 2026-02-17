export function applyDefaults(
    definitions: Array<{
        name: string
        properties: Array<{ name: string; default?: unknown }>
        extends?: string[]
    }>,
    typeName: string,
    current: Record<string, unknown>
): Record<string, unknown> {
    const merged: Record<string, unknown> = { ...current }
    const defMap = new Map(definitions.map((d) => [d.name, d]))

    const props: Array<{ name: string; default?: unknown }> = []
    const visit = (t?: string) => {
        if (!t) return
        const d = defMap.get(t)
        if (!d) return
        if (Array.isArray(d.extends)) {
            for (const x of d.extends) {
                visit(x)
            }
        }
        const list = d.properties || []
        for (const p of list) {
            if (!props.find((x) => x.name === p.name)) props.push(p)
        }
    }
    visit(typeName)

    for (const p of props) {
        if (!(p.name in merged) && p.default !== undefined) {
            merged[p.name] = p.default
        }
    }
    return merged
}
