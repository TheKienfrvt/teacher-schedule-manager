import type { TeacherSettings, TeacherSettingsDraft } from '../domain/teacher-settings.ts'

export interface SettingsGateway {
  get(): Promise<TeacherSettings>
  update(draft: TeacherSettingsDraft): Promise<TeacherSettings>
}
