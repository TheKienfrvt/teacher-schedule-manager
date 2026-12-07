import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as gateways from '../../../src/web/gateways/bong-api.ts'

const reads = [
  ['settings.get', {}, 'settings'],
  ['students.list', {}, 'students'],
  ['sessions.list', { startAt: '2026-12-01T00:00:00Z', endAt: '2027-01-01T00:00:00Z' }, 'sessions'],
  ['attendance.listForSession', { sessionId: 'lesson' }, 'attendance'],
  ['attendance.listMissed', {}, 'attendance'],
  ['attendance.summary', { selectedDate: '2026-12-06', studentId: null }, 'summary'],
  ['reports.monthly', { period: '2026-12' }, 'reports'],
]
const mutations = [
  ['settings.update', ['settings']],
  ['students.create', ['students', 'reports']],
  ['students.update', ['students', 'reports']],
  ['students.addRate', ['students']],
  ...['students.addWeeklyRule', 'students.addWeeklyRules', 'students.stopWeeklyRule', 'students.stopWeeklyRules'].map(action => [action, ['students', 'sessions', 'attendance']]),
  ...['sessions.create', 'sessions.update', 'sessions.softDelete'].map(action => [action, ['sessions', 'attendance']]),
  ...['attendance.finalize', 'attendance.revise', 'attendance.clear'].map(action => [action, ['sessions', 'attendance', 'summary', 'reports']]),
  ['attendance.addAdjustment', ['attendance', 'summary', 'reports']],
  ['payments.create', ['reports']],
]
function create(userId, options) {
  assert.equal(typeof gateways.createSiteGateways, 'function', 'Expose an account-scoped gateway factory instead of shared singleton gateways')
  return gateways.createSiteGateways(userId, options)
}
function deferred() {
  let resolve, reject
  const promise = new Promise((yes, no) => { resolve = yes; reject = no })
  return { promise, resolve, reject }
}
function harness() {
  const requests = []
  let clock = 0
  let handler = ({ action }) => Response.json({ data: { action, version: requests.length } })
  const fetcher = async (url, init) => {
    const request = { ...JSON.parse(init.body), url, init }
    requests.push(request)
    const response = await handler(request)
    if (!response.headers.has('x-bong-user-id')) response.headers.set('x-bong-user-id', init.headers['x-bong-expected-user-id'] ?? 'account-A')
    return response
  }
  const make = (user = 'account-A', options = {}) => create(user, { fetcher, now: () => clock, ...options })
  return { requests, fetcher, make, setTime: value => { clock = value }, respond: next => { handler = next } }
}

test('settings share reads and saving preferences refreshes only their own cache', async () => {
  const h = harness(), api = h.make()
  h.respond(({ action, data }) => Response.json({ data: action === 'settings.update' ? data : action === 'settings.get' ? { teacherName: 'Cô Ánh', themeId: 'rose' } : [] }))
  assert.deepEqual(await Promise.all([api.settings.get(), api.settings.get()]), [
    { teacherName: 'Cô Ánh', themeId: 'rose' }, { teacherName: 'Cô Ánh', themeId: 'rose' },
  ])
  await api.students.list()
  await api.reports.monthly('2026-12')
  const saved = await api.settings.update({ teacherName: 'Cô Bình', themeId: 'sage' })
  assert.deepEqual(saved, { teacherName: 'Cô Bình', themeId: 'sage' })
  await api.settings.get()
  await api.students.list()
  await api.reports.monthly('2026-12')
  assert.deepEqual(h.requests.map(r => r.action), ['settings.get', 'students.list', 'reports.monthly', 'settings.update', 'settings.get'])
})

test('simultaneous reads share one transport, remain fresh for 60 seconds, and keep periods separate', async () => {
  const h = harness(), api = h.make()
  const first = await Promise.all([api.reports.monthly('2026-12'), api.reports.monthly('2026-12')])
  assert.deepEqual(first[0], first[1])
  assert.equal(h.requests.length, 1)
  h.setTime(59999)
  assert.deepEqual(await api.reports.monthly('2026-12'), first[0])
  assert.equal(h.requests.length, 1)
  await api.reports.monthly('2026-11')
  assert.equal(h.requests.length, 2)
  h.setTime(60000)
  await api.reports.monthly('2026-12')
  assert.equal(h.requests.length, 3)
  assert.equal(h.requests[0].url, '/api/bong')
  assert.equal(h.requests[0].init.cache, 'no-store')
  assert.deepEqual(JSON.parse(h.requests[0].init.body), { action: 'reports.monthly', data: { period: '2026-12' } })
})

