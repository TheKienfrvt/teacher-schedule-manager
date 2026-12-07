import assert from 'node:assert/strict'
import { register } from 'node:module'
import { test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

// Render the actual TSX with the installed React runtime; no browser or UI mocks.
register(new URL('../../helpers/tsx-loader.mjs', import.meta.url))

test('settings render the saved teacher name and keyboard-selectable palette choices', async () => {
  const { SettingsPage } = await import('../../../src/web/features/settings/SettingsPage.tsx')
  const html = renderToStaticMarkup(createElement(SettingsPage, {
    saved: { teacherName: 'Cô Ánh', themeId: 'sage' }, fallbackName: 'ChatGPT name',
    gateway: {}, onPreview() {}, onSaved() {}, onCancel() {}, onBusyChange() {},
  }))
  assert.match(html, /<h1>Cài đặt<\/h1>/)
  const inputs = html.match(/<input\b[^>]*>/g)
  assert.ok(inputs.some(input => /name="teacherName"/.test(input) && /value="Cô Ánh"/.test(input) && /maxLength="80"/i.test(input)))
  const radios = inputs.filter(input => /type="radio"/.test(input))
  assert.equal(radios.length, 6)
  assert.ok(radios.every(input => /name="themeId"/.test(input)))
  assert.ok(radios.some(input => /value="sage"/.test(input) && /checked/.test(input)))
  assert.match(html, /Lưu cài đặt/)
  assert.match(html, /Hủy thay đổi/)
})

test('reports wait for settings resolution and only use the account name after confirming no saved alias', async () => {
  const { TeacherReportsPage } = await import('../../../src/web/features/reports/TeacherReportsPage.tsx')
  const props = { gateway: {}, fallbackName: 'ChatGPT name' }
  for (const settingsError of [false, true]) {
    const pending = TeacherReportsPage({ ...props, settings: null, settingsError })
    const html = renderToStaticMarkup(pending)
    assert.match(html, /thông tin giáo viên/)
    assert.ok(!html.includes('Xuất Excel'))
    assert.equal(pending.props.teacherName, undefined)
  }
  const configured = TeacherReportsPage({ ...props, settings: { teacherName: 'Cô Ánh', themeId: 'rose' }, settingsError: false })
  assert.equal(configured.props.teacherName, 'Cô Ánh')
  const unconfigured = TeacherReportsPage({ ...props, settings: { teacherName: null, themeId: 'rose' }, settingsError: false })
  assert.equal(unconfigured.props.teacherName, 'ChatGPT name')
})
