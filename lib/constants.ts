import { COLORS } from '@/theme/colors'

export const EXEUCTION_STATUS_COLORS = {
    canceled: COLORS.danger,
    crashed: COLORS.danger,
    error: COLORS.danger,
    new: COLORS.info,
    running: COLORS.success,
    success: COLORS.success,
    unknown: COLORS.textMuted,
    waiting: COLORS.warning,
} as const
