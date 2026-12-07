import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

// This script writes fixtures: run only against a separately initialized QA checkout.
const base = process.env.SITE_URL ?? 'http://127.0.0.1:5173'
assert.equal(process.env.BONG_API_QA, '1', 'Set BONG_API_QA=1 only for an isolated QA database')
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(base).hostname), 'QA must use loopback')
const baseline = process.argv.includes('--baseline')
const chrome = process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
const period = today.slice(0, 7)
const tag = `${baseline ? 'ZZ baseline' : 'API QA'} ${Date.now()}`
const names = [`${tag} A`, `${tag} B`]
async function call(action, data = {}) {
  const response = await fetch(`${base}/api/bong`, { method: 'POST', headers: { 'content-type': 'application/json', cookie: '__sites_local_auth=1' }, body: JSON.stringify({ action, data }) })
  const result = await response.json()
  assert.equal(response.ok, true, `${action}: ${result.error}`)
  return result.data
}
for (const name of names) await call('students.create', { name, contact: '', notes: '', effectiveFrom: `${period}-01`, rateVndPerHour: 100000 })
const students = (await call('students.list')).filter(student => names.includes(student.name))
for (const [index, name] of names.entries()) await call('sessions.create', {
  studentIds: [students.find(student => student.name === name).id],
  startAt: new Date(`${today}T${index ? '11' : '09'}:00:00+07:00`).toISOString(), minutes: 60,
  mode: 'in_person', location: null, meetingUrl: null, notes: tag,
})
const startingMonthDue = (await call('reports.monthly', { period })).totals.dueVnd
const money = value => `${new Intl.NumberFormat('vi-VN').format(value)}đ`

