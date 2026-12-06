const INTERVAL_MS = 4_000
export const PAYMENT_POLLING_LIMIT_MS = 5 * 60_000

type PollingOptions = {
  // Retorne true somente enquanto ainda houver pagamentos pendentes.
  refresh: (signal: AbortSignal) => Promise<boolean>
  onError?: () => void
  onTimeout?: () => void
  initialDelay?: number
  expiresAt?: number
}

export function startPaymentPolling({
  refresh,
  onError,
  onTimeout,
  initialDelay = 0,
  expiresAt = Date.now() + PAYMENT_POLLING_LIMIT_MS,
}: PollingOptions) {
  let stopped = false
  let running = false
  let request: AbortController | null = null
  let timer: ReturnType<typeof setTimeout> | undefined
  let deadline: ReturnType<typeof setTimeout> | undefined

  function stop() {
    stopped = true
    clearTimeout(timer)
    clearTimeout(deadline)
    request?.abort()
    document.removeEventListener('visibilitychange', onVisibilityChange)
  }

  function expire() {
    if (stopped) return
    stop()
    onTimeout?.()
  }

  async function poll() {
    if (stopped || running || document.hidden) return
    if (Date.now() >= expiresAt) return expire()
    clearTimeout(timer)
    running = true
    const controller = new AbortController()
    request = controller
    try {
      const pending = await refresh(AbortSignal.any([controller.signal, AbortSignal.timeout(15_000)]))
      if (!stopped && !controller.signal.aborted && !pending) stop()
    } catch {
      if (!stopped && !controller.signal.aborted) onError?.()
    } finally {
      running = false
      request = null
      if (!stopped && !document.hidden) {
        timer = setTimeout(() => void poll(), controller.signal.aborted ? 0 : INTERVAL_MS)
      }
    }
  }

  function onVisibilityChange() {
    clearTimeout(timer)
    if (document.hidden) request?.abort()
    else void poll()
  }

  document.addEventListener('visibilitychange', onVisibilityChange)
  deadline = setTimeout(expire, Math.max(0, expiresAt - Date.now()))
  if (initialDelay) timer = setTimeout(() => void poll(), initialDelay)
  else void poll()
  return stop
}
