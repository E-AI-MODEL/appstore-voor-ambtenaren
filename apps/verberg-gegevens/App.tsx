import { Status, type Notice } from '@shared/_components'
import { setExampleFiller } from '@shared/exampleFill'
import { useEffect, useRef, useState } from 'preact/hooks'
import { example } from './example'
import { forget, protect, reveal } from './guard'

const maxLength = 12000

export function App() {
  const [source, setSource] = useState('')
  const [hidden, setHidden] = useState('')
  const [restored, setRestored] = useState('')
  const [notice, setNotice] = useState<Notice | null>(null)
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)
  busyRef.current = busy

  useEffect(
    () =>
      setExampleFiller('default', () => {
        if (busyRef.current) return false
        setSource(example)
        setHidden('')
        setRestored('')
        setNotice({ kind: 'info', text: 'Het voorbeeld staat in het tekstvak. Kies Verbergen.' })
        return true
      }),
    [],
  )

  async function hide() {
    if (source.trim() === '') {
      setNotice({ kind: 'error', text: 'Plak eerst een tekst.' })
      return
    }
    if (source.length > maxLength) {
      setNotice({ kind: 'error', text: 'Deze tekst is te lang. Plak maximaal 12.000 tekens per keer.' })
      return
    }
    setBusy(true)
    setRestored('')
    setNotice({ kind: 'info', text: 'Tekst nalopen… De eerste keer duurt het laden van het model even.' })
    try {
      const result = await protect(source)
      setHidden(result.text)
      const count = result.placeholders.length
      setNotice({
        kind: count === 0 ? 'info' : 'success',
        text:
          count === 0
            ? 'Geen namen of nummers gevonden. Lees de tekst zelf nog na.'
            : `${count} ${count === 1 ? 'plek' : 'plekken'} vervangen. De oorspronkelijke waarden blijven in deze pagina.`,
      })
    } catch (cause) {
      setNotice({
        kind: 'error',
        text: cause instanceof Error ? cause.message : 'Kon de tekst niet verbergen.',
      })
    } finally {
      setBusy(false)
    }
  }

  function restore() {
    if (hidden.trim() === '') {
      setNotice({ kind: 'error', text: 'Plak eerst een tekst met placeholders.' })
      return
    }
    const result = reveal(hidden)
    if (!result.restored) {
      setRestored('')
      setNotice({
        kind: 'info',
        text: 'Geen bekende placeholders gevonden. Verberg eerst een tekst in deze pagina.',
      })
      return
    }
    setRestored(result.text)
    setNotice({
      kind: 'success',
      text: result.pending
        ? 'Bekende placeholders zijn teruggezet. Onbekende placeholders blijven staan.'
        : 'De placeholders zijn teruggezet.',
    })
  }

  function wipe() {
    forget()
    setNotice({ kind: 'info', text: 'De onthouden waarden zijn gewist. Oude placeholders komen niet meer terug.' })
  }

  return (
    <div class="stack">
      <section class="panel">
        <label class="field">
          Tekst
          <textarea
            rows={8}
            value={source}
            disabled={busy}
            onInput={(event) => setSource(event.currentTarget.value)}
          />
        </label>
        <p class="actions">
          <button type="button" disabled={busy} onClick={() => void hide()}>
            {busy ? 'Bezig…' : 'Verbergen'}
          </button>
        </p>
      </section>
      <section class="panel">
        <label class="field">
          Met placeholders
          <textarea
            rows={8}
            value={hidden}
            disabled={busy}
            onInput={(event) => {
              setHidden(event.currentTarget.value)
              setRestored('')
            }}
          />
        </label>
        <p class="actions">
          <button type="button" disabled={busy} onClick={restore}>
            Zet terug
          </button>
          <button type="button" class="secondary" disabled={busy} onClick={wipe}>
            Vergeet de waarden
          </button>
        </p>
      </section>
      {restored !== '' ? (
        <section class="panel">
          <label class="field">
            Teruggezet
            <textarea rows={8} readOnly value={restored} />
          </label>
        </section>
      ) : null}
      <Status notice={notice} />
    </div>
  )
}
