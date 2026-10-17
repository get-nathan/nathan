import Text from '@/components/base/Text'
import type { CredentialDefinition, CredentialProperty } from '@/lib/types'
import { COLORS } from '@/theme/colors'
import { useCallback, useMemo } from 'react'
import { Switch, TextInput, TouchableOpacity, View } from 'react-native'
import ContextMenu from 'react-native-context-menu-view'

type Props = {
    typeName: string
    definitions: CredentialDefinition[]
    value: Record<string, unknown>
    onChange: (next: Record<string, unknown>) => void
    isCloudDeployment?: boolean
}

export default function CredentialForm({
    typeName,
    definitions,
    value,
    onChange,
    isCloudDeployment = false,
}: Props) {
    const mergedProps = useMemo(
        () => getMergedCredentialProperties(definitions, typeName),
        [definitions, typeName]
    )

    const setField = useCallback(
        (name: string, v: unknown) => {
            onChange({
                ...value,
                [name]: v,
            })
        },
        [onChange, value]
    )

    const overwrittenProperties = useMemo(() => {
        const def = definitions.find((d) => d.name === typeName)
        return (def as any)?.__overwrittenProperties || []
    }, [definitions, typeName])

    const rows = useMemo(() => {
        const filtered = mergedProps
            .filter((p) => p.type !== 'hidden')
            .filter((p) => !overwrittenProperties.includes(p.name))
            .filter((p) => evaluateDisplayOptions(p, value, isCloudDeployment))

        // If after overrides only notices remain, hide them
        if (filtered.every((p) => p.type === 'notice')) {
            return []
        }

        return filtered
    }, [mergedProps, value, overwrittenProperties, isCloudDeployment])

    return (
        <View style={{ flexDirection: 'column', gap: 12 }}>
            {rows.map((prop) => (
                <FieldRow
                    key={prop.name}
                    prop={prop}
                    value={value[prop.name]}
                    onChange={(v) => setField(prop.name, v)}
                />
            ))}
        </View>
    )
}

function FieldRow({
    prop,
    value,
    onChange,
}: {
    prop: CredentialProperty
    value: unknown
    onChange: (v: unknown) => void
}) {
    const label = prop.displayName || prop.name

    return (
        <View style={{ gap: 8 }}>
            <Text style={{ fontSize: 14, color: COLORS.text }}>{label}</Text>
            {prop.description ? (
                <Text style={{ fontSize: 12, color: COLORS.textMuted }}>{prop.description}</Text>
            ) : null}
            <View>{renderInput(prop, value, onChange)}</View>
            {prop.hint ? (
                <Text style={{ fontSize: 12, color: COLORS.textMuted }}>{prop.hint}</Text>
            ) : null}
        </View>
    )
}

