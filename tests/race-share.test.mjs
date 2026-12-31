import test from 'node:test'
import assert from 'node:assert/strict'
import { raceSharePath, catalogBannerPath } from '../lib/race-share.ts'

test('a imagem de compartilhamento tem prioridade sobre a capa', () => {
  const imagens = [{ arquivo: { id: 'capa' } }, { arquivo: { id: 'outra' } }]
  assert.equal(catalogBannerPath({ imagens, compartilhamento: { id: 'dedicada' } }), '/api/banner/dedicada.jpg')
  assert.equal(catalogBannerPath({ imagens, compartilhamento: null }), '/api/banner/capa.jpg')
  assert.equal(catalogBannerPath({ imagens: [], compartilhamento: null }), undefined)
})

test('o link muda a cada publicação e conserva o endereço da corrida', () => {
  const path = raceSharePath('corrida-teste', 1000)
  assert.match(path, /^\/corrida\/corrida-teste\?v=1000-/)
  assert.notEqual(path, raceSharePath('corrida-teste', 1001))
  assert.equal(raceSharePath('corrida-teste'), '/corrida/corrida-teste')
})
