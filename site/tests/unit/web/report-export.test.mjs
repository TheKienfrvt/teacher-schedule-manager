import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import ExcelJS from 'exceljs'
import { PDFDocument, decodePDFRawStream } from 'pdf-lib'
import { buildMonthlySnapshot } from '../../../src/business/domain/monthly-snapshot.ts'
import { createXlsx, createPdf } from '../../../src/web/features/reports/report-export.ts'

const snapshot = buildMonthlySnapshot('2026-11', [{ id: 'an', name: 'An' }], [
  { id: 'a1', studentId: 'an', startAt: '2026-11-12T11:00:00.000Z', minutes: 90, rateVndPerHour: 100000, chargeVnd: 150000, mode: 'online', notes: 'Học tiếng Việt', makeupForId: null },
], [], [])

test('XLSX keeps tuition as a numeric cell', async () => {
  const bytes = await createXlsx(snapshot, snapshot.students[0], 'Cô giáo')
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(bytes)
  const sheet = workbook.getWorksheet('Bảng kê')
  const values = []
  sheet.eachRow((row) => row.eachCell((cell) => values.push(cell.value)))
  assert.ok(values.includes(150000))
  assert.ok(values.includes('Học tiếng Việt'))
})

test('XLSX formats payment dates for Vietnamese readers', async () => {
  const withPayment = buildMonthlySnapshot('2026-11', [{ id: 'an', name: 'An' }], [], [], [
    { id: 'p1', studentId: 'an', period: '2026-11', kind: 'received', amountVnd: 100000, paidOn: '2026-11-15', method: 'Chuyển khoản', note: null },
  ])
  const bytes = await createXlsx(withPayment, withPayment.students[0], 'Cô giáo')
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(bytes)
  const values = []
  workbook.getWorksheet('Bảng kê').eachRow((row) => row.eachCell((cell) => values.push(cell.value)))
  assert.ok(values.includes('15/11/2026'))
  assert.ok(!values.includes('2026-11-15'))
})

test('PDF embeds a Unicode font and creates an A4 page', async () => {
  const font = readFileSync(new URL('../../../public/fonts/NotoSans-Regular.ttf', import.meta.url))
  const bytes = await createPdf(snapshot, snapshot.students[0], font)
  const document = await PDFDocument.load(bytes)
  assert.ok(document.getPageCount() >= 1)
  assert.equal(Math.round(document.getPage(0).getWidth()), 595)
})

