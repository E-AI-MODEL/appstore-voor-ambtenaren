export type RenameOptions = {
  lower: boolean
  dashes: boolean
  accents: boolean
  dateFirst: boolean
  find: string
  replace: string
  prefix: string
  suffix: string
  number: boolean
  start: number
  regex: boolean
  ignoreCase: boolean
  withExtension: boolean
}

export type NamedFile = {
  path: string
}

export type RenamedFile = {
  path: string
  nextPath: string
}

const months: Record<string, number> = {
  januari: 1,
  jan: 1,
  februari: 2,
  feb: 2,
  maart: 3,
  mrt: 3,
  april: 4,
  apr: 4,
  mei: 5,
  juni: 6,
  jun: 6,
  juli: 7,
  jul: 7,
  augustus: 8,
  aug: 8,
  september: 9,
  sep: 9,
  sept: 9,
  oktober: 10,
  okt: 10,
  november: 11,
  nov: 11,
  december: 12,
  dec: 12,
}

export function findPattern(find: string, regex: boolean, ignoreCase: boolean) {
  if (!regex || find === '') return { pattern: null, problem: null }
  if (find.length > 300) return { pattern: null, problem: 'Dit patroon is te lang. Zoeken wordt overgeslagen.' }
  try {
    return { pattern: new RegExp(find, ignoreCase ? 'giu' : 'gu'), problem: null }
  } catch (error) {
    return { pattern: null, problem: patternProblem(error) }
  }
}

export function renameAll(files: NamedFile[], options: RenameOptions): RenamedFile[] {
  const { pattern } = findPattern(options.find, options.regex, options.ignoreCase)
  const width = Math.max(2, String(options.start + Math.max(files.length - 1, 0)).length)
  const used = new Set<string>()
  return files.map((file, index) => {
    const slash = file.path.lastIndexOf('/')
    const dir = slash >= 0 ? file.path.slice(0, slash + 1) : ''
    const name = slash >= 0 ? file.path.slice(slash + 1) : file.path
    const parts = splitName(name)
    const found = applyFind(parts.stem, parts.ext, options, pattern)
    let body = cleanStem(found.stem, options)
    if (options.number) body = `${body}-${String(options.start + index).padStart(width, '0')}`
    if (body.length > 100) body = body.slice(0, 100).replace(/-+$/g, '')
    const nextName = uniqueName(dir, body, cleanExt(found.ext, options.lower), used)
    return { path: file.path, nextPath: `${dir}${nextName}` }
  })
}

function applyFind(stem: string, ext: string, options: RenameOptions, pattern: RegExp | null) {
  if (options.find === '') return { stem, ext }
  if (!options.regex) return { stem: stem.split(options.find).join(options.replace), ext }
  if (pattern === null) return { stem, ext }
  if (!options.withExtension) return { stem: stem.replace(pattern, options.replace), ext }
  return splitName(`${stem}${ext}`.replace(pattern, options.replace))
}

function patternProblem(error: unknown) {
  const message = error instanceof Error ? error.message : ''
  const reasons: Array<[RegExp, string]> = [
    [/Unterminated group/i, 'Een haakje is niet gesloten.'],
    [/Unmatched '\)'|Unmatched \)/i, 'Er staat een haakje te veel.'],
    [/Unterminated character class/i, 'Een blokhaak is niet gesloten.'],
    [/Range out of order/i, 'Een reeks in blokhaken loopt verkeerd om.'],
    [/Nothing to repeat/i, 'Een herhaling staat verkeerd.'],
    [/Invalid escape|Invalid unicode escape|Invalid Unicode escape|\\ at end of pattern/i, 'Een backslash in het patroon klopt niet.'],
    [/quantifier|Invalid group|capture group/i, 'Een herhaling of groep klopt niet.'],
  ]
  const reason = reasons.find(([pattern]) => pattern.test(message))
  return `${reason ? reason[1] : 'Dit patroon klopt niet.'} Zoeken wordt overgeslagen.`
}

