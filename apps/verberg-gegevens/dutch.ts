import type { Span } from './rampart/types'

const digitRun = /\d(?:[ .-]?\d)*/g
const ibanPattern = /\b([A-Za-z]{2}\d{2}(?:[ ]?[A-Za-z0-9]{4})+(?:[ ]?[A-Za-z0-9]{1,3})?)\b/g
const phonePattern = /(?:\+31|0031|0)(?:[\s./-]?\d){9}\b/g
const particle = String.raw`van(?:\s+(?:de|den|der))?|de|den|der|von|ten|ter`
const dutchName = new RegExp(
  String.raw`\p{Lu}\p{Ll}+(?:\s+(?:${particle}))+\s+\p{Lu}\p{Ll}{2,}`,
  'gu',
)

export function detectDutch(raw: string): Span[] {
  return [...detectBsn(raw), ...detectIbans(raw), ...detectPhones(raw), ...detectNames(raw)]
}

function detectBsn(raw: string): Span[] {
  const spans: Span[] = []
  digitRun.lastIndex = 0
  for (let match = digitRun.exec(raw); match; match = digitRun.exec(raw)) {
    const digits = match[0].replace(/\D/g, '')
    if ((digits.length !== 8 && digits.length !== 9) || !isBsn(digits)) continue
    spans.push(span(raw, match.index, match.index + match[0].length, 'GOVERNMENT_ID'))
  }
  return spans
}

function detectIbans(raw: string): Span[] {
  const spans: Span[] = []
  ibanPattern.lastIndex = 0
  for (let match = ibanPattern.exec(raw); match; match = ibanPattern.exec(raw)) {
    if (!isIban(match[0])) continue
    spans.push(span(raw, match.index, match.index + match[0].length, 'BANK_ACCOUNT'))
  }
  return spans
}

function detectNames(raw: string): Span[] {
  const spans: Span[] = []
  dutchName.lastIndex = 0
  for (let match = dutchName.exec(raw); match; match = dutchName.exec(raw)) {
    spans.push(span(raw, match.index, match.index + match[0].length, 'GIVEN_NAME'))
  }
  return spans
}

function detectPhones(raw: string): Span[] {
  const spans: Span[] = []
  phonePattern.lastIndex = 0
  for (let match = phonePattern.exec(raw); match; match = phonePattern.exec(raw)) {
    const digits = match[0].replace(/\D/g, '')
    const national = digits.startsWith('0031') ? `0${digits.slice(4)}` : digits.startsWith('31') ? `0${digits.slice(2)}` : digits
    if (national.length !== 10 || !national.startsWith('0')) continue
    spans.push(span(raw, match.index, match.index + match[0].length, 'PHONE'))
  }
  return spans
}

function span(raw: string, start: number, end: number, label: Span['label']): Span {
  return { start, end, label, score: 1, source: 'heuristic', text: raw.slice(start, end) }
}

function isBsn(digits: string) {
  const value = digits.length === 8 ? `0${digits}` : digits
  if (value === '000000000') return false
  let sum = 0
  for (let index = 0; index < 8; index += 1) sum += (9 - index) * Number(value[index])
  sum -= Number(value[8])
  return sum % 11 === 0
}

function isIban(value: string) {
  const compact = value.replace(/ /g, '').toUpperCase()
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(compact)) return false
  const moved = compact.slice(4) + compact.slice(0, 4)
  let remainder = 0
  for (const char of moved) {
    const digits = char >= 'A' && char <= 'Z' ? String(char.charCodeAt(0) - 55) : char
    for (const digit of digits) remainder = (remainder * 10 + Number(digit)) % 97
  }
  return remainder === 1
}
