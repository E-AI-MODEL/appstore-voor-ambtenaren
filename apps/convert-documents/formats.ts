export type InputKind = 'docx' | 'pdf' | 'pptx'
export type OutputId = 'html' | 'txt' | 'pdf' | 'docx' | 'md'

export const inputLabels: Record<InputKind, string> = {
  docx: 'DOCX',
  pdf: 'PDF',
  pptx: 'PPTX',
}

export type OutputOption = {
  id: OutputId
  label: string
  extension: string
  mime: string
  example: string
  detail: string
}

export const groups: Array<{ from: InputKind; outputs: OutputOption[] }> = [
  {
    from: 'docx',
    outputs: [
      {
        id: 'html',
        label: 'HTML',
        extension: 'html',
        mime: 'text/html;charset=utf-8',
        example: 'brief.docx → brief.html',
        detail: 'Houdt koppen, lijsten en basisopmaak. Afbeeldingen in het Word-bestand vallen weg.',
      },
      {
        id: 'md',
        label: 'Markdown',
        extension: 'md',
        mime: 'text/markdown;charset=utf-8',
        example: 'brief.docx → brief.md',
        detail: 'Koppen, lijsten en basisopmaak als Markdown. Afbeeldingen vallen weg.',
      },
      {
        id: 'txt',
        label: 'TXT',
        extension: 'txt',
        mime: 'text/plain;charset=utf-8',
        example: 'brief.docx → brief.txt',
        detail: 'Alleen de woorden.',
      },
      {
        id: 'pdf',
        label: 'PDF',
        extension: 'pdf',
        mime: 'application/pdf',
        example: 'brief.docx → brief.pdf',
        detail: 'De woorden op gewone pagina\'s. Niet de oorspronkelijke Word-opmaak. Het euroteken wordt EUR, en letters buiten West-Europese tekst worden vervangen.',
      },
    ],
  },
  {
    from: 'pdf',
    outputs: [
      {
        id: 'md',
        label: 'Markdown',
        extension: 'md',
        mime: 'text/markdown;charset=utf-8',
        example: 'brief.pdf → brief.md',
        detail: 'De woorden, met een kop per pagina. Een scan of foto van een pagina blijft leeg.',
      },
      {
        id: 'txt',
        label: 'TXT',
        extension: 'txt',
        mime: 'text/plain;charset=utf-8',
        example: 'brief.pdf → brief.txt',
        detail: 'Tekst die in de PDF staat. Een scan of foto van een pagina blijft leeg.',
      },
      {
        id: 'docx',
        label: 'DOCX',
        extension: 'docx',
        mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        example: 'brief.pdf → brief.docx',
        detail: 'Dezelfde tekst in een Word-bestand. Niet de oorspronkelijke PDF-opmaak.',
      },
    ],
  },
  {
    from: 'pptx',
    outputs: [
      {
        id: 'md',
        label: 'Markdown',
        extension: 'md',
        mime: 'text/markdown;charset=utf-8',
        example: 'presentatie.pptx → presentatie.md',
        detail: 'Elke dia is een kop, daarna de woorden. Vormen en afbeeldingen vallen weg.',
      },
      {
        id: 'txt',
        label: 'TXT',
        extension: 'txt',
        mime: 'text/plain;charset=utf-8',
        example: 'presentatie.pptx → presentatie.txt',
        detail: 'De woorden op elke dia. Vormen en afbeeldingen vallen weg.',
      },
      {
        id: 'pdf',
        label: 'PDF',
        extension: 'pdf',
        mime: 'application/pdf',
        example: 'presentatie.pptx → presentatie.pdf',
        detail: 'Eén gewone pagina per dia, met de diatekst. Niet het dia-ontwerp. Het euroteken wordt EUR, en letters buiten West-Europese tekst worden vervangen.',
      },
    ],
  },
]

const byType: Record<string, InputKind> = {
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
}

const byExtension: Record<string, InputKind> = {
  docx: 'docx',
  pdf: 'pdf',
  pptx: 'pptx',
}

export function outputsFor(kind: InputKind) {
  return groups.find((group) => group.from === kind)?.outputs ?? []
}

export function sharedOutputs(kinds: InputKind[]) {
  const lists = kinds.map((kind) => outputsFor(kind))
  const [first] = lists
  if (!first) return []
  return first.filter((output) => lists.every((list) => list.some((item) => item.id === output.id)))
}

export function detectInput(file: File): InputKind | null {
  const fromType = byType[file.type]
  if (fromType) return fromType
  const extension = file.name.split('.').pop()?.toLowerCase() ?? ''
  return byExtension[extension] ?? null
}

export function suggestedOutput(kind: InputKind): OutputId {
  if (kind === 'docx') return 'html'
  if (kind === 'pdf') return 'docx'
  return 'pdf'
}

export function outputName(filename: string, extension: string) {
  const stem = filename.replace(/\.[^.]+$/, '') || 'document'
  return `${stem}.${extension}`
}

export function uniqueName(name: string, used: Set<string>) {
  if (!used.has(name)) {
    used.add(name)
    return name
  }
  const dot = name.lastIndexOf('.')
  const stem = dot === -1 ? name : name.slice(0, dot)
  const extension = dot === -1 ? '' : name.slice(dot)
  let index = 2
  let next = `${stem}-${index}${extension}`
  while (used.has(next)) {
    index += 1
    next = `${stem}-${index}${extension}`
  }
  used.add(next)
  return next
}

export function unsupportedMessage(filename: string) {
  const extension = filename.split('.').pop()?.toLowerCase() ?? ''
  if (extension === 'doc' || extension === 'ppt') {
    return `${filename} is een ouder Office-bestand. Deze app leest DOCX, PDF en PPTX.`
  }
  return `${filename} is geen DOCX, PDF of PPTX.`
}