function renderInput(prop: CredentialProperty, value: unknown, onChange: (v: unknown) => void) {
    switch (prop.type) {
        case 'string': {
            const isPassword = !!(prop.typeOptions && (prop.typeOptions as any).password)
            return (
                <TextInput
                    value={(value as string) ?? ''}
                    onChangeText={(t) => onChange(t)}
                    placeholder={(prop.placeholder as string) || ''}
                    secureTextEntry={isPassword}
                    placeholderTextColor={COLORS.textMuted}
                    // values are hosts, usernames and keys; iOS would capitalize and "fix" them
                    autoCapitalize="none"
                    autoCorrect={false}
                    style={{
                        borderRadius: 8,
                        paddingHorizontal: 12,
                        paddingVertical: 12,
                        backgroundColor: COLORS.bgLevel2,
                        color: COLORS.text,
                    }}
                />
            )
        }
        case 'json': {
            let text = ''
            try {
                if (typeof value === 'string') text = value
                else if (value && typeof value === 'object') text = JSON.stringify(value, null, 2)
            } catch (_e) {}
            return (
                <TextInput
                    value={text}
                    onChangeText={(t) => onChange(t)}
                    placeholder={(prop.placeholder as string) || ''}
                    placeholderTextColor={COLORS.textMuted}
                    autoCapitalize="none"
                    autoCorrect={false}
                    multiline={true}
                    style={{
                        borderRadius: 8,
                        paddingHorizontal: 12,
                        paddingVertical: 12,
                        backgroundColor: COLORS.bgLevel2,
                        color: COLORS.text,
                        minHeight: 120,
                    }}
                />
            )
        }
        case 'number': {
            return (
                <TextInput
                    value={typeof value === 'number' ? String(value) : ((value as string) ?? '')}
                    onChangeText={(t) => {
                        // Allow expressions starting with '='
                        if (t.trim().startsWith('=')) {
                            onChange(t)
                        } else {
                            const n = Number(t)
                            if (Number.isNaN(n)) onChange(t)
                            else onChange(n)
                        }
                    }}
                    placeholder={(prop.placeholder as string) || ''}
                    placeholderTextColor={COLORS.textMuted}
                    style={{
                        borderRadius: 8,
                        paddingHorizontal: 12,
                        paddingVertical: 12,
                        backgroundColor: COLORS.bgLevel2,
                        color: COLORS.text,
                    }}
                />
            )
        }
        case 'multiOptions': {
            const options = prop.options || []
            const selected: string[] = Array.isArray(value) ? (value as string[]) : []
            const toggle = (val: string) => {
                const set = new Set(selected)
                if (set.has(val)) set.delete(val)
                else set.add(val)
                onChange(Array.from(set))
            }
            return (
                <View style={{ gap: 8 }}>
                    {options.map((opt) => {
                        const isSelected = selected.includes(opt.value)
                        return (
                            <TouchableOpacity
                                key={opt.value}
                                onPress={() => toggle(opt.value)}
                                style={{
                                    paddingHorizontal: 12,
                                    paddingVertical: 12,
                                    borderRadius: 8,
                                    backgroundColor: isSelected ? COLORS.bgLevel2 : COLORS.bgLevel1,
                                }}
                            >
                                <Text style={{ color: COLORS.text }}>
                                    {isSelected ? '✓ ' : ''}
                                    {opt.name}
                                </Text>
                            </TouchableOpacity>
                        )
                    })}
                </View>
            )
        }
        case 'boolean': {
            return (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Switch
                        value={!!value}
                        onValueChange={(v) => onChange(v)}
                        trackColor={{ true: COLORS.info, false: COLORS.bgLevel2 }}
                        thumbColor={COLORS.white}
                    />
                    <Text>{(value as boolean) ? 'Enabled' : 'Disabled'}</Text>
                </View>
            )
        }
        case 'options': {
            const options = prop.options || []
            const selected = options.find((o) => o.value === value)
            return (
                <ContextMenu
                    dropdownMenuMode={true}
                    actions={options.map((o) => ({
                        title: o.name,
                        subtitle: o.description,
                    }))}
                    onPress={(e) => {
                        console.log(e.nativeEvent.name)
                        onChange(options.find((o) => o.name === e.nativeEvent.name)?.value)
                    }}
                >
                    <TouchableOpacity
                        style={{
                            borderRadius: 8,
                            paddingHorizontal: 12,
                            paddingVertical: 12,
                            backgroundColor: COLORS.bgLevel2,
                        }}
                    >
                        <Text style={{ color: COLORS.text }}>
                            {selected ? selected.name : 'Select...'}
                        </Text>
                    </TouchableOpacity>
                </ContextMenu>
            )
        }
        case 'notice': {
            return (
                <View
                    style={{
                        borderLeftWidth: 2,
                        borderLeftColor: COLORS.textMuted,
                        paddingLeft: 10,
                    }}
                >
                    <Text style={{ color: COLORS.textMuted }} full={true}>
                        {String(prop.description || '')}
                    </Text>
                </View>
            )
        }
        default: {
            return (
                <TextInput
                    value={(value as string) ?? ''}
                    onChangeText={(t) => onChange(t)}
                    placeholder={(prop.placeholder as string) || ''}
                    placeholderTextColor={COLORS.textMuted}
                    autoCapitalize="none"
                    autoCorrect={false}
                    style={{
                        borderRadius: 8,
                        paddingHorizontal: 12,
                        paddingVertical: 12,
                        backgroundColor: COLORS.bgLevel2,
                        color: COLORS.text,
                    }}
                />
            )
        }
    }
}

function getMergedCredentialProperties(
    definitions: CredentialDefinition[],
    typeName: string
): CredentialProperty[] {
    const def = definitions.find((d) => d.name === typeName)
    if (!def) return []
    const acc: Map<string, CredentialProperty> = new Map()

    // Parent-precedence merge: add properties only if name not already present
    const addIfMissing = (props: CredentialProperty[]) => {
        for (const p of props) {
            if (!acc.has(p.name)) {
                acc.set(p.name, p)
            }
        }
    }

    const visit = (d: CredentialDefinition | undefined) => {
        if (!d) return
        // Visit parents first (so they get precedence)
        if (Array.isArray(d.extends)) {
            for (const base of d.extends) {
                const baseDef = definitions.find((x) => x.name === base)
                visit(baseDef)
            }
        }
        // Then add this definition's properties
        addIfMissing(d.properties || [])
    }

    visit(def)
    return Array.from(acc.values())
}

export function getCredentialProperties(
    definitions: CredentialDefinition[],
    typeName: string
): CredentialProperty[] {
    return getMergedCredentialProperties(definitions, typeName)
}

function getByPath(obj: Record<string, unknown>, path: string): unknown {
    if (!obj) return undefined
    const parts = path.split('.')
    let cur: any = obj
    for (const p of parts) {
        if (cur == null) return undefined
        cur = cur[p]
    }
    return cur
}

