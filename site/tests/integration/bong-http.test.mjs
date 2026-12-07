import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createTestDatabase } from '../helpers/sqlite-d1.mjs'
import { createBongService } from '../../src/composition/bong.ts'
import { createBongPost } from '../../src/web/http/bong-handler.ts'

function setup(t, user = { userId: 'teacher-http' }) {
  const database = createTestDatabase()
  t.after(() => database.close())
  const handler = createBongPost({ getUser: async () => user, getService: () => createBongService(database), logError: () => {} })
  const request = payload => handler(new Request('http://localhost/api/bong', { method: 'POST', body: JSON.stringify(payload) }))
  return { database, request }
}

test('HTTP adapter authenticates before attempting database access', async () => {
  const handler = createBongPost({ getUser: async () => null, getService: () => { throw new Error('must not access database') }, logError: () => {} })
  const response = await handler(new Request('http://localhost/api/bong', { method: 'POST' }))
  assert.equal(response.status, 401)
  assert.equal((await response.json()).error, 'Cần đăng nhập ChatGPT')
})

test('HTTP adapter returns service response with no-store and keeps error status contract', async t => {
  const { request } = setup(t)
  const response = await request({ action: 'students.list' })
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await response.json(), { data: [] })
  assert.equal((await request({ action: 'students.create', data: { name: '' } })).status, 400)
  assert.equal((await request({ action: 'no.such.action' })).status, 404)
})

test('HTTP adapter reports missing binding and hides unexpected database errors', async t => {
  const missing = createBongPost({ getUser: async () => ({ userId: 'teacher' }), getService: () => null, logError: () => {} })
  assert.equal((await missing(new Request('http://localhost/api/bong'))).status, 503)
  const { database, request } = setup(t)
  database.sqlite.exec('DROP TABLE weekly_rules')
  const response = await request({ action: 'students.list' })
  assert.equal(response.status, 500)
  assert.deepEqual(await response.json(), { error: 'Không thể xử lý lúc này. Vui lòng thử lại.' })
})

test('HTTP adapter retains JSON envelope validation and malformed JSON behavior', async t => {
  const { request } = setup(t)
  assert.equal((await request([])).status, 400)
  assert.equal((await request({ action: 'students.list', data: [] })).status, 400)
  const handler = createBongPost({ getUser: async () => ({ userId: 'teacher' }), getService: () => ({ execute: async () => [] }), logError: () => {} })
  const response = await handler(new Request('http://localhost/api/bong', { method: 'POST', body: '{broken' }))
  assert.equal(response.status, 500)
})

test('HTTP adapter rejects an old tab account before obtaining services or writing', async () => {
  let serviceCalls = 0
  const handler = createBongPost({
    getUser: async () => ({ userId: 'account-B' }),
    getService: () => { serviceCalls++; return { execute: async () => null } },
    logError: () => {},
  })
  const response = await handler(new Request('http://localhost/api/bong', {
    method: 'POST', headers: { 'x-bong-expected-user-id': 'account-A' },
    body: JSON.stringify({ action: 'students.create', data: { name: 'Must not save under B' } }),
  }))
  assert.equal(response.status, 409)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.equal(response.headers.get('x-bong-user-id'), 'account-B')
  assert.equal(serviceCalls, 0)
})

test('HTTP responses identify the authenticated account without changing the JSON envelope', async t => {
  const { request } = setup(t, { userId: 'verified-user' })
  for (const payload of [{ action: 'students.list' }, { action: 'no.such.action' }]) {
    const response = await request(payload)
    assert.equal(response.headers.get('x-bong-user-id'), 'verified-user')
    assert.equal(response.headers.get('cache-control'), 'no-store')
  }
})
