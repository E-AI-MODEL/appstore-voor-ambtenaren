import { downloadBlob, Status, type Notice } from '@shared/_components'
import { setExampleFiller } from '@shared/exampleFill'
import { useEffect, useRef, useState } from 'preact/hooks'
import { findSensitive } from '../verberg-gegevens/guard'
import { cover, paint, type Range } from './paint'

const maxLength = 12000
const example = 'Mail jan.jansen@example.com, BSN 123456782.'

export function App() {
  const sourceRef = useRef<HTMLTextAreaElement>(null)
  const [source, setSource] = useState('')
  const [selection, setSelection] = useState<Range | null>(null)
  const [auto, setAuto] = useState<Range[]>([])
  const [manual, setManual] = useState<Range[]>([])
  const [output, setOutput] = useState('')
  const [notice, setNotice] = useState<Notice | null>(null)
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)
  busyRef.current = busy

  useEffect(
    () =>
      setExampleFiller('default', () => {
        if (busyRef.current) return false
        setSource(example)
        resetOutput()
        setNotice({ kind: 'info', text: 'Het voorbeeld staat in het tekstvak. Kies Zwart lakken.' })
        return true
      }),
    [],
  )

  function resetOutput() {
    setAuto([])
    setManual([])
    setSelection(null)
    setOutput('')
  }

  function remember(box: HTMLTextAreaElement) {
    if (box.selectionStart === box.selectionEnd) return
    setSelection({ start: box.selectionStart, end: box.selectionEnd })
  }

  function show(raw: string, ranges: Range[]) {
    const painted = paint(raw, ranges)
    if (painted.count === 0) {
      setOutput('')
      setNotice({ kind: 'info', text: 'Niets gelakt. Selecteer zelf een stuk, of lees de tekst nog na.' })
      return
    }
    setOutput(painted.text)
    const count = painted.count
    setNotice({
      kind: 'success',
      text: `${count} ${count === 1 ? 'plek' : 'plekken'} gelakt. Die tekst staat niet meer in het resultaat.`,
    })
  }

  async function blackout() {
    if (source.trim() === '') {
      setNotice({ kind: 'error', text: 'Plak eerst een tekst.' })
      return
    }
    if (source.length > maxLength) {
      setNotice({ kind: 'error', text: 'Deze tekst is te lang. Plak maximaal 12.000 tekens per keer.' })
      return
    }
    const raw = source
    const marks = manual
    setBusy(true)
    setNotice({ kind: 'info', text: 'Tekst nalopen… De eerste keer duurt het laden van het model even.' })
    try {
      const found = (await findSensitive(raw)).map((span) => ({ start: span.start, end: span.end }))
      if (sourceRef.current?.value !== raw) return
      setAuto(found)
      show(raw, [...found, ...marks])
    } catch (cause) {
      setNotice({
        kind: 'error',
        text: cause instanceof Error ? cause.message : 'Kon de tekst niet lakken.',
      })
    } finally {
      setBusy(false)
    }
  }

  function lakSelection() {
    const box = sourceRef.current
    const start = box && box.selectionStart !== box.selectionEnd ? box.selectionStart : selection?.start
    const end = box && box.selectionStart !== box.selectionEnd ? box.selectionEnd : selection?.end
    if (start === undefined || end === undefined || start === end) {
      setNotice({ kind: 'error', text: 'Selecteer eerst een stuk tekst.' })
      return
    }
    if (source.length > maxLength) {
      setNotice({ kind: 'error', text: 'Deze tekst is te lang. Plak maximaal 12.000 tekens per keer.' })
      return
    }
    const next = cover([...manual, { start, end }])
    setManual(next)
    show(source, [...auto, ...next])
  }

  async function copyOutput() {
    try {
      await navigator.clipboard.writeText(output)
      setNotice({ kind: 'success', text: 'De gelakte tekst staat op het klembord.' })
    } catch {
      setNotice({
        kind: 'warning',
        text: 'Selecteer de gelakte tekst en kopieer die zelf. Het klembord is hier niet beschikbaar.',
      })
    }
  }

  function save() {
    downloadBlob(new Blob([output], { type: 'text/plain;charset=utf-8' }), 'gelakt.txt')
    setNotice({ kind: 'success', text: 'gelakt.txt opgeslagen.' })
  }

  return (
    <div class="stack">
      <section class="panel">
        <label class="field">
          Tekst
          <textarea
            ref={sourceRef}
            rows={8}
            value={source}
            disabled={busy}
            onInput={(event) => {
              setSource(event.currentTarget.value)
              resetOutput()
            }}
            onSelect={(event) => remember(event.currentTarget)}
            onKeyUp={(event) => remember(event.currentTarget)}
            onMouseUp={(event) => remember(event.currentTarget)}
          />
        </label>
        <p class="actions">
          <button type="button" disabled={busy} onClick={() => void blackout()}>
            {busy ? 'Bezig…' : 'Zwart lakken'}
          </button>
          <button
            type="button"
            class="secondary"
            disabled={busy}
            onMouseDown={(event) => event.preventDefault()}
            onClick={lakSelection}
          >
            Lak selectie
          </button>
        </p>
      </section>
      {output !== '' ? (
        <section class="panel">
          <label class="field">
            Gelakt
            <textarea rows={8} readOnly value={output} />
          </label>
          <p class="actions">
            <button type="button" disabled={busy} onClick={() => void copyOutput()}>
              Kopieer
            </button>
            <button type="button" class="secondary" disabled={busy} onClick={save}>
              Sla op
            </button>
          </p>
        </section>
      ) : null}
      <Status notice={notice} />
    </div>
  )
}
