export type Column =
  | 'pinky-l'
  | 'ring-l'
  | 'middle-l'
  | 'index-l'
  | 'thumb'
  | 'index-r'
  | 'middle-r'
  | 'ring-r'
  | 'pinky-r'

type Finger = {
  column: Column
  name: string
  hand: 'left' | 'right' | 'thumb'
}

const finger = (column: Column, name: string, hand: Finger['hand']): Finger => ({ column, name, hand })

const FINGER: Record<string, Finger> = {}

function assign(keys: string, value: Finger) {
  for (const key of keys) FINGER[key] = value
}

assign('1qaz', finger('pinky-l', 'linkerpink', 'left'))
assign('2wsx', finger('ring-l', 'linkerringvinger', 'left'))
assign('3edc', finger('middle-l', 'linkermiddelvinger', 'left'))
assign('45rtfgvb', finger('index-l', 'linkerwijsvinger', 'left'))
assign('67yuhjnm', finger('index-r', 'rechterwijsvinger', 'right'))
assign('8ik,', finger('middle-r', 'rechtermiddelvinger', 'right'))
assign('9ol.', finger('ring-r', 'rechterringvinger', 'right'))
assign('0p;/', finger('pinky-r', 'rechterpink', 'right'))
assign(' ', finger('thumb', 'duim', 'thumb'))

const SHIFTED: Record<string, string> = {
  '?': '/',
}

const NAMES: Record<string, string> = {
  ' ': 'de spatiebalk',
  ';': 'de puntkomma',
  ',': 'de komma',
  '.': 'de punt',
  '/': 'de schuine streep',
  '?': 'de schuine streep',
}

export type Target = {
  key: string
  shift: 'left' | 'right' | null
  column: Column
}

export function targetOf(char: string): Target | null {
  const key = SHIFTED[char] ?? char.toLowerCase()
  const found = FINGER[key]
  if (!found || key.length !== 1) return null
  const shifted = char in SHIFTED || char !== char.toLowerCase()
  return {
    key,
    shift: shifted ? (found.hand === 'left' ? 'right' : 'left') : null,
    column: found.column,
  }
}

export function knownChar(char: string) {
  return targetOf(char) !== null
}

export function columnOf(key: string): Column | null {
  return FINGER[key]?.column ?? null
}

export function cueFor(char: string) {
  const target = targetOf(char)
  if (!target) return `Typ ${char}.`
  const place = NAMES[char] ?? NAMES[target.key] ?? target.key
  if (char === ' ') return 'Duim op de spatiebalk.'
  if (target.shift === 'left') return `Linkerpink op Shift, ${FINGER[target.key].name} op ${place}.`
  if (target.shift === 'right') return `Rechterpink op Shift, ${FINGER[target.key].name} op ${place}.`
  const name = FINGER[target.key].name
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} op ${place}.`
}
