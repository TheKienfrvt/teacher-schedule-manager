export const THEME_IDS = ['rose', 'lavender', 'sage', 'sky', 'peach', 'teal'] as const
export type ThemeId = typeof THEME_IDS[number]
export type TeacherSettings = { teacherName: string | null, themeId: ThemeId }
export type TeacherSettingsDraft = { teacherName: string, themeId: ThemeId }
export const DEFAULT_SETTINGS: TeacherSettings = { teacherName: null, themeId: 'rose' }

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && THEME_IDS.some(theme => theme === value)
}
