// Só trate 55 sem o sinal de + como DDI quando sobra um número nacional completo.
export function nationalPhone(value: string): string {
  const input = value.trim()
  if (!/^\+?[\d\s().-]+$/.test(input)) return ''
  let digits = input.replace(/\D/g, '')
  if (input.startsWith('+') || digits.length > 11) {
    if (!digits.startsWith('55')) return ''
    digits = digits.slice(2)
  }
  return /^\d{10,11}$/.test(digits) ? digits : ''
}

export function displayPhone(value: string): string {
  const number = nationalPhone(value)
  return number ? number.replace(/^(\d{2})(\d{4,5})(\d{4})$/, '($1) $2-$3') : value
}
