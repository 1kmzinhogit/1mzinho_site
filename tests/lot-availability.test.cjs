const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const vm = require('node:vm')
const ts = require('typescript')
const exportsObject = {}
const code = ts.transpileModule(readFileSync('lib/lot-availability.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText
vm.runInNewContext(code, { exports: exportsObject })
const { getLotUnavailableLabel } = exportsObject
const now = Date.parse('2026-12-09T15:00:00Z')
const available = { disponivel: true, vagasRestantes: 10, viradaPorData: true }

test('prazo encerra exatamente na data final, mesmo com vagas e API desatualizada', () => {
  const lot = { ...available, dataFim: '2026-12-09T12:00:00-03:00' }
  assert.equal(getLotUnavailableLabel(lot, 10, now - 1), null)
  assert.equal(getLotUnavailableLabel(lot, 10, now), 'Finalizado')
  assert.equal(getLotUnavailableLabel(lot, 10, now + 1), 'Finalizado')
})

test('controle por data desligado ignora o prazo vencido', () => {
  assert.equal(getLotUnavailableLabel({ ...available, viradaPorData: false, dataFim: '2020-01-01T00:00:00Z' }, 10, now), null)
})

test('vagas esgotadas no lote ou na capacidade compartilhada bloqueiam compra', () => {
  assert.equal(getLotUnavailableLabel({ ...available, vagasRestantes: 0 }, 10, now), 'Esgotado')
  assert.equal(getLotUnavailableLabel(available, 0, now), 'Esgotado')
})

test('prazo encerrado tem prioridade sobre vagas esgotadas', () => {
  assert.equal(getLotUnavailableLabel({ ...available, vagasRestantes: 0, dataFim: '2020-01-01T00:00:00Z' }, 0, now), 'Finalizado')
})

test('outros bloqueios da API permanecem indisponíveis mesmo com vagas', () => {
  assert.equal(getLotUnavailableLabel({ ...available, disponivel: false }, 10, now), 'Indisponível')
})

test('lote disponível sem prazo ou com data inválida permite compra', () => {
  assert.equal(getLotUnavailableLabel(available, 10, now), null)
  assert.equal(getLotUnavailableLabel({ ...available, dataFim: 'invalida' }, 10, now), null)
})
