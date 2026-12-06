const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { test } = require('node:test')
const vm = require('node:vm')
const ts = require('typescript')

function load(file, globals) {
  const exports = {}
  const code = ts.transpileModule(readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  vm.runInNewContext(code, { exports, AbortController, AbortSignal, URL, URLSearchParams, ...globals })
  return exports
}

function polling() {
  let now = 0
  let nextId = 0
  const timers = new Map()
  const listeners = new Set()
  const document = {
    hidden: false,
    addEventListener: (_, listener) => listeners.add(listener),
    removeEventListener: (_, listener) => listeners.delete(listener),
  }
  const api = load('lib/payment-polling.ts', {
    document,
    Date: { now: () => now },
    setTimeout(fn, delay) {
      const id = ++nextId
      timers.set(id, { fn, at: now + delay })
      return id
    },
    clearTimeout: id => timers.delete(id),
  })
  const flush = async () => { for (let i = 0; i < 10; i++) await Promise.resolve() }
  return {
    start: api.startPaymentPolling,
    listeners,
    flush,
    async advance(ms) {
      const end = now + ms
      await flush()
      while (true) {
        const entry = [...timers].filter(([, timer]) => timer.at <= end)
          .sort((a, b) => a[1].at - b[1].at)[0]
        if (!entry) break
        now = entry[1].at
        timers.delete(entry[0])
        entry[1].fn()
        await flush()
      }
      now = end
      await flush()
    },
    async hide(hidden) {
      document.hidden = hidden
      for (const listener of listeners) listener()
      await flush()
    },
  }
}

test('consulta imediatamente, repete em quatro segundos e encerra ao confirmar', async () => {
  const p = polling()
  let calls = 0
  p.start({ refresh: async () => ++calls < 3 })
  assert.equal(calls, 1)
  await p.advance(3999)
  assert.equal(calls, 1)
  await p.advance(1)
  assert.equal(calls, 2)
  await p.advance(4000)
  assert.equal(calls, 3)
  await p.advance(300_000)
  assert.equal(calls, 3)
  assert.equal(p.listeners.size, 0)
})

test('busca concluída espera quatro segundos antes de atualizar', async () => {
  const p = polling()
  let calls = 0
  const stop = p.start({ initialDelay: 4000, refresh: async () => { calls++; return true } })
  await p.advance(3999)
  assert.equal(calls, 0)
  await p.advance(1)
  assert.equal(calls, 1)
  stop()
})

test('falha transitória tenta novamente sem encerrar polling', async () => {
  const p = polling()
  let calls = 0
  let errors = 0
  p.start({
    refresh: async () => { if (++calls === 1) throw new Error('offline'); return false },
    onError: () => errors++,
  })
  await p.advance(4000)
  assert.equal(errors, 1)
  assert.equal(calls, 2)
})

test('aba oculta cancela requisição; retoma sem requisições simultâneas', async () => {
  const p = polling()
  const signals = []
  let resolve
  const stop = p.start({ refresh: signal => {
    signals.push(signal)
    return new Promise(done => { resolve = done })
  } })
  await p.hide(true)
  assert.equal(signals[0].aborted, true)
  await p.hide(false)
  assert.equal(signals.length, 1)
  resolve(true)
  await p.advance(0)
  assert.equal(signals.length, 2)
  stop()
  assert.equal(signals[1].aborted, true)
  resolve(true)
  await p.advance(10_000)
  assert.equal(signals.length, 2)
  assert.equal(p.listeners.size, 0)
})

test('prazo absoluto de cinco minutos cancela requisição em andamento', async () => {
  const p = polling()
  let signal
  let expired = 0
  p.start({
    refresh: value => { signal = value; return new Promise(() => {}) },
    onTimeout: () => expired++,
  })
  await p.advance(299_999)
  assert.equal(expired, 0)
  await p.advance(1)
  assert.equal(expired, 1)
  assert.equal(signal.aborted, true)
  assert.equal(p.listeners.size, 0)
})

test('prazo também encerra polling com aba oculta', async () => {
  const p = polling()
  let calls = 0
  let expired = 0
  const stop = p.start({ refresh: async () => { calls++; return true }, onTimeout: () => expired++ })
  await p.hide(true)
  await p.advance(300_000)
  await p.hide(false)
  assert.equal(calls, 1)
  assert.equal(expired, 1)
  stop()
})

const reference = '8d152ffa-e54b-4bad-9310-90a9f6612d41'
function route(fetch) {
  return load('app/api/pagamento/status/route.ts', {
    process: { env: { API_URL: 'https://example.test/' } },
    require: name => { assert.equal(name, 'next/server'); return { NextResponse: Response } },
    fetch,
  }).GET
}
const request = (value = reference) => new Request(`https://frontend.test/api/pagamento/status?referencia=${value}`)

test('proxy rejeita referência inválida sem consultar API e impede cache', async () => {
  const get = route(() => assert.fail('API não deve ser chamada'))
  for (const value of ['', 'invalid', reference + '/extra']) {
    const response = await get(request(value))
    assert.equal(response.status, 400)
    assert.equal(response.headers.get('Cache-Control'), 'no-store')
    assert.deepEqual(Object.keys(await response.json()), ['erro'])
  }
})

test('proxy encaminha referência e retorna somente status permitido', async () => {
  for (const status of ['APROVADO', 'PENDENTE', 'REJEITADO', 'CANCELADO']) {
    const get = route(async (url, options) => {
      assert.equal(url, `https://example.test/pagamentos/status?referencia=${reference}`)
      assert.equal(options.cache, 'no-store')
      assert.ok(options.signal instanceof AbortSignal)
      return Response.json({ status, cpf: 'privado', token: 'segredo' })
    })
    const response = await get(request())
    assert.equal(response.headers.get('Cache-Control'), 'no-store')
    assert.deepEqual(await response.json(), { status })
  }
})

test('proxy filtra erros, status desconhecido, JSON inválido e falha de conexão', async () => {
  for (const fetch of [
    async () => Response.json({ erro: 'cpf privado e credenciais' }, { status: 500 }),
    async () => Response.json({ status: 'success' }),
    async () => new Response('<html>erro</html>'),
    async () => { throw new Error('segredo') },
  ]) {
    const response = await route(fetch)(request())
    assert.ok(response.status >= 500)
    assert.equal(response.headers.get('Cache-Control'), 'no-store')
    const data = await response.json()
    assert.deepEqual(Object.keys(data), ['erro'])
    assert.doesNotMatch(data.erro, /privado|credenciais|segredo/)
  }
})
