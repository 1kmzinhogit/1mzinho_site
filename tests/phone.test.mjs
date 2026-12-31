import test from 'node:test'
import assert from 'node:assert/strict'
import { nationalPhone, displayPhone } from '../lib/phone.ts'

test('remove o DDI brasileiro de celulares e fixos, inclusive colados com máscara', () => {
  for (const input of ['+55 (91) 91234-5678', '+5591912345678', '55 91 91234 5678', '5591912345678']) {
    assert.equal(nationalPhone(input), '91912345678')
    assert.equal(displayPhone(input), '(91) 91234-5678')
  }
  assert.equal(displayPhone('+55 (91) 3210-5678'), '(91) 3210-5678')
  assert.equal(nationalPhone('559132105678'), '9132105678')
})

test('preserva o DDD 55, inclusive após normalização repetida', () => {
  for (const input of ['(55) 91234-5678', '+55 55 91234-5678', '5555912345678']) {
    assert.equal(nationalPhone(nationalPhone(input)), '55912345678')
  }
  assert.equal(nationalPhone('5532105678'), '5532105678')
})

test('não trunca números inválidos nem aceita DDI estrangeiro ou número incompleto', () => {
  for (const input of ['', '+55 91234-5678', '912345678', '+1 212 555 1234', '919123456789', '+55 91 91234-56789']) {
    assert.equal(nationalPhone(input), '')
    assert.equal(displayPhone(input), input)
  }
})
