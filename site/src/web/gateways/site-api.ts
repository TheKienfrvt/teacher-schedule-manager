type Group = 'students' | 'sessions' | 'attendance' | 'summary' | 'reports' | 'settings'

const readGroups: Record<string, Group> = {
  'settings.get': 'settings',
  'students.list': 'students',
  'sessions.list': 'sessions',
  'attendance.listForSession': 'attendance',
  'attendance.listMissed': 'attendance',
  'attendance.summary': 'summary',
  'reports.monthly': 'reports',
}
const allGroups: Group[] = ['students', 'sessions', 'attendance', 'summary', 'reports', 'settings']
const writeGroups: Record<string, Group[]> = {
  'settings.update': ['settings'],
  'students.create': ['students', 'reports'],
  'students.update': ['students', 'reports'],
  'students.addRate': ['students'],
  'students.addWeeklyRule': ['students', 'sessions', 'attendance'],
  'students.addWeeklyRules': ['students', 'sessions', 'attendance'],
  'students.stopWeeklyRule': ['students', 'sessions', 'attendance'],
  'students.stopWeeklyRules': ['students', 'sessions', 'attendance'],
  'sessions.create': ['sessions', 'attendance'],
  'sessions.update': ['sessions', 'attendance'],
  'sessions.softDelete': ['sessions', 'attendance'],
  'attendance.finalize': ['sessions', 'attendance', 'summary', 'reports'],
  'attendance.revise': ['sessions', 'attendance', 'summary', 'reports'],
  'attendance.clear': ['sessions', 'attendance', 'summary', 'reports'],
  'attendance.addAdjustment': ['attendance', 'summary', 'reports'],
  'payments.create': ['reports'],
}

export type SiteApiOptions = {
  fetcher?: typeof fetch
  now?: () => number
  onUnauthorized?: () => void
}

type Cached = { group: Group, expiresAt: number, value: unknown }
type Pending = { group: Group, version: number, promise: Promise<unknown> }
type Write = { groups: Group[], done: Promise<void> }

// One instance belongs to one server-verified user and one mounted application.
// Identity is never sent as authority: /api/bong still authenticates every request.
export function createSiteApi(userId: string, { fetcher = fetch, now = Date.now, onUnauthorized }: SiteApiOptions = {}) {
  if (!userId.trim()) throw new Error('Cần tài khoản để tạo phiên làm việc')
  const cache = new Map<string, Cached>()
  const pending = new Map<string, Pending>()
  const versions = new Map<Group, number>(allGroups.map(group => [group, 0]))
  const writes = new Set<Write>()
  const controllers = new Set<AbortController>()
  let disposed = false

  function assertActive() {
    if (disposed) throw new Error('Phiên làm việc đã kết thúc. Vui lòng tải lại trang.')
  }
  function invalidate(groups: Group[]) {
    for (const group of groups) versions.set(group, versions.get(group)! + 1)
    for (const [key, entry] of cache) if (groups.includes(entry.group)) cache.delete(key)
    for (const [key, entry] of pending) if (groups.includes(entry.group)) pending.delete(key)
  }
  function clear() { invalidate(allGroups) }
  function dispose() {
    if (disposed) return
    disposed = true
    clear()
    for (const controller of controllers) controller.abort()
    controllers.clear()
  }
  async function transport<T>(action: string, data: unknown): Promise<T> {
    assertActive()
    const controller = new AbortController()
    controllers.add(controller)
    try {
      const response = await fetcher('/api/bong', {
        method: 'POST', headers: { 'content-type': 'application/json', 'x-bong-expected-user-id': userId },
        body: JSON.stringify({ action, data }), cache: 'no-store', signal: controller.signal,
      })
      if (response.status === 401) {
        dispose()
        onUnauthorized?.()
        throw new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
      }
      const verifiedUser = response.headers.get('x-bong-user-id')
      if (verifiedUser !== userId && (response.ok || verifiedUser !== null)) {
        dispose()
        onUnauthorized?.()
        throw new Error('Tài khoản đã thay đổi hoặc chưa được xác minh. Vui lòng tải lại trang.')
      }
      assertActive()
      const result = await response.json() as { data?: T, error?: string }
      assertActive()
      if (!response.ok) throw new Error(result.error ?? 'Không thể tải dữ liệu. Vui lòng thử lại.')
      return result.data as T
    } finally { controllers.delete(controller) }
  }
  function read<T>(action: string, data: unknown, group: Group): Promise<T> {
    assertActive()
    const key = JSON.stringify([userId, action, data])
    const version = versions.get(group)!
    const cached = cache.get(key)
    if (cached && cached.expiresAt > now()) {
      cache.delete(key); cache.set(key, cached)
      return Promise.resolve().then(() => {
        assertActive()
        return versions.get(group) === version && cached.expiresAt > now() ? cached.value as T : read<T>(action, data, group)
      })
    }
    cache.delete(key)
    const existing = pending.get(key)
    if (existing) return existing.promise as Promise<T>
    const entry: Pending = { group, version, promise: Promise.resolve() }
    entry.promise = (async () => {
      // Reads started during writes must not refill the cache with pre-commit data.
      const blockers = [...writes].filter(write => write.groups.includes(group))
      if (blockers.length) await Promise.all(blockers.map(write => write.done))
      assertActive()
      if (versions.get(group) !== version) return read<T>(action, data, group)
      let value: T
      try { value = await transport<T>(action, data) }
      catch (error) {
        assertActive()
        if (versions.get(group) !== version) return read<T>(action, data, group)
        throw error
      }
      assertActive()
      if (versions.get(group) !== version) return read<T>(action, data, group)
      const timestamp = now()
      for (const [oldKey, old] of cache) if (old.expiresAt <= timestamp) cache.delete(oldKey)
      cache.set(key, { group, expiresAt: timestamp + 60_000, value })
      while (cache.size > 100) cache.delete(cache.keys().next().value!)
      return value
    })().finally(() => { if (pending.get(key) === entry) pending.delete(key) })
    pending.set(key, entry)
    return entry.promise as Promise<T>
  }
  async function write<T>(action: string, data: unknown): Promise<T> {
    assertActive()
    const groups = writeGroups[action] ?? allGroups
    let release!: () => void
    const entry: Write = { groups, done: new Promise<void>(resolve => { release = resolve }) }
    writes.add(entry)
    invalidate(groups)
    try { return await transport<T>(action, data) }
    finally {
      // A lost response does not tell us whether the server committed the write.
      invalidate(groups)
      writes.delete(entry)
      release()
    }
  }
  async function call<T>(action: string, data: unknown = {}): Promise<T> {
    const group = readGroups[action]
    return group ? read<T>(action, data, group) : write<T>(action, data)
  }
  return { call, clear, dispose }
}