test('network, HTTP and malformed JSON errors are never cached or retried automatically', async () => {
  for (const handler of [() => { throw new Error('offline') }, () => Response.json({ error: 'retry later' }, { status: 503 }), () => new Response('{')]) {
    const h = harness(), api = h.make()
    h.respond(handler)
    await assert.rejects(api.students.list())
    assert.equal(h.requests.length, 1)
    h.respond(() => Response.json({ data: [] }))
    assert.deepEqual(await api.students.list(), [])
    assert.equal(h.requests.length, 2)
  }
})

test('each account and each mounted instance owns its cache', async () => {
  const h = harness(), a = h.make('A'), b = h.make('B'), anotherA = h.make('A')
  const values = await Promise.all([a.students.list(), b.students.list(), anotherA.students.list()])
  assert.equal(h.requests.length, 3)
  assert.notDeepEqual(values[0], values[1])
  a.dispose()
  await assert.rejects(a.students.list())
  await b.students.list()
  assert.equal(h.requests.length, 3)
})

test('401 disposes the whole instance even with invalid JSON, and rejects late responses', async () => {
  const h = harness(), slow = deferred()
  let unauthorized = 0
  const api = h.make('A', { onUnauthorized: () => { unauthorized++ } })
  await api.students.list()
  h.respond(({ action }) => action === 'reports.monthly' ? slow.promise : new Response('{', { status: 401 }))
  const late = assert.rejects(api.reports.monthly('2026-12'))
  await assert.rejects(api.attendance.listMissed())
  slow.resolve(Response.json({ data: 'private old data' }))
  await late
  await assert.rejects(api.students.list())
  await assert.rejects(api.sessions.softDelete('lesson'))
  assert.equal(h.requests.length, 3)
  assert.equal(unauthorized, 1)
})

test('dispose is idempotent, aborts in-flight work and never delivers its result', async () => {
  const h = harness(), slow = deferred(), api = h.make()
  h.respond(() => slow.promise)
  const result = assert.rejects(api.students.list())
  await Promise.resolve()
  api.dispose(); api.dispose()
  assert.equal(h.requests[0].init.signal.aborted, true)
  slow.resolve(Response.json({ data: 'old' }))
  await result
  await assert.rejects(api.students.list())
  assert.equal(h.requests.length, 1)
})

test('at most 100 successful results are cached, retaining recently used entries', async () => {
  const h = harness(), api = h.make()
  const period = index => `${2000 + Math.floor(index / 12)}-${String(index % 12 + 1).padStart(2, '0')}`
  for (let index = 0; index < 100; index++) await api.reports.monthly(period(index))
  await api.reports.monthly(period(0))
  await api.reports.monthly(period(100))
  await api.reports.monthly(period(0))
  assert.equal(h.requests.length, 101)
  await api.reports.monthly(period(1))
  assert.equal(h.requests.length, 102)
})

for (const [action, groups] of mutations) test(`${action} invalidates only its dependent reads, even on an uncertain failure`, async () => {
  for (const fails of [false, true]) {
    const h = harness(), api = h.make()
    for (const [read, data] of reads) await api.api.call(read, data)
    h.respond(request => {
      if (fails && request.action === action) throw new Error('connection lost after commit')
      return Response.json({ data: request.action })
    })
    const write = api.api.call(action, {})
    if (fails) await assert.rejects(write)
    else await write
    const start = h.requests.length
    for (const [read, data] of reads) await api.api.call(read, data)
    assert.deepEqual(h.requests.slice(start).map(request => request.action).sort(), reads.filter(([, , group]) => groups.includes(group)).map(([read]) => read).sort())
  }
})

test('writes always use separate transports and are never automatically retried', async () => {
  const h = harness(), api = h.make()
  h.respond(() => { throw new Error('connection lost') })
  const results = await Promise.allSettled([api.reports.addPayment({}), api.reports.addPayment({})])
  assert.ok(results.every(result => result.status === 'rejected'))
  assert.equal(h.requests.length, 2)
})

test('a late pre-write read is replaced by one shared fresh read after invalidation', async () => {
  const h = harness(), old = deferred(), api = h.make()
  h.respond(({ action }) => action === 'reports.monthly' ? old.promise : Response.json({ data: null }))
  const before = api.reports.monthly('2026-12')
  await Promise.resolve()
  await api.reports.addPayment({})
  h.respond(() => Response.json({ data: 'new after payment' }))
  const after = api.reports.monthly('2026-12')
  old.resolve(Response.json({ data: 'stale before payment' }))
  assert.deepEqual(await Promise.all([before, after]), ['new after payment', 'new after payment'])
  assert.equal(h.requests.filter(request => request.action === 'reports.monthly').length, 2)
  assert.equal(await api.reports.monthly('2026-12'), 'new after payment')
})

