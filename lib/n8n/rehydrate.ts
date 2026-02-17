// Utility to rehydrate n8n's compact, array-indexed execution payload into
// a regular object graph. The payload is an array ("heap") where strings
// containing numeric indices (e.g. "24") reference other entries in the array.
//
// We resolve all references recursively with memoization and basic cycle
// protection. The rehydrated root is assumed to be heap[0].

const NUMERIC_REF_REGEX = /^[0-9]+$/

export function rehydrateIndexedJson(heapLike: unknown): unknown {
    if (!Array.isArray(heapLike)) return heapLike

    const heap = heapLike as unknown[]
    const memo = new Map<number, unknown>()
    const resolving = new Set<number>()

    const toIndex = (value: unknown): number | null => {
        if (typeof value === 'number' && Number.isInteger(value)) return value
        if (typeof value !== 'string') return null
        if (!NUMERIC_REF_REGEX.test(value)) return null
        const idx = Number(value)
        return idx >= 0 && idx < heap.length ? idx : null
    }

    const resolveRef = (index: number): unknown => {
        if (memo.has(index)) return memo.get(index)
        if (resolving.has(index)) return heap[index]
        resolving.add(index)
        const resolved = resolveValue(heap[index])
        resolving.delete(index)
        memo.set(index, resolved)
        return resolved
    }

    const resolveValue = (value: unknown): unknown => {
        const idx = toIndex(value)
        if (idx !== null) return resolveRef(idx)

        if (Array.isArray(value)) {
            return value.map((v) => resolveValue(v))
        }

        if (value && typeof value === 'object') {
            const output: Record<string, unknown> = {}
            for (const [key, v] of Object.entries(value as Record<string, unknown>)) {
                output[key] = resolveValue(v)
            }
            return output
        }

        return value
    }

    return resolveRef(0)
}
