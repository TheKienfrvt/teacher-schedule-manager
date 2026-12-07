import type { TeacherSettings } from '../../../business/domain/teacher-settings.ts'
import type { ReportsGateway } from '../../../business/contracts/reports-gateway.ts'
import { MonthlyPage } from './MonthlyPage.tsx'

type Props = { settings: TeacherSettings | null, settingsError: boolean, fallbackName: string, gateway: ReportsGateway }

// An unknown profile must not be mistaken for a confirmed account without an alias.
export function TeacherReportsPage({ settings, settingsError, fallbackName, gateway }: Props) {
  if (!settings) return <section className="settings-loading"><h1>Học phí tháng</h1>
    <p role="status">{settingsError ? 'Chưa tải được thông tin giáo viên. Thử tải lại để mở học phí.' : 'Đang tải thông tin giáo viên…'}</p>
  </section>
  return <MonthlyPage gateway={gateway} teacherName={settings.teacherName ?? fallbackName} />
}