test('reads wait for all related writes, while unrelated cached reads remain available', async () => {
  const h = harness(), first = deferred(), second = deferred(), api = h.make()
  await api.students.list()
  let writes = 0
  h.respond(({ action }) => action === 'payments.create' ? (++writes === 1 ? first.promise : second.promise) : Response.json({ data: 'committed' }))
  const a = api.reports.addPayment({}), b = api.reports.addPayment({})
  const read = api.reports.monthly('2026-12')
  await api.students.list()
  assert.equal(h.requests.length, 3)
  first.resolve(Response.json({ data: null })); await a
  assert.equal(h.requests.length, 3)
  second.resolve(Response.json({ data: null })); await b
  assert.equal(await read, 'committed')
  assert.equal(h.requests.filter(request => request.action === 'reports.monthly').length, 1)
})

test('an obsolete failed read also follows invalidation without poisoning the fresh cache', async () => {
  const h = harness(), old = deferred(), api = h.make()
  h.respond(() => old.promise)
  const read = api.students.list()
  await Promise.resolve()
  h.respond(() => Response.json({ data: 'new name' }))
  await api.students.update('student', { name: 'new', contact: '', notes: '' })
  old.reject(new Error('old failed transport'))
  assert.equal(await read, 'new name')
  assert.equal(await api.students.list(), 'new name')
  assert.equal(h.requests.length, 3)
})

test('clear invalidates both cached and pending results without disposing the active account', async () => {
  const h = harness(), slow = deferred(), api = h.make()
  await api.students.list()
  h.respond(() => slow.promise)
  const read = api.reports.monthly('2026-12')
  await Promise.resolve()
  api.api.clear()
  h.respond(() => Response.json({ data: 'fresh' }))
  slow.resolve(Response.json({ data: 'old' }))
  assert.equal(await read, 'fresh')
  assert.equal(await api.students.list(), 'fresh')
})

test('business gateways preserve payloads for rates, weekly rules, sessions and attendance', async () => {
  const h = harness(), api = h.make()
  const weekly = { studentId: 'student', weekdays: [1, 3], time: '18:00', minutes: 90, mode: 'online', startDate: '2026-12-01' }
  await api.students.addRate('student', '2026-12-01', 123456)
  await api.students.addWeeklyRules(weekly)
  await api.students.stopWeeklyRules('student', '2026-12-06')
  await api.sessions.update('lesson', { studentIds: ['student'], startAt: '2026-12-06T11:00:00Z', minutes: 90, mode: 'online', location: null, meetingUrl: null, notes: null })
  await api.attendance.addAdjustment('student', 'row', -2345, 'reason')
  assert.deepEqual(h.requests.map(({ action, data }) => ({ action, data })), [
    { action: 'students.addRate', data: { id: 'student', effectiveFrom: '2026-12-01', rateVndPerHour: 123456 } },
    { action: 'students.addWeeklyRules', data: weekly },
    { action: 'students.stopWeeklyRules', data: { studentId: 'student', stopFrom: '2026-12-06' } },
    { action: 'sessions.update', data: { id: 'lesson', studentIds: ['student'], startAt: '2026-12-06T11:00:00Z', minutes: 90, mode: 'online', location: null, meetingUrl: null, notes: null } },
    { action: 'attendance.addAdjustment', data: { studentId: 'student', sessionStudentId: 'row', amountVnd: -2345, reason: 'reason' } },
  ])
})

test('a live tab sends its expected account and rejects a response from a changed session', async () => {
  const h = harness()
  let invalidated = 0
  const api = h.make('A', { onUnauthorized: () => { invalidated++ } })
  await api.students.list()
  assert.equal(h.requests[0].init.headers['x-bong-expected-user-id'], 'A')
  h.respond(() => Response.json({ data: 'B private data' }, { headers: { 'x-bong-user-id': 'B' } }))
  await assert.rejects(api.reports.monthly('2026-12'))
  await assert.rejects(api.students.list())
  await assert.rejects(api.reports.addPayment({}))
  assert.equal(invalidated, 1)
  assert.equal(h.requests.length, 2)
})

test('a successful response without verified account identity is never accepted', async () => {
  const api = create('A', { fetcher: async () => Response.json({ data: 'unverified' }) })
  await assert.rejects(api.students.list())
  await assert.rejects(api.students.list())
})
