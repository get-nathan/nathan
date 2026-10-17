export const COLORS = {
    bgApp: 'rgb(24, 26, 27)',
    bgLevel1: 'rgb(28, 30, 31)',
    bgLevel2: 'rgb(38, 40, 42)',

    text: 'rgb(232, 230, 227)',
    textMuted: 'rgb(164, 155, 143)',
    textMuted2: 'rgb(176, 169, 159)',

    white: 'rgb(255, 255, 255)',
    black: 'rgb(0, 0, 0)',

    info: 'rgb(84, 153, 232)',
    infoLighter: 'rgb(206, 226, 248)',

    success: 'rgb(50, 173, 132)',
    successLighter: 'rgb(196, 238, 220)',

    danger: 'rgb(227, 69, 98)',
    dangerLighter: 'rgb(247, 202, 210)',

    warning: 'rgb(255, 148, 77)',
    warningLighter: 'rgb(255, 212, 184)',

    // Border color
    hr: 'rgb(58, 62, 65)',
}

/** `COLORS.info` at 40% opacity, etc. Works with the `rgb(r, g, b)` colors above. */
export function withAlpha(color: string, alpha: number) {
    return color.replace('rgb(', 'rgba(').replace(')', `, ${alpha})`)
}
