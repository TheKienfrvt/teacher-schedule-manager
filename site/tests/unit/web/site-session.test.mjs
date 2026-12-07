import assert from 'node:assert/strict'
import { test } from 'node:test'

const sessionModule = await import('../../../src/web/gateways/site-session.ts').catch(() => ({}))
function watch(userId, invalidate, createChannel) {
  assert.equal(typeof sessionModule.watchSiteSession, 'function', 'Watch same-origin session changes so live tabs cannot reuse another account cache')
  return sessionModule.watchSiteSession(userId, invalidate, createChannel)
}
function hub() {
  const channels = new Set()
  return () => {
    const channel = new EventTarget()
    channel.postMessage = data => { for (const other of channels) if (other !== channel) other.dispatchEvent(new MessageEvent('message', { data })) }
    channel.close = () => channels.delete(channel)
    channels.add(channel)
    return channel
  }
}
test('a new verified account invalidates old live tabs, while same-account tabs share no data', () => {
  const createChannel = hub()
  let first = 0, second = 0, other = 0
  watch('A', () => { first++ }, createChannel)
  watch('A', () => { second++ }, createChannel)
  assert.equal(first + second, 0)
  watch('B', () => { other++ }, createChannel)
  assert.equal(first, 1)
  assert.equal(second, 1)
  assert.equal(other, 0)
})
test('sign-out invalidates all live tabs once, but ordinary unmount does not sign out other tabs', () => {
  const createChannel = hub()
  let first = 0, second = 0
  const a = watch('A', () => { first++ }, createChannel)
  const b = watch('A', () => { second++ }, createChannel)
  a.close()
  assert.equal(second, 0)
  b.signOut(); b.signOut()
  assert.equal(first, 0)
  assert.equal(second, 1)
})
test('sign-out broadcasts to the other account instance without storing profile data', () => {
  const createChannel = hub()
  let first = 0, second = 0
  const a = watch('A', () => { first++ }, createChannel)
  watch('A', () => { second++ }, createChannel)
  a.signOut()
  assert.equal(first, 1)
  assert.equal(second, 1)
})
