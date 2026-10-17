import { COLORS } from '@/theme/colors'

export const EXEUCTION_STATUS_COLORS = {
    canceled: COLORS.danger,
    crashed: COLORS.danger,
    error: COLORS.danger,
    new: COLORS.info,
    // blue, so a run in progress doesn't read as a finished success
    running: COLORS.info,
    success: COLORS.success,
    unknown: COLORS.textMuted,
    waiting: COLORS.warning,
} as const
