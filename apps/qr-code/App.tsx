import { downloadUrl, Status, type Notice } from '@shared/_components'
import { setExampleFiller } from '@shared/exampleFill'
import { useEffect, useRef, useState } from 'preact/hooks'
import QRCode from 'qrcode'
import './qr.css'

export function App() {
  const [text, setText] = useState('')
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)
  busyRef.current = busy

  useEffect(
    () =>
      setExampleFiller('default', () => {
        if (busyRef.current) return false
        setText('https://example.com/')
        setImageUrl(null)
        setNotice({ kind: 'info', text: 'Het voorbeeld staat in het vak. Kies Maak de QR-code.' })
        return true
      }),
    [],
  )

  async function make() {
    const value = text.trim()
    if (value === '') {
      setImageUrl(null)
      setNotice({ kind: 'error', text: 'Vul een tekst of adres in.' })
      return
    }
    setBusy(true)
    setNotice(null)
    try {
      const url = await QRCode.toDataURL(value, { errorCorrectionLevel: 'M', margin: 2, width: 512 })
      setImageUrl(url)
      downloadUrl(url, 'qr-code.png')
      setNotice({ kind: 'success', text: 'qr-code.png opgeslagen.' })
    } catch {
      setImageUrl(null)
      setNotice({ kind: 'error', text: 'Deze tekst is te lang voor een QR-code.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div class="stack">
      <section class="panel">
        <label class="field">
          Tekst of adres
          <textarea
            rows={4}
            value={text}
            placeholder="https://example.com/"
            onInput={(event) => setText(event.currentTarget.value)}
          />
        </label>
        <button type="button" disabled={busy} onClick={() => void make()}>
          {busy ? 'Bezig…' : 'Maak de QR-code'}
        </button>
        {imageUrl ? <img class="preview" src={imageUrl} alt="QR-code" /> : null}
      </section>
      <Status notice={notice} />
    </div>
  )
}
