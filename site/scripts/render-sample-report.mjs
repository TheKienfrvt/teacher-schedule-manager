import { readFileSync, writeFileSync } from 'node:fs'
import { buildMonthlySnapshot } from '../legacy/domain/monthly-snapshot.ts'
import { createPdf, createXlsx } from '../legacy/features/reports/report-export.ts'

const snapshot = buildMonthlySnapshot('2026-11', [{ id: 'an', name: 'An Mẫu' }], [
  { id: 'lesson', studentId: 'an', startAt: '2026-11-15T11:00:00.000Z', minutes: 90, rateVndPerHour: 100000, chargeVnd: 150000, mode: 'online', notes: 'Ôn tiếng Việt và toán', makeupForId: null },
], [], [
  { id: 'payment', studentId: 'an', period: '2026-11', kind: 'received', amountVnd: 100000, paidOn: '2026-11-15', method: 'Chuyển khoản', note: null },
])
const student = snapshot.students[0]
const font = readFileSync(new URL('../public/fonts/NotoSans-Regular.ttf', import.meta.url))
writeFileSync(new URL('../outputs/sample-monthly.pdf', import.meta.url), await createPdf(snapshot, student, 'Cô Giáo Mẫu', font))
writeFileSync(new URL('../outputs/sample-monthly.xlsx', import.meta.url), await createXlsx(snapshot, student, 'Cô Giáo Mẫu'))
console.log('sample export created: due 150000, received 100000, remaining 50000')
