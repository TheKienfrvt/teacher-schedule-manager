import type { BongRepository } from '../contracts/bong-repository.ts'
import { DEFAULT_SETTINGS, isThemeId, type TeacherSettings } from '../domain/teacher-settings.ts'
import { audit, fail, now, required, type Data } from './service-context.ts'

export async function settingsAction(repository: BongRepository, user: string, action: string, data: Data): Promise<TeacherSettings> {
  if (action === 'settings.get') {
    const row = await repository.findTeacherSettings(user)
    if (!row) return { ...DEFAULT_SETTINGS }
    return { teacherName: String(row.teacher_name), themeId: isThemeId(row.theme_id) ? row.theme_id : 'rose' }
  }
  if (action === 'settings.update') {
    const teacherName = required(data, 'teacherName', 80)
    if (/[\u0000-\u001f\u007f]/u.test(teacherName)) fail('Tên giáo viên không được chứa ký tự điều khiển')
    const themeId = data.themeId
    if (!isThemeId(themeId)) fail('Bảng màu không hợp lệ')
    await repository.commit([
      repository.upsertTeacherSettings(user, teacherName, themeId, now()),
      audit(repository, user, 'teacher_settings', user, 'update', { fields: ['teacherName', 'themeId'] }),
    ])
    return { teacherName, themeId }
  }
  fail('Thao tác không được hỗ trợ', 404)
}
