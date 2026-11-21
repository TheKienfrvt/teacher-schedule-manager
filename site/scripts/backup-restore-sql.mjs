const columns = {
  students: ['id', 'user_id', 'name', 'contact', 'notes', 'archived_at', 'created_at'],
  rate_history: ['id', 'user_id', 'student_id', 'effective_from', 'rate_vnd_per_hour', 'created_at'],
  weekly_rules: ['id', 'user_id', 'student_id', 'weekday', 'local_time', 'minutes', 'mode', 'start_date', 'end_date', 'created_at'],
  sessions: ['id', 'user_id', 'planned_start_at', 'planned_end_at', 'planned_minutes', 'mode', 'location', 'meeting_url', 'notes', 'weekly_rule_id', 'recurrence_date', 'deleted_at', 'created_at'],
  session_students: ['id', 'user_id', 'session_id', 'student_id', 'status', 'actual_start_at', 'actual_minutes', 'rate_snapshot_vnd_per_hour', 'charge_vnd', 'makeup_for_id', 'created_at'],
  fee_adjustments: ['id', 'user_id', 'student_id', 'session_student_id', 'amount_vnd', 'reason', 'kind', 'period_month', 'created_at'],
  payments: ['id', 'user_id', 'student_id', 'period_month', 'kind', 'amount_vnd', 'paid_on', 'method', 'note', 'created_at'],
  audit_events: ['id', 'user_id', 'entity_type', 'entity_id', 'action', 'detail_json', 'created_at'],
}

function literal(value) {
  if (value === null) return 'NULL'
  if (typeof value === 'number' && Number.isSafeInteger(value)) return String(value)
  if (typeof value === 'string' && !value.includes('\0')) return `'${value.replaceAll("'", "''")}'`
  throw new Error('Giá trị sao lưu không hợp lệ')
}

export function buildRestoreSql(backup, targetUserId) {
  if (!backup || backup.format !== 'bong-backup-v1' || !backup.tables || typeof backup.tables !== 'object') throw new Error('Định dạng sao lưu không hợp lệ')
  if (typeof targetUserId !== 'string' || !targetUserId.trim()) throw new Error('Tài khoản đích không hợp lệ')
  const statements = []
  for (const [table, allowed] of Object.entries(columns)) {
    const rows = table === 'weekly_rules' && backup.tables[table] === undefined ? [] : backup.tables[table]
    if (!Array.isArray(rows)) throw new Error(`Thiếu bảng ${table}`)
    for (const row of rows) {
      if (!row || typeof row !== 'object' || Array.isArray(row)) throw new Error(`Dòng ${table} không hợp lệ`)
      if (Object.keys(row).some((key) => !allowed.includes(key))) throw new Error(`Có cột không hợp lệ trong ${table}`)
      const values = { ...row, user_id: targetUserId }
      const selected = allowed.filter((key) => Object.hasOwn(values, key))
      statements.push(`INSERT INTO ${table} (${selected.join(',')}) VALUES (${selected.map((key) => literal(values[key])).join(',')});`)
    }
  }
  return `${statements.join('\n')}\n`
}
