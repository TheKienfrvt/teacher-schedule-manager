import { useState, type FormEvent } from 'react'
import { vietnamDateForInstant } from '../../../business/domain/period.ts'
import { formatVndInput, normalizeVndInput } from '../../formatting/vnd-input.ts'
import { formatVietnamTime } from '../../../business/domain/session-time.ts'
import type { AttendanceGateway, AttendanceRecord, AttendanceStatus, FinalizeDraft, MissedAttendance, RevisionDraft } from '../../../business/contracts/attendance-gateway.ts'

type Student = { id: string, name: string }
type RowDraft = { status: 'completed' | 'absent' | 'cancelled', overrideRate: string, overrideReason: string, makeupForId: string }
const money = (value: number) => `${new Intl.NumberFormat('vi-VN').format(value)}đ`
const statusText: Record<AttendanceStatus, string> = {
  scheduled: 'Dự kiến · 0đ', completed: 'Đã học', absent: 'Nghỉ · 0đ', cancelled: 'Hủy · 0đ',
}

export function AttendancePanel({ sessionId, plannedStartAt, plannedMinutes, students, gateway, onChanged }:
  { sessionId: string, plannedStartAt: string, plannedMinutes: number, students: Student[], gateway: AttendanceGateway, onChanged?: () => Promise<void> }) {
  const [open, setOpen] = useState(false)
  const [rows, setRows] = useState<AttendanceRecord[]>([])
  const [missed, setMissed] = useState<MissedAttendance[]>([])
  const [drafts, setDrafts] = useState<Record<string, RowDraft>>({})
  const [adjusting, setAdjusting] = useState<string | null>(null)
  const [revising, setRevising] = useState<string | null>(null)
  const [revisionReason, setRevisionReason] = useState('')
  const [adjustAmount, setAdjustAmount] = useState('')
  const [adjustReason, setAdjustReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)

  async function load() {
    const [attendance, missedRows] = await Promise.all([gateway.listForSession(sessionId), gateway.listMissed()])
    setRows(attendance)
    setMissed(missedRows)
    setLoaded(true)
    setDrafts((current) => {
      const next = { ...current }
      for (const row of attendance) if (!next[row.studentId]) next[row.studentId] = {
        status: row.status === 'scheduled' ? 'completed' : row.status,
        overrideRate: '', overrideReason: '', makeupForId: '',
      }
      return next
    })
  }
  async function refreshSavedAttendance() {
    // A successful save must refresh financial totals even if detail reload fails.
    const [detail, parent] = await Promise.allSettled([load(), onChanged?.()])
    if (detail.status === 'rejected') setLoaded(false)
    if (detail.status === 'rejected' || parent.status === 'rejected') {
      setError('Đã lưu thay đổi. Chưa tải lại được đầy đủ dữ liệu; hãy đóng và mở lại điểm danh. Không cần lưu lại.')
    }
  }
  async function toggle() {
    if (open) { setOpen(false); return }
    setOpen(true); setBusy(true); setError(null)
    try { await load() }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Không tải được điểm danh') }
    finally { setBusy(false) }
  }
  function change(studentId: string, patch: Partial<RowDraft>) {
    setDrafts((current) => ({ ...current, [studentId]: { ...current[studentId], ...patch } }))
  }
  async function finalize(studentId: string) {
    const draft = drafts[studentId]
    if (!draft) return
    setBusy(true); setError(null)
    try {
      const completed = draft.status === 'completed'
      const minutes = completed ? plannedMinutes : null
      const override = draft.overrideRate.trim() ? Number(draft.overrideRate) : null
      if (override !== null && (!Number.isSafeInteger(override) || override < 0)) throw new Error('Giá riêng phải là số nguyên VND không âm')
      const payload: FinalizeDraft = {
        sessionId, studentId, status: draft.status,
        actualStartAt: completed ? plannedStartAt : null,
        actualMinutes: minutes, overrideRateVndPerHour: completed ? override : null,
        overrideReason: completed && override !== null ? draft.overrideReason.trim() : null,
        makeupForId: completed ? draft.makeupForId || null : null,
      }
      await gateway.finalize(payload)
      await refreshSavedAttendance()
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Không chốt được buổi học') }
    finally { setBusy(false) }
  }
  async function submitAdjustment(event: FormEvent<HTMLFormElement>, row: AttendanceRecord) {
    event.preventDefault()
    const amount = Number(adjustAmount)
    if (!Number.isSafeInteger(amount) || amount === 0) { setError('Khoản điều chỉnh phải là số nguyên VND khác 0'); return }
    setBusy(true); setError(null)
    try {
      await gateway.addAdjustment(row.studentId, row.id, amount, adjustReason.trim())
      setAdjusting(null); setAdjustAmount(''); setAdjustReason('')
      await refreshSavedAttendance()
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Không lưu được điều chỉnh') }
    finally { setBusy(false) }
  }
  function startRevision(row: AttendanceRecord) {
    setAdjusting(null); setRevising(row.id); setRevisionReason('')
    change(row.studentId, {
      status: row.status === 'scheduled' ? 'completed' : row.status,
      overrideRate: '', overrideReason: '',
    })
  }
  async function submitRevision(event: FormEvent<HTMLFormElement>, row: AttendanceRecord) {
    event.preventDefault()
    const draft = drafts[row.studentId]
    if (!draft) return
    setBusy(true); setError(null)
    try {
      const completed = draft.status === 'completed'
      const minutes = completed ? (row.actualMinutes ?? plannedMinutes) : null
      const override = completed && draft.overrideRate.trim() ? Number(draft.overrideRate) : null
      if (override !== null && (!Number.isSafeInteger(override) || override < 0)) throw new Error('Giá riêng phải là số nguyên VND không âm')
      const payload: RevisionDraft = {
        sessionStudentId: row.id, status: draft.status,
        actualStartAt: completed ? (row.actualStartAt ?? plannedStartAt) : null,
        actualMinutes: minutes, overrideRateVndPerHour: override, reason: revisionReason.trim(),
      }
      await gateway.revise(payload)
      setRevising(null); setRevisionReason('')
      await refreshSavedAttendance()
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Không sửa được kết quả') }
    finally { setBusy(false) }
  }
  async function clearAttendance(row: AttendanceRecord, name: string) {
    if (!window.confirm(`Xóa điểm danh của ${name}? Học sinh sẽ trở về trạng thái chưa điểm danh.`)) return
    setBusy(true); setError(null)
    try {
      await gateway.clear(row.id)
      setRevising(null); setAdjusting(null)
      await refreshSavedAttendance()
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Không xóa được điểm danh') }
    finally { setBusy(false) }
  }

  return <div className="attendance-panel">
    <button type="button" onClick={() => void toggle()} aria-expanded={open}>{open ? 'Đóng điểm danh' : 'Điểm danh'}</button>
    {open && <div className="attendance-content">
      {error && <p role="alert" className="form-error">{error}</p>}
      {busy && !loaded && <p role="status">Đang tải điểm danh…</p>}
      {loaded && <>
        {[...rows].sort((a, b) => (students.find((item) => item.id === a.studentId)?.name ?? '').localeCompare(students.find((item) => item.id === b.studentId)?.name ?? '', 'vi')).map((row) => {
          const student = students.find((item) => item.id === row.studentId)
          const name = student?.name ?? 'Học sinh đã ẩn'
          const draft = drafts[row.studentId]
          const manualAdjustments = row.adjustments.filter((item) => item.kind !== 'correction')
          const totalAdjustment = manualAdjustments.reduce((sum, item) => sum + item.amountVnd, 0)
          return <fieldset className="attendance-student" aria-label={name} data-student-id={row.studentId} key={row.id}>
            <legend>{name}</legend>
            {row.status === 'scheduled' && draft ? <>
              <label>Trạng thái<select value={draft.status} onChange={(event) => change(row.studentId, { status: event.target.value as RowDraft['status'] })}>
                <option value="completed">Đã học</option><option value="absent">Nghỉ</option><option value="cancelled">Hủy</option>
              </select></label>
              {draft.status === 'completed' && <>
                <p>Giờ học theo lịch: {formatVietnamTime(plannedStartAt)} · {plannedMinutes} phút</p>
                <label>Giá riêng mỗi giờ (nếu có)<input type="text" inputMode="numeric" value={formatVndInput(draft.overrideRate)} onChange={(event) => change(row.studentId, { overrideRate: normalizeVndInput(event.target.value) })} /></label>
                {draft.overrideRate !== '' && <label>Ghi chú giá riêng (nếu có)<input value={draft.overrideReason} onChange={(event) => change(row.studentId, { overrideReason: event.target.value })} /></label>}
                <label>Dạy bù cho buổi nghỉ/hủy<select value={draft.makeupForId} onChange={(event) => change(row.studentId, { makeupForId: event.target.value })}>
                  <option value="">Không phải buổi bù</option>
                  {missed.filter((item) => item.studentId === row.studentId).map((item) =>
                    <option value={item.id} key={item.id}>{vietnamDateForInstant(item.plannedStartAt)}</option>)}
                </select></label>
              </>}
              <button type="button" disabled={busy} onClick={() => void finalize(row.studentId)}>Lưu điểm danh {name}</button>
            </> : <>
              <p>{statusText[row.status]}{row.status === 'completed' ? ` · ${row.actualMinutes} phút · ${money(row.chargeVnd)}` : ''}</p>
              {row.rateSnapshotVndPerHour !== null && <p>Đơn giá đã chốt: {money(row.rateSnapshotVndPerHour)}/giờ</p>}
              {row.makeupForId && <p>Buổi dạy bù</p>}
              {manualAdjustments.length > 0 && <p>Điều chỉnh: {money(totalAdjustment)} · Tổng: {money(row.chargeVnd + totalAdjustment)}</p>}
              {row.adjustments.length > 0 && <ul>{row.adjustments.map((item) =>
                <li key={item.id}>{item.kind === 'correction' ? 'Sửa điểm danh' : 'Điều chỉnh'} {money(item.amountVnd)}{item.reason ? ` · ${item.reason}` : ''}</li>)}</ul>}
              <button type="button" onClick={() => startRevision(row)}>Sửa điểm danh</button>
              <button type="button" disabled={busy} onClick={() => void clearAttendance(row, name)}>Xóa điểm danh</button>
              {revising === row.id && draft && <form onSubmit={(event) => void submitRevision(event, row)}>
                <label>Trạng thái<select value={draft.status} onChange={(event) => change(row.studentId, { status: event.target.value as RowDraft['status'] })}>
                  <option value="completed">Đã học</option><option value="absent">Nghỉ</option><option value="cancelled">Hủy</option>
                </select></label>
                {draft.status === 'completed' && <>
                  <p>Giờ học: {formatVietnamTime(row.actualStartAt ?? plannedStartAt)} · {row.actualMinutes ?? plannedMinutes} phút</p>
                  <label>Giá riêng mới (nếu đổi)<input type="text" inputMode="numeric" value={formatVndInput(draft.overrideRate)} onChange={(event) => change(row.studentId, { overrideRate: normalizeVndInput(event.target.value) })} /></label>
                </>}
                <label>Ghi chú lý do (nếu có)<input value={revisionReason} onChange={(event) => setRevisionReason(event.target.value)} /></label>
                <div className="form-actions"><button type="button" onClick={() => setRevising(null)}>Hủy sửa</button><button type="submit" disabled={busy}>Lưu điểm danh</button></div>
              </form>}
              <button type="button" onClick={() => setAdjusting(row.id)}>Điều chỉnh tiền</button>
              {adjusting === row.id && <form onSubmit={(event) => void submitAdjustment(event, row)}>
                <label>Số tiền điều chỉnh (+/− VND)<input type="text" inputMode="decimal" value={formatVndInput(adjustAmount)} onChange={(event) => setAdjustAmount(normalizeVndInput(event.target.value, true))} /></label>
                <label>Ghi chú điều chỉnh (nếu có)<input value={adjustReason} onChange={(event) => setAdjustReason(event.target.value)} /></label>
                <button type="submit" disabled={busy}>Lưu điều chỉnh</button>
              </form>}
            </>}
          </fieldset>
        })}
      </>}
    </div>}
  </div>
}