function cleanStem(stem: string, options: RenameOptions) {
  const taken = options.dateFirst ? takeDate(stem) : { date: null, rest: stem }
  const body = joinParts(tidy(options.prefix, options), tidy(taken.rest, options), tidy(options.suffix, options), options.dashes)
  if (!body) return taken.date ?? 'bestand'
  return taken.date ? `${taken.date}-${body}` : body
}

function tidy(value: string, options: Pick<RenameOptions, 'accents' | 'lower' | 'dashes'>) {
  let next = options.accents ? value.normalize('NFD').replace(/\p{M}/gu, '') : value
  if (options.lower) next = next.toLocaleLowerCase('nl')
  next = next.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '')
  if (options.dashes) {
    next = next.replace(/[\s_]+/g, '-').replace(/[^0-9a-z.\-]/gi, '')
    return next.replace(/-+/g, '-').replace(/^[-.]+|[-.]+$/g, '')
  }
  return next.replace(/\s+/g, ' ').trim().replace(/^\.+|\.+$/g, '')
}

function joinParts(prefix: string, stem: string, suffix: string, dashes: boolean) {
  if (!dashes) return `${prefix}${stem}${suffix}`.trim()
  return [prefix, stem, suffix].filter(Boolean).join('-').replace(/-+/g, '-').replace(/^[-.]+|[-.]+$/g, '')
}

function takeDate(stem: string) {
  const names = Object.keys(months).sort((a, b) => b.length - a.length).join('|')
  const patterns: Array<{ re: RegExp; read: (match: RegExpMatchArray) => { year: number; month: number; day: number } }> = [
    {
      re: /\b((?:19|20)\d{2})-(0?[1-9]|1[0-2])-(0?[1-9]|[12]\d|3[01])\b/,
      read: (match) => ({ year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) }),
    },
    {
      re: /\b((?:19|20)\d{2})(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\b/,
      read: (match) => ({ year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) }),
    },
    {
      re: /\b(0?[1-9]|[12]\d|3[01])[-./](0?[1-9]|1[0-2])[-./]((?:19|20)\d{2})\b/,
      read: (match) => ({ year: Number(match[3]), month: Number(match[2]), day: Number(match[1]) }),
    },
    {
      re: new RegExp(`\\b(0?[1-9]|[12]\\d|3[01])\\s+(${names})\\s+((?:19|20)\\d{2})\\b`, 'i'),
      read: (match) => ({ year: Number(match[3]), month: months[match[2].toLowerCase()], day: Number(match[1]) }),
    },
  ]
  for (const pattern of patterns) {
    const match = stem.match(pattern.re)
    if (!match || match.index === undefined) continue
    const parts = pattern.read(match)
    if (!validDate(parts.year, parts.month, parts.day)) continue
    const rest = `${stem.slice(0, match.index)} ${stem.slice(match.index + match[0].length)}`
    return { date: iso(parts.year, parts.month, parts.day), rest }
  }
  return { date: null, rest: stem }
}

function validDate(year: number, month: number, day: number) {
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

function iso(year: number, month: number, day: number) {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function splitName(name: string) {
  const dot = name.lastIndexOf('.')
  if (dot <= 0) return { stem: name, ext: '' }
  return { stem: name.slice(0, dot), ext: name.slice(dot) }
}

function cleanExt(ext: string, lower: boolean) {
  let next = ext.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '')
  if (lower) next = next.toLocaleLowerCase('nl')
  if (next === '.') return ''
  return next
}

function uniqueName(dir: string, stem: string, ext: string, used: Set<string>) {
  let name = `${stem}${ext}`
  let count = 2
  while (used.has(`${dir}${name}`)) {
    name = `${stem}-${count}${ext}`
    count += 1
  }
  used.add(`${dir}${name}`)
  return name
}
