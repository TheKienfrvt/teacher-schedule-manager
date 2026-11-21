import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildRestoreSql } from './backup-restore-sql.mjs'

test('restores a backup under the target user and escapes text safely', () => {
  const backup = { format: 'bong-backup-v1', tables: {
    students: [{ id: 's1', user_id: 'old', name: "O'An", contact: null, notes: null, archived_at: null, created_at: '2026-11-15' }],
    rate_history: [], sessions: [], session_students: [], fee_adjustments: [], payments: [], audit_events: [],
  } }
  const sql = buildRestoreSql(backup, 'new-user')
  assert.match(sql, /'O''An'/)
  assert.match(sql, /'new-user'/)
  assert.doesNotMatch(sql, /'old'/)
})

test('rejects unexpected columns rather than executing them', () => {
  const backup = { format: 'bong-backup-v1', tables: {
    students: [{ id: 's1', 'name); DROP TABLE students;--': 'bad' }],
    rate_history: [], sessions: [], session_students: [], fee_adjustments: [], payments: [], audit_events: [],
  } }
  assert.throws(() => buildRestoreSql(backup, 'new-user'), /cột không hợp lệ/)
})

test('restores weekly rules before generated sessions', () => {
  const backup = { format: 'bong-backup-v1', tables: {
    students: [{ id: 's1', user_id: 'old', name: 'Minh', created_at: '2026-11-16' }],
    rate_history: [], weekly_rules: [{ id: 'r1', user_id: 'old', student_id: 's1', weekday: 1, local_time: '18:00', minutes: 60, mode: 'in_person', start_date: '2026-11-16', created_at: '2026-11-16' }],
    sessions: [{ id: 'l1', user_id: 'old', planned_start_at: '2026-11-16T11:00:00.000Z', planned_end_at: '2026-11-16T12:00:00.000Z', planned_minutes: 60, mode: 'in_person', weekly_rule_id: 'r1', recurrence_date: '2026-11-16', created_at: '2026-11-16' }],
    session_students: [], fee_adjustments: [], payments: [], audit_events: [],
  } }
  const sql = buildRestoreSql(backup, 'new-user')
  assert.ok(sql.indexOf('INSERT INTO weekly_rules') < sql.indexOf('INSERT INTO sessions'))
  assert.match(sql, /'r1','2026-11-16'/)
})
