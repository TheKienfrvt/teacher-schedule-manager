import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import type { SettingsGateway } from '../../../business/contracts/settings-gateway.ts'
import type { TeacherSettings, ThemeId } from '../../../business/domain/teacher-settings.ts'
import { THEMES } from '../../themes.ts'

type Props = {
  saved: TeacherSettings, fallbackName: string, gateway: SettingsGateway,
  onPreview(themeId: ThemeId): void, onSaved(settings: TeacherSettings): void,
  onCancel(): void, onBusyChange(busy: boolean): void,
}

export function SettingsPage({ saved, fallbackName, gateway, onPreview, onSaved, onCancel, onBusyChange }: Props) {
  const [teacherName, setTeacherName] = useState(saved.teacherName ?? fallbackName)
  const [themeId, setThemeId] = useState(saved.themeId)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const active = useRef(true)
  useEffect(() => { active.current = true; return () => { active.current = false } }, [])

  function cancel() {
    setTeacherName(saved.teacherName ?? fallbackName)
    setThemeId(saved.themeId)
    setError(null); setSuccess(false)
    onCancel()
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = teacherName.trim()
    if (!name || name.length > 80 || /[\u0000-\u001f\u007f]/u.test(name)) {
      setError('Nhập tên giáo viên từ 1 đến 80 ký tự, trên một dòng.')
      return
    }
    setBusy(true); onBusyChange(true); setError(null); setSuccess(false)
    try {
      const result = await gateway.update({ teacherName: name, themeId })
      if (!active.current) return
      setTeacherName(result.teacherName ?? fallbackName)
      onSaved(result)
      setSuccess(true)
    } catch (cause) {
      if (active.current) setError(cause instanceof Error ? cause.message : 'Chưa lưu được cài đặt. Vui lòng thử lại.')
    } finally {
      if (active.current) { setBusy(false); onBusyChange(false) }
    }
  }

  return <>
    <header className="page-header"><div><p className="eyebrow">GÓC CỦA BẠN</p><h1>Cài đặt</h1>
      <p className="page-description">Một góc dạy học mang tên và sắc màu của bạn.</p></div></header>
    <form className="settings-form" onSubmit={event => void save(event)}>
      <fieldset className="content-card settings-card" disabled={busy}>
        <legend>Thông tin giáo viên</legend>
        <p className="settings-description">Tên hiển thị trong góc dạy học và bảng kê Excel.</p>
        <label className="settings-name" htmlFor="teacher-name">Tên giáo viên
          <input id="teacher-name" name="teacherName" type="text" autoComplete="name" maxLength={80} required
            value={teacherName} onChange={event => { setTeacherName(event.target.value); setSuccess(false) }}
            placeholder="Ví dụ: Cô Ánh" aria-describedby="teacher-name-help" />
        </label>
        <p id="teacher-name-help" className="settings-help">Bạn có thể đổi tên bất cứ lúc nào.</p>
      </fieldset>
      <fieldset className="content-card settings-card" disabled={busy}>
        <legend>Màu giao diện</legend>
        <p className="settings-description">Chọn một bộ màu đã phối sẵn. Giao diện sẽ đổi để bạn xem thử.</p>
        <div className="theme-grid">
          {THEMES.map(theme => <label key={theme.id} className={`theme-option${themeId === theme.id ? ' selected' : ''}`}
            style={theme.variables as CSSProperties}>
            <span className="theme-heading"><span>{theme.name}</span><input type="radio" name="themeId"
              value={theme.id} checked={themeId === theme.id} onChange={() => {
                setThemeId(theme.id); setSuccess(false); onPreview(theme.id)
              }} /></span>
            <span className="theme-swatch" aria-hidden="true"><span /><span /><span /><span /></span>
            <span className="theme-description">{theme.description}</span>
            <span className="theme-selection">{themeId === theme.id ? 'Đang chọn' : 'Chọn bộ màu'}</span>
          </label>)}
        </div>
        <p className="settings-help">Nhấn Lưu cài đặt để dùng bộ màu này trên các thiết bị của bạn.</p>
      </fieldset>
      {error && <p className="form-error" role="alert">{error}</p>}
      {success && <p className="form-success" role="status">Đã lưu cài đặt của bạn.</p>}
      <div className="form-actions settings-actions">
        <button type="button" disabled={busy} onClick={cancel}>Hủy thay đổi</button>
        <button type="submit" className="primary-button" disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu cài đặt'}</button>
      </div>
    </form>
  </>
}
