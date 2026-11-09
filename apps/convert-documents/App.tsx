import { downloadBlob, DropZone, Status, type Notice } from '@shared/_components'
import { asFileList, setExampleFiller } from '@shared/exampleFill'
import { useEffect, useRef, useState } from 'preact/hooks'
import { convertDocument, zipFiles } from './convert'
import { sampleDocument } from './samples'
import './documents.css'
import {
  detectInput,
  inputLabels,
  outputName,
  sharedOutputs,
  groups,
  suggestedOutput,
  uniqueName,
  unsupportedMessage,
  type InputKind,
  type OutputId,
} from './formats'

type Item = { file: File; kind: InputKind }

const previewLimit = 4000
const zipName = 'documenten.zip'

export function App() {
  const [items, setItems] = useState<Item[]>([])
  const [choice, setChoice] = useState<OutputId>('html')
  const [notice, setNotice] = useState<Notice | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [skipped, setSkipped] = useState('')
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)
  busyRef.current = busy

  useEffect(() => {
    const load = (kind: InputKind, output: OutputId) => {
      if (busyRef.current) return false
      void sampleDocument(kind).then((file) => {
        loadFiles(asFileList(file))
        setChoice(output)
        setNotice({ kind: 'info', text: `${file.name} staat klaar. Kies Downloaden.` })
      })
      return true
    }
    const stops = groups.flatMap((group) =>
      group.outputs.map((output) => setExampleFiller(`${group.from}-${output.id}`, () => load(group.from, output.id))),
    )
    return () => {
      for (const stop of stops) stop()
    }
  }, [])
  const options = sharedOutputs(items.map((item) => item.kind))
  const selected = options.find((output) => output.id === choice) ?? options[0]
  const mixed = new Set(items.map((item) => item.kind)).size > 1

  function loadFiles(list: FileList | null) {
    if (!list || list.length === 0) return
    const accepted: Item[] = []
    const rejected: string[] = []
    for (const file of list) {
      const kind = detectInput(file)
      if (kind) accepted.push({ file, kind })
      else rejected.push(unsupportedMessage(file.name))
    }
    const skippedText = rejected.join(' ')
    setPreview(null)
    setSkipped(skippedText)
    if (accepted.length === 0) {
      setItems([])
      setNotice({ kind: 'error', text: skippedText })
      return
    }
    const kinds = accepted.map((item) => item.kind)
    const sameKind = kinds.every((kind) => kind === kinds[0])
    setItems(accepted)
    setChoice(sameKind ? suggestedOutput(kinds[0]) : 'md')
    setNotice(skippedText ? { kind: 'warning', text: skippedText } : null)
  }

  function noticeFor(kind: Notice['kind'], text: string): Notice {
    if (!skipped) return { kind, text }
    return { kind: kind === 'error' ? 'error' : 'warning', text: `${text} ${skipped}` }
  }

  async function download() {
    if (items.length === 0 || !selected) return
    setBusy(true)
    setNotice(null)
    try {
      const used = new Set<string>()
      const converted: Array<{ name: string; blob: Blob; preview: string }> = []
      for (const item of items) {
        try {
          const result = await convertDocument(item.file, item.kind, selected.id)
          converted.push({
            name: uniqueName(outputName(item.file.name, selected.extension), used),
            blob: result.blob,
            preview: result.preview,
          })
        } catch (cause) {
          const message = cause instanceof Error ? cause.message : 'Kon het document niet omzetten.'
          throw new Error(`${item.file.name}: ${message}`)
        }
      }
      const single = converted.length === 1 ? converted[0] : null
      const blob = single ? single.blob : await zipFiles(converted)
      const name = single ? single.name : zipName
      downloadBlob(blob, name)
      setPreview(converted.map((item) => (single ? item.preview : `${item.name}\n${item.preview}`)).join('\n\n'))
      setNotice(noticeFor('success', single ? `${name} opgeslagen.` : `${name} opgeslagen met ${converted.length} bestanden.`))
    } catch (cause) {
      setPreview(null)
      setNotice(noticeFor('error', cause instanceof Error ? cause.message : 'Kon het document niet omzetten.'))
    } finally {
      setBusy(false)
    }
  }

  const shown = preview && preview.length > previewLimit ? `${preview.slice(0, previewLimit)}\n…` : preview
  const saveName = items.length > 1 ? zipName : items[0] && selected ? outputName(items[0].file.name, selected.extension) : ''

  return (
    <div class="stack">
      <DropZone
        hint="Zet hier documenten neer, of kies bestanden."
        label="Kies bestanden"
        accept=".docx,.pdf,.pptx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation"
        multiple
        onFiles={loadFiles}
      />
      {items.length > 0 && selected ? (
        <section class="panel">
          <ul class="files">
            {items.map((item, index) => (
              <li key={`${item.file.name}-${index}`}>
                {item.file.name} · {inputLabels[item.kind]}
              </li>
            ))}
          </ul>
          <p>Kies een uitvoer.</p>
          <p class="actions">
            {options.map((output) => (
              <button
                key={output.id}
                type="button"
                class={choice === output.id ? undefined : 'secondary'}
                onClick={() => {
                  setChoice(output.id)
                  setPreview(null)
                  setNotice(skipped ? { kind: 'warning', text: skipped } : null)
                }}
              >
                {output.label}
              </button>
            ))}
          </p>
          <p>{selected.detail}</p>
          {mixed ? <p>Deze bestanden zijn verschillende typen, dus je kunt alleen kiezen uit uitvoer die ze allemaal ondersteunen.</p> : null}
          <p class="meta">
            {items.length > 1 ? `Wordt opgeslagen als ${zipName}, één ${selected.label}-bestand per document.` : `Wordt opgeslagen als ${saveName}`}
          </p>
          <button type="button" disabled={busy} onClick={download}>
            {busy ? 'Omzetten…' : `Downloaden ${saveName}`}
          </button>
          {shown ? <pre class="result">{shown}</pre> : null}
        </section>
      ) : null}
      <Status notice={notice} />
    </div>
  )
}
