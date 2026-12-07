import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createTestDatabase } from '../helpers/sqlite-d1.mjs'
import { createD1BongRepository } from '../../src/data-access/d1/bong-repository.ts'
import { executeAction } from '../../src/business/services/bong-service.ts'

function setup(t) {
  const database = createTestDatabase()
  t.after(() => database.close())
  const call = (user, action, data = {}) => executeAction(createD1BongRepository(database), user, action, data)
  return { database, call }
}

test('new teachers receive the default theme without creating settings', async t => {
  const { database, call } = setup(t)
  assert.deepEqual(await call('teacher-a', 'settings.get'), { teacherName: null, themeId: 'rose' })
  assert.equal(database.sqlite.prepare('SELECT COUNT(*) AS n FROM teacher_settings').get().n, 0)
})

test('settings persist a normalized Vietnamese name and update only the signed-in teacher', async t => {
  const { database, call } = setup(t)
  const expected = { teacherName: 'Cô Nguyễn Ánh', themeId: 'sage' }
  assert.deepEqual(await call('teacher-a', 'settings.update', { teacherName: '  Cô Nguyễn Ánh  ', themeId: 'sage' }), expected)
  // Each call uses a new repository, so the result must survive outside process-local cache.
  assert.deepEqual(await call('teacher-a', 'settings.get'), expected)
  assert.deepEqual(await call('teacher-b', 'settings.get'), { teacherName: null, themeId: 'rose' })
  await call('teacher-b', 'settings.update', { userId: 'teacher-a', teacherName: 'Thầy Bình', themeId: 'sky' })
  assert.deepEqual(await call('teacher-a', 'settings.get'), expected)
  await call('teacher-a', 'settings.update', { teacherName: 'Cô Ánh', themeId: 'lavender' })
  assert.deepEqual(await call('teacher-a', 'settings.get'), { teacherName: 'Cô Ánh', themeId: 'lavender' })
  assert.equal(database.sqlite.prepare('SELECT COUNT(*) AS n FROM teacher_settings').get().n, 2)
  assert.equal(database.sqlite.prepare("SELECT COUNT(*) AS n FROM audit_events WHERE entity_type='teacher_settings'").get().n, 3)
})

test('invalid settings and unsupported settings actions cannot change the stored profile', async t => {
  const { database, call } = setup(t)
  const initial = { teacherName: 'Cô Ánh', themeId: 'rose' }
  await call('teacher-a', 'settings.update', initial)
  for (const draft of [
    { teacherName: '', themeId: 'rose' }, { teacherName: '   ', themeId: 'sage' },
    { teacherName: 'a'.repeat(81), themeId: 'sky' }, { teacherName: 123, themeId: 'rose' },
    { teacherName: 'Cô Ánh', themeId: 'unknown' }, { teacherName: 'Cô Ánh' },
    { teacherName: 'Cô\nÁnh', themeId: 'rose' },
  ]) await assert.rejects(call('teacher-a', 'settings.update', draft), error => error.status === 400)
  await assert.rejects(call('teacher-a', 'settings.delete'), error => error.status === 404)
  await assert.rejects(call('', 'settings.update', initial), error => error.status === 401)
  assert.deepEqual(await call('teacher-a', 'settings.get'), initial)
  assert.equal(database.sqlite.prepare('SELECT COUNT(*) AS n FROM audit_events').get().n, 1)
})

test('settings and their audit event roll back together if the audit fails', async t => {
  const { database, call } = setup(t)
  const initial = { teacherName: 'Cô Ánh', themeId: 'rose' }
  await call('teacher-a', 'settings.update', initial)
  database.sqlite.exec("CREATE TRIGGER fail_settings_audit BEFORE INSERT ON audit_events WHEN NEW.entity_type='teacher_settings' BEGIN SELECT RAISE(ABORT, 'synthetic audit failure'); END")
  await assert.rejects(call('teacher-a', 'settings.update', { teacherName: 'Tên mới', themeId: 'teal' }), /synthetic audit failure/)
  assert.deepEqual(await call('teacher-a', 'settings.get'), initial)
})

test('business backup audit records settings changes without storing preference values', async t => {
  const { call } = setup(t)
  await call('teacher-a', 'settings.update', { teacherName: 'Tên cũ riêng tư', themeId: 'sage' })
  await call('teacher-a', 'settings.update', { teacherName: 'Tên mới riêng tư', themeId: 'teal' })
  const backup = await call('teacher-a', 'backup.export')
  const events = backup.tables.audit_events.filter(event => event.entity_type === 'teacher_settings')
  assert.equal(events.length, 2)
  for (const event of events) {
    assert.deepEqual(JSON.parse(event.detail_json), { fields: ['teacherName', 'themeId'] })
  }
  const serialized = JSON.stringify(backup)
  assert.ok(!serialized.includes('Tên cũ riêng tư'))
  assert.ok(!serialized.includes('Tên mới riêng tư'))
})