test('XLSX opens with a monthly calendar containing only the selected student', async () => {
  const monthly = buildMonthlySnapshot('2026-11', [{ id: 'an', name: 'An' }, { id: 'binh', name: 'Bình' }], [
    { id: 'a15', studentId: 'an', startAt: '2026-11-15T11:00:00.000Z', minutes: 60, rateVndPerHour: 100000, chargeVnd: 100000, mode: 'online', notes: null, makeupForId: null },
    { id: 'a16', studentId: 'an', startAt: '2026-11-16T11:00:00.000Z', minutes: 60, rateVndPerHour: 100000, chargeVnd: 100000, mode: 'online', notes: null, makeupForId: null },
    { id: 'b15', studentId: 'binh', startAt: '2026-11-15T10:00:00.000Z', minutes: 60, rateVndPerHour: 120000, chargeVnd: 120000, mode: 'online', notes: null, makeupForId: null },
  ], [], [])
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(await createXlsx(monthly, monthly.students[0], 'Cô giáo'))
  const calendar = workbook.worksheets[0]
  assert.equal(calendar.name, 'Lịch tháng')
  assert.deepEqual(calendar.getRow(4).values.slice(1), ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'])
  assert.match(String(calendar.getCell('G7').value), /18:00 · An/)
  assert.match(String(calendar.getCell('A8').value), /18:00 · An/)
  assert.equal(calendar.getCell('G7').fill.fgColor.argb, 'FFFFEAF2')
  assert.notEqual(calendar.getCell('F7').fill.fgColor?.argb, 'FFFFEAF2')
  const values = []
  calendar.eachRow(row => row.eachCell(cell => values.push(String(cell.value))))
  assert.ok(!values.join('\n').includes('Bình'))
  assert.ok(!values.join('\n').includes('17:00'))
  const detail = workbook.getWorksheet('Bảng kê')
  assert.equal(detail.getRow(3).getCell(2).value, 'An')
})

test('PDF is a single tuition calendar page without a second detailed statement', async () => {
  const font = readFileSync(new URL('../../../public/fonts/NotoSans-Regular.ttf', import.meta.url))
  const document = await PDFDocument.load(await createPdf(snapshot, snapshot.students[0], font))
  assert.equal(document.getPageCount(), 1)
  assert.equal(document.getTitle(), 'Học phí An - 11/2026')
})

test('PDF stays one page for long names, six calendar rows and multiple lessons per day', async () => {
  const long = buildMonthlySnapshot('2026-11', [{ id: 'an', name: 'W'.repeat(120) }], Array.from({ length: 5 }, (_, i) => ({
    id: `long-${i}`, studentId: 'an', startAt: `2026-11-15T${String(10 + i).padStart(2, '0')}:00:00.000Z`, minutes: 60, rateVndPerHour: 100000, chargeVnd: 100000, mode: 'online', notes: null, makeupForId: null,
  })), [], [])
  const font = readFileSync(new URL('../../../public/fonts/NotoSans-Regular.ttf', import.meta.url))
  const document = await PDFDocument.load(await createPdf(long, long.students[0], font))
  assert.equal(document.getPageCount(), 1)
})

test('PDF keeps an empty February on one page', async () => {
  const empty = buildMonthlySnapshot('2027-02', [{ id: 'an', name: 'An' }], [], [], [])
  const font = readFileSync(new URL('../../../public/fonts/NotoSans-Regular.ttf', import.meta.url))
  const document = await PDFDocument.load(await createPdf(empty, empty.students[0], font))
  assert.equal(document.getPageCount(), 1)
})

test('PDF keeps calendar text inside its cells with a long multiword name', async () => {
  const name = Array(6).fill('W'.repeat(19)).join(' ')
  const monthly = buildMonthlySnapshot('2026-11', [{ id: 'an', name }], Array.from({ length: 5 }, (_, i) => ({
    id: `word-${i}`, studentId: 'an', startAt: `2026-11-15T${String(10 + i).padStart(2, '0')}:00:00.000Z`, minutes: 60, rateVndPerHour: 100000, chargeVnd: 100000, mode: 'online', notes: null, makeupForId: null,
  })), [], [])
  const font = readFileSync(new URL('../../../public/fonts/NotoSans-Regular.ttf', import.meta.url))
  const document = await PDFDocument.load(await createPdf(monthly, monthly.students[0], font))
  const streams = document.getPage(0).node.Contents()
  const operations = Array.from({ length: streams.size() }, (_, index) => new TextDecoder().decode(decodePDFRawStream(document.context.lookup(streams.get(index))).decode())).join('\n')
  let cell = null, cells = 0
  for (const block of operations.split('\nQ\n')) {
    const origin = block.match(/1 0 0 1 ([\d.-]+) ([\d.-]+) cm/)
    const size = block.match(/0 ([\d.]+) l\n([\d.]+) [\d.]+ l/)
    if (origin && size) {
      cell = Number(size[2]) < 100 ? { bottom: Number(origin[2]), height: Number(size[1]) } : null
      if (cell) cells++
      continue
    }
    const position = block.match(/1 0 0 1 [\d.-]+ ([\d.-]+) Tm/)
    const textSize = block.match(/ ([\d.]+) Tf/)
    if (cell && position && textSize) {
      const baseline = Number(position[1])
      assert.ok(baseline >= cell.bottom + 1, 'Calendar text falls below its cell')
      assert.ok(baseline + Number(textSize[1]) <= cell.bottom + cell.height - 1, 'Calendar text crosses the cell top')
    }
  }
  assert.equal(cells, 30)
})

test('XLSX bounds calendar previews for long names and dense days without losing lesson details', async () => {
  const name = 'A'.repeat(118)
  const dense = buildMonthlySnapshot('2026-11', [{ id: 'an', name }], Array.from({ length: 5 }, (_, i) => ({
    id: `a${i}`, studentId: 'an', startAt: `2026-11-15T${String(10 + i).padStart(2, '0')}:00:00.000Z`, minutes: 60, rateVndPerHour: 100000, chargeVnd: 100000, mode: 'online', notes: null, makeupForId: null,
  })), [], [])
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(await createXlsx(dense, dense.students[0], 'Cô giáo'))
  const calendar = workbook.getWorksheet('Lịch tháng')
  assert.ok(calendar.getRow(7).height <= 409, `Calendar row too tall: ${calendar.getRow(7).height}`)
  assert.match(String(calendar.getCell('G7').value), /\+3 buổi nữa/)
  const detail = workbook.getWorksheet('Bảng kê')
  for (let row = 6; row < 11; row++) assert.equal(detail.getRow(row).getCell(6).value, 100000)
})
