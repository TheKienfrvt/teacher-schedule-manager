type Channel = Pick<BroadcastChannel, 'addEventListener' | 'removeEventListener' | 'postMessage' | 'close'>

// Only session events cross tabs; profiles, fees and cached responses stay in memory
// inside their owning instance. Server-side identity checks remain authoritative.
export function watchSiteSession(
  userId: string,
  invalidate: () => void,
  createChannel: (name: string) => Channel | null = name => typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(name),
) {
  const channel = createChannel('bong-session')
  let active = true
  function close() {
    if (!active) return
    active = false
    channel?.removeEventListener('message', changed)
    channel?.close()
  }
  function changed(event: MessageEvent) {
    const message = event.data
    if (message?.type === 'signed-out' || message?.type === 'account' && typeof message.userId === 'string' && message.userId !== userId) {
      close()
      invalidate()
    }
  }
  channel?.addEventListener('message', changed)
  channel?.postMessage({ type: 'account', userId })
  function signOut() {
    if (!active) return
    channel?.postMessage({ type: 'signed-out' })
    close()
    invalidate()
  }
  return { signOut, close }
}
