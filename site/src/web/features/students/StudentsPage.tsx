import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { formatVndInput, normalizeVndInput } from '../../formatting/vnd-input.ts'
import { validateStudentDraft } from '../../../business/domain/student-form.ts'
import type { StudentRecord, StudentsGateway } from '../../../business/contracts/students-gateway.ts'

function todayInVietnam() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
}
const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 })
const weekdays = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy']

function currentRateLabel(student: StudentRecord, date: string) {
  const rate = student.rates
    .filter((item) => item.effectiveFrom <= date)
    .sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom))[0]
  return rate ? money.format(rate.rateVndPerHour) : 'Chưa có giá hiệu lực'
}

export function StudentsPage({ gateway }: { gateway: StudentsGateway }) {
  const [students, setStudents] = useState<StudentRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState<'new' | string | null>(null)
  const [rateFor, setRateFor] = useState<string | null>(null)
  const [weeklyFor, setWeeklyFor] = useState<string | null>(null)
  const [selectedWeekdays, setSelectedWeekdays] = useState<number[]>([1])
  const [weeklyTime, setWeeklyTime] = useState('18:00')
  const [weeklyMinutes, setWeeklyMinutes] = useState('60')
  const [weeklyMode, setWeeklyMode] = useState<'online' | 'in_person'>('in_person')
  const [weeklyStart, setWeeklyStart] = useState(todayInVietnam())
  const [stopDate, setStopDate] = useState(todayInVietnam())
  const [name, setName] = useState('')
  const [contact, setContact] = useState('')
  const [notes, setNotes] = useState('')
  const [rate, setRate] = useState('')
  const [effectiveFrom, setEffectiveFrom] = useState(todayInVietnam())
  const [busy, setBusy] = useState(false)
  const today = todayInVietnam()

  const refresh = useCallback(async () => {
    try { setStudents(await gateway.list()); setError(null) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Không tải được học sinh') }
    finally { setLoading(false) }
  }, [gateway])
  useEffect(() => { void Promise.resolve().then(refresh) }, [refresh])

  function startNew() {
    setForm('new'); setRateFor(null); setWeeklyFor(null); setName(''); setContact(''); setNotes(''); setRate(''); setEffectiveFrom(todayInVietnam()); setError(null)
  }
  function startEdit(student: StudentRecord) {
    setForm(student.id); setRateFor(null); setWeeklyFor(null); setName(student.name); setContact(student.contact ?? ''); setNotes(student.notes ?? ''); setError(null)
  }
  function startRate(student: StudentRecord) {
    setForm(null); setRateFor(student.id); setWeeklyFor(null); setRate(''); setEffectiveFrom(todayInVietnam()); setError(null)
  }
  function startWeekly(student: StudentRecord) {
    setForm(null); setRateFor(null); setWeeklyFor(student.id); setSelectedWeekdays([1]); setWeeklyTime('18:00'); setWeeklyMinutes('60'); setWeeklyMode('in_person'); setWeeklyStart(todayInVietnam()); setError(null)
  }

  async function saveStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (form === null) return
    const draft = { name, rateVndPerHour: Number(rate), effectiveFrom }
    const issue = form === 'new' ? validateStudentDraft(draft) : (!name.trim() ? 'Nhập tên học sinh' : null)
    if (issue) { setError(issue); return }
    setBusy(true); setError(null)
    try {
      if (form === 'new') await gateway.create({ ...draft, contact, notes })
      else await gateway.update(form, { name, contact, notes })
      setForm(null); await refresh()
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Không lưu được học sinh') }
    finally { setBusy(false) }
  }

  async function saveRate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!rateFor) return
    const issue = validateStudentDraft({ name: 'Học sinh', rateVndPerHour: Number(rate), effectiveFrom })
    if (issue) { setError(issue); return }
    setBusy(true); setError(null)
    try { await gateway.addRate(rateFor, effectiveFrom, Number(rate)); setRateFor(null); await refresh() }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Không lưu được đơn giá') }
    finally { setBusy(false) }
  }
  async function saveWeekly(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!weeklyFor) return
    const minutes = Number(weeklyMinutes)
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440) { setError('Số phút phải từ 1 đến 1440'); return }
    if (selectedWeekdays.length === 0) { setError('Chọn ít nhất một thứ trong tuần'); return }
    setBusy(true); setError(null)
    try {
      await gateway.addWeeklyRules({ studentId: weeklyFor, weekdays: selectedWeekdays, time: weeklyTime, minutes, mode: weeklyMode, startDate: weeklyStart })
      setWeeklyFor(null); await refresh()
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Không lưu được lịch cố định') }
    finally { setBusy(false) }
  }
  async function stopWeekly(ruleId: string, name: string) {
    if (!window.confirm(`Ngừng lịch cố định của ${name} từ ${stopDate.split('-').reverse().join('/')}?`)) return
    setBusy(true); setError(null)
    try { await gateway.stopWeeklyRule(ruleId, stopDate); await refresh() }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Không ngừng được lịch cố định') }
    finally { setBusy(false) }
  }
  async function stopAllWeekly(student: StudentRecord) {
    if (!window.confirm(`Ngừng toàn bộ lịch cố định của ${student.name} từ ${stopDate.split('-').reverse().join('/')}?`)) return
    setBusy(true); setError(null)
    try { await gateway.stopWeeklyRules(student.id, stopDate); await refresh() }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Không ngừng được lịch cố định') }
    finally { setBusy(false) }
  }

  return <>
    <header className="page-header"><div><p className="eyebrow">DANH SÁCH CỦA MÌNH</p><h1>Học sinh</h1><p className="page-description">Quản lý hồ sơ, đơn giá và lịch học cố định cho từng em.</p></div><button type="button" className="primary-button" onClick={startNew}>+ Thêm học sinh</button></header>
    {error && <p role="alert" className="form-error">{error}</p>}
    {form && <form className="content-card edit-card" onSubmit={(event) => void saveStudent(event)}>
      <h2>{form === 'new' ? 'Thêm học sinh' : 'Sửa hồ sơ'}</h2>
      <label>Tên học sinh<input required value={name} onChange={(event) => setName(event.target.value)} /></label>
      <label>Liên hệ phụ huynh<input value={contact} onChange={(event) => setContact(event.target.value)} /></label>
      <label>Ghi chú<textarea value={notes} onChange={(event) => setNotes(event.target.value)} /></label>
      {form === 'new' && <><label>Đơn giá (VND/giờ)<input type="text" inputMode="numeric" required value={formatVndInput(rate)} onChange={(event) => setRate(normalizeVndInput(event.target.value))} /></label><label>Ngày hiệu lực<input type="date" required value={effectiveFrom} onChange={(event) => setEffectiveFrom(event.target.value)} /></label></>}
      <div className="form-actions"><button type="button" onClick={() => setForm(null)}>Hủy</button><button className="primary-button" disabled={busy} type="submit">Lưu học sinh</button></div>
    </form>}
    {rateFor && <form className="content-card edit-card" onSubmit={(event) => void saveRate(event)}>
      <h2>Thêm đơn giá mới</h2>
      <label>Đơn giá (VND/giờ)<input type="text" inputMode="numeric" required value={formatVndInput(rate)} onChange={(event) => setRate(normalizeVndInput(event.target.value))} /></label>
      <label>Ngày hiệu lực<input type="date" required value={effectiveFrom} onChange={(event) => setEffectiveFrom(event.target.value)} /></label>
      <div className="form-actions"><button type="button" onClick={() => setRateFor(null)}>Hủy</button><button className="primary-button" disabled={busy} type="submit">Lưu đơn giá</button></div>
    </form>}
    {weeklyFor && <form className="content-card edit-card" onSubmit={(event) => void saveWeekly(event)}>
      <h2>Thêm lịch học cố định</h2>
      <fieldset className="student-picker"><legend>Chọn các thứ học cùng giờ</legend>{weekdays.map((label, index) => <label key={index}><input type="checkbox" checked={selectedWeekdays.includes(index)} onChange={() => setSelectedWeekdays((current) => current.includes(index) ? current.filter((day) => day !== index) : [...current, index])} />{label}</label>)}</fieldset>
      <div className="form-row"><label>Giờ bắt đầu<input type="time" required value={weeklyTime} onChange={(event) => setWeeklyTime(event.target.value)} /></label><label>Số phút<input type="number" min="1" max="1440" required value={weeklyMinutes} onChange={(event) => setWeeklyMinutes(event.target.value)} /></label></div>
      <label>Hình thức<select value={weeklyMode} onChange={(event) => setWeeklyMode(event.target.value as 'online' | 'in_person')}><option value="in_person">Trực tiếp</option><option value="online">Online</option></select></label>
      <label>Bắt đầu từ ngày<input type="date" required value={weeklyStart} onChange={(event) => setWeeklyStart(event.target.value)} /></label>
      <p>Các tuần sau sẽ tự có lịch dự kiến vào cùng thứ và giờ. Chỉ tính tiền sau khi chốt đã học.</p>
      <div className="form-actions"><button type="button" onClick={() => setWeeklyFor(null)}>Hủy</button><button type="submit" className="primary-button" disabled={busy}>Lưu lịch cố định</button></div>
    </form>}
    {loading ? <p role="status">Đang tải học sinh…</p> : students.length === 0 ? <section className="content-card empty-state"><div className="empty-illustration" aria-hidden="true">♡</div><h2>Chưa có học sinh nào</h2><p>Thêm học sinh đầu tiên để bắt đầu lên lịch.</p></section> : <div className="student-grid">{students.map((student) => <article className="content-card student-card" key={student.id}>
      <h2>{student.name}</h2><p>{student.contact || 'Chưa có liên hệ'}</p>
      <strong>{currentRateLabel(student, today)}/giờ</strong>
      <div className="student-actions"><button type="button" onClick={() => startEdit(student)}>Sửa hồ sơ</button><button type="button" onClick={() => startRate(student)}>Thêm giá</button><button type="button" onClick={() => startWeekly(student)}>Thêm lịch cố định</button></div>
      <details><summary>Lịch sử đơn giá</summary><ul>{student.rates.map((item) => <li key={item.id}>{new Date(`${item.effectiveFrom}T00:00:00Z`).toLocaleDateString('vi-VN', { timeZone: 'UTC' })}: {money.format(item.rateVndPerHour)}/giờ</li>)}</ul></details>
      <details><summary>Lịch học cố định ({student.weeklyRules.length})</summary>
        <label>Ngừng từ ngày<input type="date" value={stopDate} onChange={(event) => setStopDate(event.target.value)} /></label>
        <ul>{student.weeklyRules.map((rule) => <li key={rule.id}>{weekdays[rule.weekday]} · {rule.time} · {rule.minutes} phút · từ {rule.startDate}{rule.endDate ? ` · đến ${rule.endDate}` : ''}{(!rule.endDate || rule.endDate >= today) && <button type="button" disabled={busy} onClick={() => void stopWeekly(rule.id, student.name)}>Ngừng lịch</button>}</li>)}</ul>
        {student.weeklyRules.some((rule) => !rule.endDate || rule.endDate >= today) && <button type="button" disabled={busy} onClick={() => void stopAllWeekly(student)}>Ngừng toàn bộ lịch</button>}
      </details>
    </article>)}</div>}
  </>
}
