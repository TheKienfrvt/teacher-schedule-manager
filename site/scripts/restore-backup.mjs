import { readFileSync, writeFileSync, mkdtempSync, rmSync, mkdirSync, existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildRestoreSql } from './backup-restore-sql.mjs'

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)))
const [backupPath, targetUserId] = process.argv.slice(2)
if (!backupPath || !targetUserId) {
  process.stderr.write('Cách dùng: node scripts/restore-backup.mjs <file-sao-luu.json> <user-id-local>\n')
  process.exit(2)
}
const backup = JSON.parse(readFileSync(path.resolve(backupPath), 'utf8'))
const sql = buildRestoreSql(backup, targetUserId)
const config = path.join(root, 'dist', 'server', 'wrangler.json')
if (!existsSync(config)) throw new Error('Cần build Site trước khi khôi phục local')
const target = path.join(root, 'outputs', `restore-${Date.now()}`)
mkdirSync(target, { recursive: false })
const temporary = mkdtempSync(path.join(tmpdir(), 'bong-restore-sql-'))
const wrangler = path.join(root, 'node_modules', 'wrangler', 'bin', 'wrangler.js')
function execute(file) {
  const result = spawnSync(process.execPath, [wrangler, 'd1', 'execute', 'DB', '--local', '--config', config, '--persist-to', target, '--file', file], { cwd: root, encoding: 'utf8' })
  if (result.status !== 0) throw new Error(`Khôi phục local thất bại: ${(result.stderr || result.stdout).slice(-1200)}`)
}
try {
  const journal = JSON.parse(readFileSync(path.join(root, 'drizzle', 'meta', '_journal.json'), 'utf8'))
  for (const entry of journal.entries) execute(path.join(root, 'drizzle', `${entry.tag}.sql`))
  const file = path.join(temporary, 'restore.sql')
  writeFileSync(file, sql)
  execute(file)
  process.stdout.write(`Đã khôi phục vào D1 local riêng: ${target}\n`)
} finally {
  if (temporary.startsWith(path.join(tmpdir(), 'bong-restore-sql-'))) rmSync(temporary, { recursive: true, force: true })
}
