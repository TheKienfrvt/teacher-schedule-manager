import { useEffect, useRef, useState, type FormEvent } from 'react'
import { vietnamDateForInstant } from '../../../business/domain/period.ts'
import { formatVndInput, normalizeVndInput } from '../../formatting/vnd-input.ts'
import { formatVietnamTime } from '../../../business/domain/session-time.ts'
import type { MonthlySnapshot } from '../../../business/domain/monthly-snapshot.ts'
import type { ReportsGateway } from '../../../business/contracts/reports-gateway.ts'
import { StudentMonthCalendar } from './StudentMonthCalendar.tsx'

const money = (value: number) => `${new Intl.NumberFormat('vi-VN').format(value)}đ`
const today = () => vietnamDateForInstant(new Date().toISOString())

export function MonthlyPage({ gateway, teacherName }: { gateway: ReportsGateway, teacherName: string }) {
  const [period, setPeriod] = useState(today().slice(0, 7))
  const [snapshot, setSnapshot] = useState<MonthlySnapshot | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const detailRef = useRef<HTMLElement>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [kind, setKind] = useState<'received' | 'refund'>('received')
  const [amount, setAmount] = useState('')
  const [paidOn, setPaidOn] = useState(today())
  const [method, setMethod] = useState('')
  const [note, setNote] = useState('')

  useEffect(() => {
    let active = true
    void Promise.resolve().then(() => { if (active) { setLoading(true); setError(null) } })
    void gateway.monthly(period).then((value) => {
      if (!active) return
      setSnapshot(value)
      setSelectedId((current) => value.students.some((student) => student.id === current) ? current : null)
    }).catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'Không tải được báo cáo') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [gateway, period, refreshKey])

  useEffect(() => {
    if (!selectedId) return
    detailRef.current?.scrollIntoView({ block: 'start' })
    detailRef.current?.focus({ preventScroll: true })
  }, [selectedId])

  function showDetails(studentId: string) {
    setPaymentOpen(false)
    if (studentId === selectedId) {
      detailRef.current?.scrollIntoView({ block: 'start' })
      detailRef.current?.focus({ preventScroll: true })
    } else setSelectedId(studentId)
  }

  const selected = snapshot?.students.find((student) => student.id === selectedId)
  async function savePayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selected) return
    const amountVnd = Number(amount)
    if (!Number.isSafeInteger(amountVnd) || amountVnd <= 0) { setError('Số tiền phải là số nguyên VND lớn hơn 0'); return }
    setBusy(true); setError(null)
    try {
      await gateway.addPayment({ studentId: selected.id, period, kind, amountVnd, paidOn, method: method.trim() || null, note: note.trim() || null })
      setPaymentOpen(false); setAmount(''); setMethod(''); setNote(''); setRefreshKey((value) => value + 1)
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Không lưu được giao dịch') }
    finally { setBusy(false) }
  }
  async function exportStatement(format: 'xlsx' | 'pdf') {
    if (!selected || !snapshot || snapshot.period !== period || loading) return
    setBusy(true); setError(null)
    try {
      const { createXlsx, createPdf, download } = await import('./report-export.ts')
      const safeName = selected.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-|-$/g, '') || 'hoc-sinh'
      const filename = `bang-ke-${safeName}-${period}.${format}`
      if (format === 'xlsx') download(await createXlsx(snapshot, selected, teacherName), filename, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
      else {
        const response = await fetch('/fonts/NotoSans-Regular.ttf')
        if (!response.ok) throw new Error('Không tải được font tiếng Việt')
        const bytes = await createPdf(snapshot, selected, new Uint8Array(await response.arrayBuffer()))
        download(bytes, filename, 'application/pdf')
      }
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Không xuất được bảng kê') }
    finally { setBusy(false) }
  }

  return <>
    <header className="page-header"><div><p className="eyebrow">GÓC HỌC PHÍ</p><h1>Học phí tháng</h1><p className="page-description">Xem từng buổi đã học, khoản điều chỉnh và tiền đã nhận của mỗi em.</p></div></header>
    <div className="calendar-controls"><label className="month-picker">Tháng xem<input type="month" value={period} onChange={(event) => { if (event.target.value) { setPeriod(event.target.value); setSelectedId(null); setPaymentOpen(false) } }} /></label></div>
    {error && <p role="alert" className="form-error">{error}</p>}
    {loading && <p role="status">Đang tải học phí…</p>}
    {snapshot && snapshot.period === period && <>
      <section className="content-card monthly-overview" aria-label="Tổng quan tháng">
        <h2>Tổng tháng {period.slice(5, 7)}/{period.slice(0, 4)}</h2>
        <div className="monthly-metrics">
          <p><span>Đã học</span><strong>{snapshot.totals.lessonCount} buổi</strong><small>{snapshot.totals.totalMinutes} phút</small></p>
          <p><span>Phải thu</span><strong>{money(snapshot.totals.dueVnd)}</strong></p>
          <p><span>Đã thu ròng</span><strong>{money(snapshot.totals.paidVnd)}</strong></p>
          <p><span>Còn thu</span><strong>{money(snapshot.totals.remainingVnd)}</strong></p>
        </div>
        {snapshot.totals.reconcileVnd > 0 && <p className="monthly-reconcile">Tiền nhận vượt số phải thu: {money(snapshot.totals.reconcileVnd)}. Hãy đối soát hoặc ghi khoản hoàn.</p>}
      </section>
      <section className="monthly-students" aria-label="Học phí từng học sinh"><h2>Từng học sinh</h2>
        {snapshot.students.length === 0 ? <p>Chưa có học sinh.</p> : <div className="monthly-student-grid">{snapshot.students.map((student) => <article className="content-card monthly-student" key={student.id}>
          <h3>{student.name}</h3><p>{student.totals.lessonCount} buổi · {student.totals.totalMinutes} phút</p>
          <p>Phải thu: <strong>{money(student.totals.dueVnd)}</strong></p><p>Đã thu ròng: {money(student.totals.paidVnd)}</p><p>Còn thu: <strong>{money(student.totals.remainingVnd)}</strong></p>
          {student.totals.reconcileVnd > 0 && <p>Cần đối soát: {money(student.totals.reconcileVnd)}</p>}
          <button type="button" onClick={() => showDetails(student.id)} aria-pressed={student.id === selectedId} aria-controls="student-monthly-detail">Xem chi tiết</button>
        </article>)}</div>}
      </section>
      {selected && <section id="student-monthly-detail" ref={detailRef} tabIndex={-1} className="content-card monthly-detail" aria-label={`Bảng kê ${selected.name}`}>
        <h2>Bảng kê {selected.name} · {period.slice(5, 7)}/{period.slice(0, 4)}</h2>
        <p>Giáo viên: {teacherName}</p>
        <div className="report-export-actions"><button type="button" disabled={busy || loading} onClick={() => void exportStatement('xlsx')}>Xuất Excel</button><button type="button" disabled={busy || loading} onClick={() => void exportStatement('pdf')}>Xuất PDF</button></div>
        <StudentMonthCalendar period={snapshot.period} student={selected} />
        <h3>Buổi đã học</h3>
        {selected.lines.length === 0 ? <p>Tháng này chưa có buổi đã học.</p> : <ul className="monthly-lines">{selected.lines.map((line) => {
          const endAt = new Date(new Date(line.startAt).getTime() + line.minutes * 60_000).toISOString()
          return <li key={line.id}><strong>{vietnamDateForInstant(line.startAt)} · {formatVietnamTime(line.startAt)}–{formatVietnamTime(endAt)}</strong>
            <span>{line.minutes} phút · {line.mode === 'online' ? 'Online' : 'Trực tiếp'} · {money(line.rateVndPerHour)}/giờ</span>
            <span>Thành tiền: <strong>{money(line.chargeVnd)}</strong>{line.makeupForId ? ' · Buổi bù' : ''}</span>{line.notes && <span>{line.notes}</span>}
          </li>
        })}</ul>}
        <h3>Điều chỉnh</h3>
        {selected.adjustments.length === 0 ? <p>Không có điều chỉnh.</p> : <ul className="monthly-lines">{selected.adjustments.map((item) => <li key={item.id}>{money(item.amountVnd)}{item.reason ? ` · ${item.reason}` : ''}</li>)}</ul>}
        <h3>Thanh toán</h3>
        {selected.payments.length === 0 ? <p>Chưa ghi thanh toán.</p> : <ul className="monthly-lines">{selected.payments.map((item) => <li key={item.id}>{item.paidOn.split('-').reverse().join('/')} · {item.kind === 'received' ? 'Đã nhận' : 'Đã hoàn'} {money(item.amountVnd)}{item.method ? ` · ${item.method}` : ''}{item.note ? ` · ${item.note}` : ''}</li>)}</ul>}
        <div className="monthly-metrics"><p><span>Tiền học</span><strong>{money(selected.totals.tuitionVnd)}</strong></p><p><span>Điều chỉnh</span><strong>{money(selected.totals.adjustmentsVnd)}</strong></p><p><span>Phải thu</span><strong>{money(selected.totals.dueVnd)}</strong></p><p><span>Đã thu ròng</span><strong>{money(selected.totals.paidVnd)}</strong></p><p><span>Còn thu</span><strong>{money(selected.totals.remainingVnd)}</strong></p></div>
        <button type="button" className="primary-button" onClick={() => setPaymentOpen((value) => !value)}>{paymentOpen ? 'Đóng giao dịch' : 'Ghi nhận tiền / hoàn tiền'}</button>
        {paymentOpen && <form className="monthly-payment-form" onSubmit={(event) => void savePayment(event)}>
          <h3>Giao dịch mới cho {selected.name}</h3>
          <label>Loại<select value={kind} onChange={(event) => setKind(event.target.value as 'received' | 'refund')}><option value="received">Nhận tiền</option><option value="refund">Hoàn tiền</option></select></label>
          <label>Số tiền (VND)<input type="text" inputMode="numeric" required value={formatVndInput(amount)} onChange={(event) => setAmount(normalizeVndInput(event.target.value))} /></label>
          <label>Ngày giao dịch<input type="date" required value={paidOn} onChange={(event) => setPaidOn(event.target.value)} /></label>
          <label>Phương thức (nếu có)<input value={method} onChange={(event) => setMethod(event.target.value)} /></label>
          <label>Ghi chú (nếu có)<input value={note} onChange={(event) => setNote(event.target.value)} /></label>
          <button type="submit" className="primary-button" disabled={busy}>Lưu giao dịch</button>
        </form>}
      </section>}
    </>}
  </>
}
