export type Verdict = {
  input: string
  label: string
  kind: 'success' | 'error' | 'info'
  detail: string
}

const ibanLength: Record<string, number> = {
  AT: 20,
  BE: 16,
  CH: 21,
  DE: 22,
  ES: 24,
  FR: 27,
  GB: 22,
  IT: 27,
  LU: 20,
  NL: 18,
  PL: 28,
}

export function checkLines(text: string) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map(checkLine)
}

function checkLine(input: string): Verdict {
  const compact = input.replace(/\s+/g, '').toUpperCase()
  const btw = compact.match(/^NL(\d{9})B(\d{2})$/)
  if (btw) return checkBtw(input, btw[1], btw[2])
  if (/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(compact)) return checkIban(input, compact)
  if (isDigits(input)) {
    const digits = input.replace(/\D/g, '')
    if (digits.length === 9) return checkBsn(input, digits)
    if (digits.length === 8) return checkKvk(input, digits)
  }
  return {
    input,
    label: 'Onbekend',
    kind: 'error',
    detail: 'Dit herken ik niet als BSN, IBAN, KvK- of btw-nummer.',
  }
}

function checkBsn(input: string, digits: string): Verdict {
  if (digits === '000000000') {
    return { input, label: 'BSN', kind: 'error', detail: 'Een BSN van alleen nullen telt niet.' }
  }
  if (!elfproef(digits)) {
    return { input, label: 'BSN', kind: 'error', detail: 'De elfproef klopt niet.' }
  }
  return { input, label: 'BSN', kind: 'success', detail: 'De elfproef klopt. Of het nummer bij iemand hoort, kun je hier niet nagaan.' }
}

function checkKvk(input: string, digits: string): Verdict {
  const padded = `0${digits}`
  const alsoBsn = padded !== '000000000' && elfproef(padded)
  return {
    input,
    label: 'KvK-nummer',
    kind: 'info',
    detail: alsoBsn
      ? '8 cijfers, de vorm van een KvK-nummer. Er is geen controlesom. Met een 0 ervoor klopt het ook als BSN.'
      : '8 cijfers, de vorm van een KvK-nummer. Er is geen controlesom. Of het nummer bestaat, kun je hier niet nagaan.',
  }
}

function checkBtw(input: string, digits: string, serial: string): Verdict {
  if (Number(serial) < 1) {
    return { input, label: 'Btw-nummer', kind: 'error', detail: 'Het volgnummer na de B loopt van 01 tot en met 99.' }
  }
  if (!elfproef(digits)) {
    return { input, label: 'Btw-nummer', kind: 'error', detail: 'De elfproef van de negen cijfers klopt niet.' }
  }
  return {
    input,
    label: 'Btw-nummer',
    kind: 'success',
    detail: 'De vorm en de elfproef kloppen. Of het nummer in gebruik is, kun je hier niet nagaan.',
  }
}

function checkIban(input: string, compact: string): Verdict {
  const country = compact.slice(0, 2)
  const expected = ibanLength[country]
  if (compact.length < 15 || compact.length > 34) {
    return { input, label: 'IBAN', kind: 'error', detail: 'Een IBAN heeft 15 tot 34 tekens.' }
  }
  if (expected && compact.length !== expected) {
    return { input, label: 'IBAN', kind: 'error', detail: `Een ${country}-IBAN heeft ${expected} tekens.` }
  }
  const moved = `${compact.slice(4)}${compact.slice(0, 4)}`
  const numeric = moved.replace(/[A-Z]/g, (letter) => String(letter.charCodeAt(0) - 55))
  let rest = 0
  for (const char of numeric) rest = (rest * 10 + Number(char)) % 97
  if (rest !== 1) return { input, label: 'IBAN', kind: 'error', detail: 'De controlesom klopt niet.' }
  return { input, label: 'IBAN', kind: 'success', detail: 'De controlesom klopt. Of de rekening bestaat, kun je hier niet nagaan.' }
}

function isDigits(input: string) {
  return /^[\d\s.-]+$/.test(input)
}

function elfproef(digits: string) {
  const weights = [9, 8, 7, 6, 5, 4, 3, 2, -1]
  const sum = [...digits].reduce((total, char, index) => total + Number(char) * weights[index], 0)
  return sum % 11 === 0
}