async function waitFor(check, timeout = 30000) {
  const start = Date.now()
  while (Date.now() - start < timeout) {
    const value = await check()
    if (value) return value
    await new Promise(done => setTimeout(done, 100))
  }
  throw new Error('Browser timeout')
}
const profile = await mkdtemp(join(tmpdir(), 'bong-api-qa-'))
const browser = spawn(chrome, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore', windowsHide: true })
let socket
let secondSocket
try {
  const port = await waitFor(async () => {
    try { return Number((await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]) } catch { return null }
  })
  const pages = await (await fetch(`http://127.0.0.1:${port}/json`)).json()
  socket = new WebSocket(pages.find(page => page.type === 'page').webSocketDebuggerUrl)
  await new Promise((done, fail) => { socket.addEventListener('open', done, { once: true }); socket.addEventListener('error', fail, { once: true }) })
  let sequence = 0
  let lastRequestAt = 0
  const pending = new Map()
  const activeRequests = new Set()
  const requests = []
  const browserErrors = []
  let failNextDetail = false
  let refreshFailureInjected = false
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data)
    if (message.method === 'Fetch.requestPaused') {
      const action = JSON.parse(message.params.request.postData ?? '{}').action
      const fail = failNextDetail && action === 'attendance.listForSession'
      if (fail) { failNextDetail = false; refreshFailureInjected = true }
      void send(fail ? 'Fetch.failRequest' : 'Fetch.continueRequest', { requestId: message.params.requestId, ...(fail ? { errorReason: 'Failed' } : {}) }).catch(error => browserErrors.push(error.message))
    }
    if (message.method === 'Network.requestWillBeSent' && new URL(message.params.request.url).pathname === '/api/bong') {
      const { action, data } = JSON.parse(message.params.request.postData)
      requests.push({ action, data })
      activeRequests.add(message.params.requestId)
      lastRequestAt = Date.now()
    }
    if (message.method === 'Network.loadingFinished' || message.method === 'Network.loadingFailed') activeRequests.delete(message.params.requestId)
    if (message.method === 'Runtime.exceptionThrown') browserErrors.push(message.params.exceptionDetails.text)
    const task = pending.get(message.id)
    if (!task) return
    pending.delete(message.id)
    if (message.error) task.fail(new Error(message.error.message))
    else task.done(message.result)
  })
  const send = (method, params = {}) => new Promise((done, fail) => {
    const id = ++sequence
    pending.set(id, { done, fail })
    socket.send(JSON.stringify({ id, method, params }))
  })
  const evaluate = async expression => {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
    if (result.exceptionDetails) throw new Error(`Browser JavaScript: ${result.exceptionDetails.exception?.description ?? result.exceptionDetails.text}`)
    return result.result.value
  }
  const idle = () => waitFor(() => Promise.resolve(activeRequests.size === 0 && Date.now() - lastRequestAt >= 250))
  const nav = async (index, title, ready) => {
    await evaluate(`document.querySelectorAll('.main-nav button')[${index}].click()`)
    await waitFor(() => evaluate(`document.querySelector('h1')?.textContent === ${JSON.stringify(title)} && (${ready})`))
    await idle()
  }
  const calendar = () => nav(0, 'Lịch học', "!!document.querySelector('.tuition-summary') && !document.body.textContent.includes('Đang tải lịch')")
  const reports = () => nav(2, 'Học phí tháng', "!!document.querySelector('.monthly-overview') && !document.body.textContent.includes('Đang tải học phí')")
  const card = name => `[...document.querySelectorAll('.session-card')].find(card => card.querySelector('h3').textContent === ${JSON.stringify(name)})`
  const openAttendance = async name => {
    await evaluate(`${card(name)}.querySelector('.attendance-panel > button').click()`)
    await waitFor(() => evaluate(`${card(name)}.querySelectorAll('.attendance-student').length === 1 && !${card(name)}.textContent.includes('Đang tải điểm danh')`))
    await idle()
  }
  const setInput = async (selector, value) => evaluate(`(() => {
    const input = ${selector};
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, ${JSON.stringify(value)});
    input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true }));
  })()`)
  const reportCard = name => `[...document.querySelectorAll('.monthly-student')].find(card => card.querySelector('h3').textContent === ${JSON.stringify(name)})`
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Network.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1100, deviceScaleFactor: 1, mobile: false })
  await send('Page.navigate', { url: `${base}/signin-with-chatgpt?return_to=%2F` })
  await waitFor(() => evaluate("document.querySelector('h1')?.textContent === 'Lịch học' && !!document.querySelector('.tuition-summary') && !document.body.textContent.includes('Đang tải lịch')"))
  await idle()
  const initialSummaryCalls = requests.filter(request => request.action === 'attendance.summary').length
  await nav(1, 'Học sinh', "!document.body.textContent.includes('Đang tải học sinh')")
  await calendar()
  await reports()
  await calendar()
  await openAttendance(names[0])
  await evaluate(`${card(names[0])}.querySelector('.attendance-panel > button').click()`)
  await openAttendance(names[0])
  await evaluate("document.querySelector('.period-navigation button:last-child').click()")
  await waitFor(() => evaluate(`document.querySelector('.calendar-controls input[type=date]').value !== ${JSON.stringify(today)} && !document.body.textContent.includes('Đang tải lịch')`))
  await idle()
  await evaluate("document.querySelector('.period-navigation button:first-child').click()")
  await waitFor(() => evaluate(`document.querySelector('.calendar-controls input[type=date]').value === ${JSON.stringify(today)} && !document.body.textContent.includes('Đang tải lịch')`))
  await idle()
  await reports()
  await calendar()
  await openAttendance(names[0])
  const counts = Object.fromEntries([...new Set(requests.map(request => request.action))].sort().map(action => [action, requests.filter(request => request.action === action).length]))
  const result = { mode: baseline ? 'baseline' : 'optimized', flow: 'initial calendar; students/calendar/reports/calendar; attendance close/reopen; next/previous week; reports/calendar/attendance', initialSummaryCalls, requests: requests.length, counts }
  await mkdir(resolve('outputs'), { recursive: true })
  await writeFile(resolve(`outputs/api-calls-${result.mode}.json`), JSON.stringify(result, null, 2))
  console.log(JSON.stringify(result))
  assert.equal(initialSummaryCalls, 1, 'Opening calendar should read its summary once')
  assert.deepEqual(counts, { 'attendance.listForSession': 1, 'attendance.listMissed': 1, 'attendance.summary': 2, 'reports.monthly': 1, 'sessions.list': 2, 'students.list': 1 }, 'Read flow should reuse fresh data and in-flight requests')

  // Check visible values after writes, rather than assuming fewer requests means correctness.
  if (!baseline) {
    for (const name of names) {
      if (name !== names[0]) await openAttendance(name)
      await evaluate(`[...${card(name)}.querySelectorAll('button')].find(button => button.textContent === ${JSON.stringify(`Lưu điểm danh ${name}`)}).click()`)
      await waitFor(() => evaluate(`${card(name)}.textContent.includes('Đã học') && ![...${card(name)}.querySelectorAll('button')].some(button => button.disabled)`))
      await idle()
    }
    await waitFor(() => evaluate(`document.querySelector('.tuition-summary-grid p:first-child strong')?.textContent === ${JSON.stringify(money(startingMonthDue + 200000))}`))
    await reports()
    assert.ok((await evaluate(`${reportCard(names[0])}.textContent`)).includes('100.000đ'))
    await calendar()
    await openAttendance(names[0])
    await evaluate(`[...${card(names[0])}.querySelectorAll('button')].find(button => button.textContent === 'Điều chỉnh tiền').click()`)
    await setInput(`${card(names[0])}.querySelector('input[inputmode=decimal]')`, '-20000')
    await evaluate(`${card(names[0])}.querySelector('form').requestSubmit()`)
    await waitFor(() => evaluate(`document.querySelector('.tuition-summary-grid p:first-child strong')?.textContent === ${JSON.stringify(money(startingMonthDue + 180000))}`))
    await idle()
    await reports()
    assert.ok((await evaluate(`${reportCard(names[0])}.textContent`)).includes('80.000đ'))
    await evaluate(`${reportCard(names[0])}.querySelector('button').click()`)
    await waitFor(() => evaluate("!!document.querySelector('.monthly-detail')"))
    await evaluate("[...document.querySelectorAll('.monthly-detail button')].find(button => button.textContent === 'Ghi nhận tiền / hoàn tiền').click()")
    await setInput("document.querySelector('.monthly-payment-form input[inputmode=numeric]')", '30000')
    await evaluate("document.querySelector('.monthly-payment-form').requestSubmit()")
    await waitFor(() => evaluate(`!document.querySelector('.monthly-payment-form') && ${reportCard(names[0])}.textContent.includes('50.000đ')`))
    await idle()
    await calendar()
    await reports()
    assert.ok((await evaluate(`${reportCard(names[0])}.textContent`)).includes('30.000đ'))
    assert.ok((await evaluate(`${reportCard(names[0])}.textContent`)).includes('50.000đ'))
    const own = (await call('reports.monthly', { period })).students.find(student => student.name === names[0])
    assert.equal(own.totals.dueVnd, 80000)
    assert.equal(own.totals.paidVnd, 30000)
    assert.equal(own.totals.remainingVnd, 50000)

    // A committed adjustment must refresh the visible total even if detail reload fails.
    await calendar()
    await openAttendance(names[0])
    await send('Fetch.enable', { patterns: [{ urlPattern: '*/api/bong', requestStage: 'Request' }] })
    failNextDetail = true
    await evaluate(`[...${card(names[0])}.querySelectorAll('button')].find(button => button.textContent === 'Điều chỉnh tiền').click()`)
    await setInput(`${card(names[0])}.querySelector('input[inputmode=decimal]')`, '-5000')
    await evaluate(`${card(names[0])}.querySelector('form').requestSubmit()`)
    await waitFor(() => Promise.resolve(refreshFailureInjected))
    await idle()
    assert.equal(await evaluate("document.querySelector('.tuition-summary-grid p:first-child strong')?.textContent"), money(startingMonthDue + 175000), 'Committed adjustment must update total even when detail reload fails')
    assert.ok((await evaluate(`${card(names[0])}.textContent`)).includes('Đã lưu'))
    assert.equal(await evaluate(`${card(names[0])}.querySelectorAll('.attendance-student').length`), 0)
    await send('Fetch.disable')

    // Weekly rule writes must invalidate a calendar window that is already cached.
    await nav(1, 'Học sinh', "!document.body.textContent.includes('Đang tải học sinh')")
    const studentCard = `[...document.querySelectorAll('.student-card')].find(card => card.querySelector('h2').textContent === ${JSON.stringify(names[1])})`
    await evaluate(`[...${studentCard}.querySelectorAll('button')].find(button => button.textContent === 'Thêm lịch cố định').click()`)
    const weekday = new Date(`${today}T00:00:00Z`).getUTCDay()
    await evaluate(`(() => { const inputs = document.querySelectorAll('form.edit-card input[type=checkbox]'); if (${weekday} !== 1) { inputs[1].click(); inputs[${weekday}].click(); } })()`)
    await setInput("document.querySelector('form.edit-card input[type=time]')", '15:00')
    await evaluate("document.querySelector('form.edit-card').requestSubmit()")
    await waitFor(() => evaluate(`!document.querySelector('form.edit-card') && ${studentCard}.textContent.includes('15:00')`))
    await idle()
    await calendar()
    await waitFor(() => evaluate(`${card(names[1])} && [...document.querySelectorAll('.session-card')].some(card => card.querySelector('h3').textContent === ${JSON.stringify(names[1])} && card.textContent.includes('15:00'))`))
    await nav(1, 'Học sinh', "!document.body.textContent.includes('Đang tải học sinh')")
    // Auto-accept only the known stop-rule confirmation in this isolated QA flow.
    await evaluate('window.confirm = () => true')
    await evaluate(`[...${studentCard}.querySelectorAll('button')].find(button => button.textContent === 'Ngừng toàn bộ lịch').click()`)
    await waitFor(() => evaluate(`![...${studentCard}.querySelectorAll('button')].some(button => button.textContent === 'Ngừng toàn bộ lịch')`))
    await idle()
    await calendar()
    assert.equal(await evaluate(`[...document.querySelectorAll('.session-card')].some(card => card.querySelector('h3').textContent === ${JSON.stringify(names[1])} && card.textContent.includes('15:00'))`), false)

    // Returning from BFCache must replace the disposed gateway and revalidate identity.
    const studentsBeforeRestore = requests.filter(request => request.action === 'students.list').length
    await evaluate("window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })); window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));")
    await waitFor(async () => requests.filter(request => request.action === 'students.list').length > studentsBeforeRestore && await evaluate("document.querySelector('h1')?.textContent === 'Lịch học' && !!document.querySelector('.tuition-summary')"))
    await idle()
    await reports()
    assert.ok((await evaluate(`${reportCard(names[0])}.textContent`)).includes('45.000đ'))

    // Expire the actual local session and provoke a new period read: cached private UI disappears.
    await send('Network.deleteCookies', { name: '__sites_local_auth', url: base })
    const otherPeriod = period.endsWith('-01') ? `${Number(period.slice(0, 4)) - 1}-12` : `${period.slice(0, 4)}-${String(Number(period.slice(5)) - 1).padStart(2, '0')}`
    await setInput("document.querySelector('input[type=month]')", otherPeriod)
    await waitFor(() => evaluate("document.querySelector('h1')?.textContent === 'Vui lòng xác nhận lại tài khoản'"))
    assert.equal(await evaluate("!!document.querySelector('.app-shell')"), false)
    assert.equal(await evaluate(`document.body.textContent.includes(${JSON.stringify(names[0])})`), false)
    await send('Page.navigate', { url: `${base}/signin-with-chatgpt?return_to=%2F` })
    await waitFor(() => evaluate("document.querySelector('h1')?.textContent === 'Lịch học' && !!document.querySelector('.tuition-summary')"))
    await idle()
    const { targetId } = await send('Target.createTarget', { url: base })
    const otherPage = await waitFor(async () => (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(page => page.id === targetId))
    secondSocket = new WebSocket(otherPage.webSocketDebuggerUrl)
    await new Promise((done, fail) => { secondSocket.addEventListener('open', done, { once: true }); secondSocket.addEventListener('error', fail, { once: true }) })
    let otherId = 0
    const otherPending = new Map()
    secondSocket.addEventListener('message', event => {
      const message = JSON.parse(event.data)
      const task = otherPending.get(message.id)
      if (!task) return
      otherPending.delete(message.id)
      if (message.error || message.result.exceptionDetails) task.fail(new Error('Second tab evaluation failed'))
      else task.done(message.result.result.value)
    })
    const otherEvaluate = expression => new Promise((done, fail) => {
      const id = ++otherId
      otherPending.set(id, { done, fail })
      secondSocket.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, returnByValue: true } }))
    })
    await waitFor(() => otherEvaluate("!!document.querySelector('.tuition-summary')"))
    await evaluate("document.querySelector('.sign-out-button').click()")
    await waitFor(() => evaluate("document.querySelector('h1')?.textContent === 'Bông' && !document.querySelector('.app-shell')"))
    await waitFor(() => otherEvaluate("document.querySelector('h1')?.textContent === 'Vui lòng xác nhận lại tài khoản' && !document.querySelector('.app-shell')"))
    assert.equal(await otherEvaluate(`document.body.textContent.includes(${JSON.stringify(names[0])})`), false)
    assert.deepEqual(browserErrors, [])
    console.log('API cache browser checks passed: attendance/adjustment/payment totals; failed-detail refresh after commit; weekly add/stop; persisted-page handlers; 401; two-tab sign-out')
  }
} finally {
  socket?.close()
  secondSocket?.close()
  browser.kill()
  await new Promise(done => browser.exitCode !== null ? done() : browser.once('exit', done))
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
}
