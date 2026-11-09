import { FileButton, Status, type Notice } from '@shared/_components'
import { setExampleFiller } from '@shared/exampleFill'
import { useEffect, useRef, useState } from 'preact/hooks'
import './compare.css'
import { compareTexts, type DiffItem } from './diff'
import { readDocument } from './read'

type Result = {
  items: DiffItem[]
  same: number
  added: number
  removed: number
  truncated: boolean
}

export function App() {
  const [left, setLeft] = useState('')
  const [right, setRight] = useState('')
  const [leftName, setLeftName] = useState<string | null>(null)
  const [rightName, setRightName] = useState<string | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)
  busyRef.current = busy

  useEffect(
    () =>
      setExampleFiller('default', () => {
        if (busyRef.current) return false
        setLeft('De brief is verstuurd.')
        setRight('De brief is vandaag verstuurd.')
        setLeftName(null)
        setRightName(null)
        setResult(null)
        setNotice({ kind: 'info', text: 'Het voorbeeld staat in de vakken. Kies Vergelijken.' })
        return true
      }),
    [],
  )

  async function loadFile(file: File | undefined, side: 'left' | 'right') {
    if (!file) return
    setBusy(true)
    setNotice({ kind: 'info', text: `${file.name} lezen…` })
    try {
      const text = await readDocument(file)
      if (side === 'left') {
        setLeft(text)
        setLeftName(file.name)
      } else {
        setRight(text)
        setRightName(file.name)
      }
      setResult(null)
      setNotice({ kind: 'success', text: `${file.name} staat in het vak. Je kunt de tekst nog aanpassen.` })
    } catch (cause) {
      setNotice({
        kind: 'error',
        text: cause instanceof Error ? cause.message : 'Kon het document niet lezen.',
      })
    } finally {
      setBusy(false)
    }
  }

  function compare() {
    if (left.trim() === '' && right.trim() === '') {
      setResult(null)
      setNotice({ kind: 'error', text: 'Plak of kies eerst twee teksten.' })
      return
    }
    const next = compareTexts(left, right)
    setResult(next)
    if (next.added === 0 && next.removed === 0) {
      setNotice({ kind: 'success', text: 'De teksten zijn gelijk.' })
      return
    }
    const limit = next.truncated ? ' Alleen de eerste 4000 regels zijn vergeleken.' : ''
    setNotice({
      kind: 'info',
      text: `${next.same} gelijk, ${next.removed} alleen links, ${next.added} alleen rechts.${limit}`,
    })
  }

  return (
    <div class="stack">
      <div class="sides">
        <Side
          title="Links"
          text={left}
          name={leftName}
          onText={(value) => {
            setLeft(value)
            setLeftName(null)
            setResult(null)
          }}
          onFile={(file) => void loadFile(file, 'left')}
        />
        <Side
          title="Rechts"
          text={right}
          name={rightName}
          onText={(value) => {
            setRight(value)
            setRightName(null)
            setResult(null)
          }}
          onFile={(file) => void loadFile(file, 'right')}
        />
      </div>
      <p class="actions">
        <button type="button" disabled={busy} onClick={compare}>
          {busy ? 'Bezig…' : 'Vergelijken'}
        </button>
      </p>
      {result && (result.added > 0 || result.removed > 0) ? (
        <div class="diff">
          {result.items.map((item, index) =>
            item.kind === 'skip' ? (
              <p key={index} class="skip">
                {item.count} gelijke {item.count === 1 ? 'regel' : 'regels'} overgeslagen
              </p>
            ) : (
              <p key={index} class={item.kind}>
                {item.kind === 'removed' ? '− ' : item.kind === 'added' ? '+ ' : '  '}
                {item.text === '' ? ' ' : item.text}
              </p>
            ),
          )}
        </div>
      ) : null}
      <Status notice={notice} />
    </div>
  )
}

function Side({
  title,
  text,
  name,
  onText,
  onFile,
}: {
  title: string
  text: string
  name: string | null
  onText: (value: string) => void
  onFile: (file: File | undefined) => void
}) {
  return (
    <section
      class="panel"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault()
        onFile(event.dataTransfer?.files?.[0])
      }}
    >
      <label class="field">
        {title}
        <textarea rows={12} value={text} onInput={(event) => onText(event.currentTarget.value)} />
      </label>
      <FileButton
        secondary
        accept=".txt,.md,.text,.docx,.pdf,.pptx,text/plain,application/pdf"
        onFiles={(files) => onFile(files?.[0])}
      >
        Kies een document
      </FileButton>
      <p class="meta">{name ?? 'Of zet hier een TXT, Markdown, DOCX, PDF of PPTX neer.'}</p>
    </section>
  )
}
