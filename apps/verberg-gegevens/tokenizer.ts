import tokenizerFile from './tokenizer.json'

const vocab = tokenizerFile.model.vocab as Record<string, number>
const unknown = vocab['[UNK]'] ?? 1
const maxWord = tokenizerFile.model.max_input_chars_per_word

export function contentTokens(text: string): string[] {
  const tokens: string[] = []
  for (const word of splitWords(normalize(text))) {
    tokens.push(...wordPiece(word))
  }
  return tokens
}

export function encode(text: string) {
  const tokens = contentTokens(text).slice(0, 510)
  const ids = [vocab['[CLS]'], ...tokens.map((token) => vocab[token] ?? unknown), vocab['[SEP]']]
  return { ids, tokens }
}

function normalize(text: string) {
  let cleaned = ''
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0
    if (code === 0 || code === 0xfffd || isControl(char)) continue
    if (isWhitespace(char)) {
      cleaned += ' '
      continue
    }
    if (isChinese(code)) {
      cleaned += ` ${char} `
      continue
    }
    cleaned += char
  }
  return stripAccents(cleaned.toLowerCase())
}

function splitWords(text: string) {
  const words: string[] = []
  let word = ''
  const push = () => {
    if (word === '') return
    words.push(word)
    word = ''
  }
  for (const char of text) {
    if (isWhitespace(char)) {
      push()
      continue
    }
    if (isPunctuation(char)) {
      push()
      words.push(char)
      continue
    }
    word += char
  }
  push()
  return words
}

function wordPiece(word: string) {
  if (word.length > maxWord) return ['[UNK]']
  const pieces: string[] = []
  let start = 0
  while (start < word.length) {
    let end = word.length
    let found = ''
    while (start < end) {
      const piece = (start > 0 ? '##' : '') + word.slice(start, end)
      if (vocab[piece] !== undefined) {
        found = piece
        break
      }
      end -= 1
    }
    if (found === '') return ['[UNK]']
    pieces.push(found)
    start = end
  }
  return pieces
}

function stripAccents(text: string) {
  return text.normalize('NFKD').replace(/\p{M}/gu, '')
}

function isWhitespace(char: string) {
  return char === ' ' || char === '\t' || char === '\n' || char === '\r' || /\p{Zs}/u.test(char)
}

function isControl(char: string) {
  if (char === '\t' || char === '\n' || char === '\r') return false
  return /\p{C}/u.test(char)
}

function isPunctuation(char: string) {
  const code = char.codePointAt(0) ?? 0
  if ((code >= 33 && code <= 47) || (code >= 58 && code <= 64) || (code >= 91 && code <= 96) || (code >= 123 && code <= 126)) {
    return true
  }
  return /\p{P}/u.test(char)
}

function isChinese(code: number) {
  return (
    (code >= 0x4e00 && code <= 0x9fff) ||
    (code >= 0x3400 && code <= 0x4dbf) ||
    (code >= 0x20000 && code <= 0x2a6df) ||
    (code >= 0xf900 && code <= 0xfaff)
  )
}