function evaluateDisplayOptions(
    prop: CredentialProperty,
    values: Record<string, unknown>,
    isCloudDeployment: boolean
): boolean {
    const opts: any = prop.displayOptions || {}

    // hideOnCloud
    if (opts.hideOnCloud && isCloudDeployment) return false

    // show: all keys must match
    if (opts.show) {
        for (const key of Object.keys(opts.show)) {
            const expected = opts.show[key]
            const current = getByPath(values, key)

            if (Array.isArray(expected)) {
                if (Array.isArray(current)) {
                    // Need intersection
                    const set = new Set(expected)
                    if (!current.some((c) => set.has(c))) return false
                } else if (!expected.includes(current as any)) {
                    return false
                }
            } else if (expected !== null && typeof expected === 'object') {
                // Unsupported complex condition, require strict equality
                if (JSON.stringify(expected) !== JSON.stringify(current)) return false
            } else if (expected !== current) return false
        }
    }

    // hide: any key match hides
    if (opts.hide) {
        for (const key of Object.keys(opts.hide)) {
            const disallowed = opts.hide[key]
            const current = getByPath(values, key)

            if (Array.isArray(disallowed)) {
                if (Array.isArray(current)) {
                    const set = new Set(disallowed)
                    if (current.some((c) => set.has(c))) return false
                } else if (disallowed.includes(current as any)) {
                    return false
                }
            } else if (disallowed !== null && typeof disallowed === 'object') {
                if (JSON.stringify(disallowed) === JSON.stringify(current)) return false
            } else if (disallowed === current) return false
        }
    }

    return true
}

export function computeRequiredPropertiesFilled(
    definitions: CredentialDefinition[],
    typeName: string,
    values: Record<string, unknown>
): boolean {
    const props = getMergedCredentialProperties(definitions, typeName)
    const def = definitions.find((d) => d.name === typeName)
    const overwrittenProperties = (def as any)?.__overwrittenProperties || []

    for (const p of props) {
        if (!p.required) continue
        if (p.type === 'hidden') continue
        if (overwrittenProperties.includes(p.name)) continue
        if (!evaluateDisplayOptions(p, values, false)) continue

        const v = values[p.name]

        if (p.type === 'string') {
            if (v === undefined || v === null || String(v).length === 0) return false
        } else if (p.type === 'number') {
            // Accept expressions (strings starting with '=')
            const isExpression = typeof v === 'string' && v.trim().startsWith('=')
            if (typeof v !== 'number' && !isExpression) {
                // allow numeric strings as well
                if (v === undefined || v === null || String(v).length === 0) return false
            }
        } else if (p.type === 'notice') {
            // Skip
        } else {
            // Parity with web editor: do not block on other types
        }
    }
    return true
}

// n8n sends stored secrets back as these placeholders instead of their values
function isRedactedValue(v: unknown) {
    return (
        typeof v === 'string' &&
        (v.startsWith('__n8n_BLANK_VALUE_') || v.startsWith('__n8n_EMPTY_VALUE_'))
    )
}

/**
 * Keeps only the values worth saving, like the web editor does.
 *
 * Pass `keepRedacted` when updating: n8n replaces the stored data with the request body and only
 * swaps redacted placeholders back for the stored values, so dropping a placeholder deletes that
 * secret (e.g. a password, or an OAuth token that isn't part of the form).
 */
export function pruneCredentialData(
    definitions: CredentialDefinition[],
    typeName: string,
    values: Record<string, unknown>,
    { keepRedacted = false }: { keepRedacted?: boolean } = {}
): Record<string, unknown> {
    const props = getMergedCredentialProperties(definitions, typeName)
    const def = definitions.find((d) => d.name === typeName)
    const overwrittenProperties = (def as any)?.__overwrittenProperties || []
    const pruned: Record<string, unknown> = {}

    for (const p of props) {
        // Skip hidden and overwritten properties
        if (p.type === 'hidden') continue
        if (overwrittenProperties.includes(p.name)) continue

        // Skip properties not visible for current values
        if (!evaluateDisplayOptions(p, values, false)) continue

        const v = values[p.name]

        // Skip undefined/null values
        if (v === undefined || v === null) continue

        // Redacted placeholders stand for unchanged server-side values
        if (isRedactedValue(v)) {
            if (keepRedacted) pruned[p.name] = v
            continue
        }

        // Skip empty strings
        if (v === '') continue

        // Skip values equal to their default
        if (p.default !== undefined && v === p.default) continue

        // Include the value
        pruned[p.name] = v
    }

    // values stored outside the form (e.g. `oauthTokenData`) come back redacted too
    if (keepRedacted) {
        for (const [key, v] of Object.entries(values)) {
            if (props.some((p) => p.name === key)) continue
            if (isRedactedValue(v)) pruned[key] = v
        }
    }

    return pruned
}

export function isOAuthCredentialType(
    definitions: CredentialDefinition[],
    typeName: string
): boolean {
    const visited = new Set<string>()

    const check = (name: string): boolean => {
        if (visited.has(name)) return false
        visited.add(name)

        if (name === 'oAuth2Api' || name === 'oAuth1Api') return true

        const def = definitions.find((d) => d.name === name)
        if (!def || !def.extends) return false

        return def.extends.some((parent) => check(parent))
    }

    return check(typeName)
}
