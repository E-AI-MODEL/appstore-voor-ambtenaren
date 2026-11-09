import { downloadBlob, DropZone, FileButton, Status, type Notice } from '@shared/_components'
import { asFileList, setExampleFiller } from '@shared/exampleFill'
import { samplePdf } from '@shared/samplePdf'
import { useEffect, useRef, useState } from 'preact/hooks'
import './edit.css'
import type { PDFDocument } from 'pdf-lib'
import {
  addBlankPage,
  addImagePage,
  addPdfPages,
  createPdf,
  deletePage,
  extractPages,
  movePage,
  openPdf,
  pageSummaries,
  rotatePage,
  savePdf,
  zipPdfs,
  type PageSummary,
} from './editor'
import { renderPreviews } from './preview'

export function App() {
  const [doc, setDoc] = useState<PDFDocument | null>(null)
  const [fileName, setFileName] = useState('document.pdf')
  const [pages, setPages] = useState<PageSummary[]>([])
  const [thumbs, setThumbs] = useState<string[]>([])
  const [hidden, setHidden] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)
  busyRef.current = busy

  useEffect(() => {
    const stops = [
      setExampleFiller('merge', () => {
        if (busyRef.current) return false
        void (async () => {
          const brief = await samplePdf('brief.pdf', ['Brief'])
          const extra = await samplePdf('bijlage.pdf', ['Bijlage'])
          await loadFile(asFileList(brief, extra))
        })()
        return true
      }),
      setExampleFiller('split', () => {
        if (busyRef.current) return false
        void samplePdf('brief.pdf', ['Pagina 1', 'Pagina 2', 'Pagina 3', 'Pagina 4']).then(async (file) => {
          await loadFile(asFileList(file))
          setSelected(1)
          setNotice({ kind: 'info', text: 'brief.pdf heeft vier pagina’s. Pagina 2 is gekozen. Kies Splitsen na deze pagina.' })
        })
        return true
      }),
    ]
    return () => {
      for (const stop of stops) stop()
    }
  }, [])
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    if (!doc || doc.getPageCount() === 0) {
      setThumbs([])
      setHidden(0)
      return
    }
    let cancelled = false
    void savePdf(doc)
      .then((bytes) => renderPreviews(bytes))
      .then((preview) => {
        if (cancelled) return
        setThumbs(preview.urls)
        setHidden(preview.hidden)
      })
      .catch(() => {
        if (!cancelled) setThumbs([])
      })
    return () => {
      cancelled = true
    }
  }, [doc, revision])

  function insertAt() {
    if (!doc || selected === null) return doc?.getPageCount() ?? 0
    return Math.min(selected + 1, doc.getPageCount())
  }

  async function useDoc(next: PDFDocument, message: Notice) {
    setDoc(next)
    setPages(pageSummaries(next))
    setRevision((value) => value + 1)
    setNotice(message)
  }

  async function loadFile(list: FileList | null) {
    const files = [...(list ?? [])]
    if (files.length === 0) return
    const pdfs = files.filter(isPdf)
    if (pdfs.length === 0) {
      setNotice({ kind: 'error', text: `${files[0].name} is geen PDF.` })
      return
    }
    setBusy(true)
    try {
      if (doc && pdfs.length > 1) {
        const index = insertAt()
        const added = await appendPages(doc, pdfs, index)
        if (added.total > 0) setSelected(index)
        await useDoc(doc, addedNotice(added.total, pdfs.length, files.length - pdfs.length, added.failed))
        return
      }
      const next = await openPdf(await pdfs[0].arrayBuffer())
      const added = await appendPages(next, pdfs.slice(1), next.getPageCount())
      setFileName(pdfs.length > 1 ? 'samengevoegd.pdf' : pdfs[0].name)
      setSelected(null)
      await useDoc(next, openedNotice(pdfs[0].name, pdfs.length, next.getPageCount(), added.failed, files.length - pdfs.length))
    } catch (cause) {
      setNotice({ kind: 'error', text: cause instanceof Error ? cause.message : 'Kon deze PDF niet openen.' })
    } finally {
      setBusy(false)
    }
  }

  async function ensureDoc() {
    if (doc) return doc
    const next = await createPdf()
    setDoc(next)
    setFileName('document.pdf')
    return next
  }

  async function blank() {
    setBusy(true)
    try {
      const next = await ensureDoc()
      const index = next === doc ? insertAt() : 0
      addBlankPage(next, index)
      setSelected(index)
      await useDoc(next, { kind: 'info', text: `Lege pagina toegevoegd als pagina ${index + 1}.` })
    } finally {
      setBusy(false)
    }
  }

  async function fromPdf(list: FileList | null) {
    const files = [...(list ?? [])]
    if (files.length === 0) return
    const pdfs = files.filter(isPdf)
    if (pdfs.length === 0) {
      setNotice({ kind: 'error', text: `${files[0].name} is geen PDF.` })
      return
    }
    setBusy(true)
    try {
      const next = await ensureDoc()
      const index = next === doc ? insertAt() : 0
      const added = await appendPages(next, pdfs, index)
      if (added.total > 0) setSelected(index)
      await useDoc(next, addedNotice(added.total, pdfs.length, files.length - pdfs.length, added.failed))
    } catch (cause) {
      setNotice({ kind: 'error', text: cause instanceof Error ? cause.message : 'Kon die PDF niet toevoegen.' })
    } finally {
      setBusy(false)
    }
  }

  async function appendPages(target: PDFDocument, pdfs: File[], index: number) {
    let at = index
    let total = 0
    const failed: string[] = []
    for (const file of pdfs) {
      try {
        const count = await addPdfPages(target, await file.arrayBuffer(), at)
        total += count
        at += count
      } catch {
        failed.push(file.name)
      }
    }
    return { total, failed }
  }

  async function fromImage(list: FileList | null) {
    const file = list?.[0]
    if (!file) return
    setBusy(true)
    try {
      const image = await imageBytes(file)
      const next = await ensureDoc()
      const index = next === doc ? insertAt() : 0
      await addImagePage(next, image.bytes, image.kind, index)
      setSelected(index)
      await useDoc(next, { kind: 'success', text: `${file.name} staat op pagina ${index + 1}.` })
    } catch (cause) {
      setNotice({
        kind: 'error',
        text: cause instanceof Error ? cause.message : 'Kon de afbeelding niet op een pagina zetten.',
      })
    } finally {
      setBusy(false)
    }
  }

  async function change(action: () => void | Promise<void>, message: string) {
    if (!doc) return
    setBusy(true)
    try {
      await action()
      await useDoc(doc, { kind: 'info', text: message })
    } catch (cause) {
      setNotice({ kind: 'error', text: cause instanceof Error ? cause.message : 'Kon de PDF niet aanpassen.' })
    } finally {
      setBusy(false)
    }
  }

  async function download() {
    if (!doc) return
    setBusy(true)
    try {
      const bytes = await savePdf(doc)
      const name = fileName.toLowerCase().endsWith('.pdf') ? fileName : `${fileName}.pdf`
      downloadBlob(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), name)
      setNotice({ kind: 'success', text: `${name} opgeslagen.` })
    } catch (cause) {
      setNotice({ kind: 'error', text: cause instanceof Error ? cause.message : 'Kon de PDF niet opslaan.' })
    } finally {
      setBusy(false)
    }
  }

  async function splitAfter() {
    if (!doc || selected === null || selected >= pages.length - 1) return
    setBusy(true)
    try {
      const stem = pdfStem(fileName)
      const first = await extractPages(doc, indexes(0, selected))
      const second = await extractPages(doc, indexes(selected + 1, pages.length - 1))
      const name = `${stem}-gesplitst.zip`
      downloadBlob(
        await zipPdfs([
          { name: `${stem}-deel-1.pdf`, bytes: new Uint8Array(first) },
          { name: `${stem}-deel-2.pdf`, bytes: new Uint8Array(second) },
        ]),
        name,
      )
      setNotice({
        kind: 'success',
        text: `${name} opgeslagen. Deel 1 loopt tot en met pagina ${selected + 1}, deel 2 is de rest.`,
      })
    } catch (cause) {
      setNotice({ kind: 'error', text: cause instanceof Error ? cause.message : 'Kon de PDF niet splitsen.' })
    } finally {
      setBusy(false)
    }
  }

  async function splitEach() {
    if (!doc || pages.length < 2) return
    setBusy(true)
    try {
      const stem = pdfStem(fileName)
      const files = []
      for (let index = 0; index < pages.length; index += 1) {
        files.push({
          name: `${stem}-pagina-${index + 1}.pdf`,
          bytes: new Uint8Array(await extractPages(doc, [index])),
        })
      }
      const name = `${stem}-paginas.zip`
      downloadBlob(await zipPdfs(files), name)
      setNotice({ kind: 'success', text: `${name} opgeslagen, met ${pages.length} losse pagina's.` })
    } catch (cause) {
      setNotice({ kind: 'error', text: cause instanceof Error ? cause.message : 'Kon de PDF niet splitsen.' })
    } finally {
      setBusy(false)
    }
  }

  const place = selected === null || !doc ? 'aan het eind' : `na pagina ${selected + 1}`

  return (
    <div class="stack">
      <DropZone
        hint="Zet hier een of meer PDF's neer, of begin met een lege pagina."
        label="Kies een PDF"
        accept="application/pdf,.pdf"
        multiple
        extra={
          doc ? null : (
            <button type="button" class="secondary" disabled={busy} onClick={() => void blank()}>
              Lege pagina
            </button>
          )
        }
        onFiles={(files) => void loadFile(files)}
      />
      {doc ? (
        <section class="panel">
          <p>
            {countLabel(pages.length)}. Nieuwe pagina's komen {place}.
          </p>
          <ul class="pages">
            {pages.map((page, index) => (
              <li key={index}>
                <button
                  type="button"
                  class={`page${selected === index ? ' selected' : ''}`}
                  aria-pressed={selected === index}
                  onClick={() => setSelected(selected === index ? null : index)}
                >
                  {thumbs[index] ? <img src={thumbs[index]} alt="" /> : <span class="thumb" />}
                  <span>
                    Pagina {index + 1}
                    <span class="meta">
                      {page.widthMm} × {page.heightMm} mm
                      {page.rotation ? `, ${page.rotation}°` : ''}
                    </span>
                  </span>
                </button>
                <span class="page-actions">
                  <button type="button" disabled={busy || index === 0} onClick={() => void change(() => { if (movePage(doc, index, -1)) setSelected(index - 1) }, 'Pagina verplaatst.')}>
                    Omhoog
                  </button>
                  <button type="button" disabled={busy || index === pages.length - 1} onClick={() => void change(() => { if (movePage(doc, index, 1)) setSelected(index + 1) }, 'Pagina verplaatst.')}>
                    Omlaag
                  </button>
                  <button type="button" disabled={busy} onClick={() => void change(() => rotatePage(doc, index), 'Pagina gedraaid.')}>
                    Draaien
                  </button>
                  <button type="button" class="secondary" disabled={busy} onClick={() => void change(() => { deletePage(doc, index); setSelected(null) }, 'Pagina verwijderd.')}>
                    Verwijderen
                  </button>
                </span>
              </li>
            ))}
          </ul>
          {hidden > 0 ? <p class="meta">Van de laatste {hidden} pagina's is geen voorbeeld gemaakt.</p> : null}
          <p class="actions">
            <button type="button" disabled={busy} onClick={() => void blank()}>
              Lege pagina
            </button>
            <FileButton secondary multiple accept="application/pdf,.pdf" onFiles={(files) => void fromPdf(files)}>
              Pagina's toevoegen
            </FileButton>
            <FileButton
              secondary
              accept="image/png,image/jpeg,image/webp,image/gif,.png,.jpg,.jpeg,.webp,.gif"
              onFiles={(files) => void fromImage(files)}
            >
              Van een afbeelding
            </FileButton>
            <button type="button" disabled={busy || pages.length === 0} onClick={() => void download()}>
              {busy ? 'Bezig…' : 'Opslaan'}
            </button>
            <button type="button" class="secondary" disabled={busy || selected === null || selected >= pages.length - 1} onClick={() => void splitAfter()}>
              Splitsen na deze pagina
            </button>
            <button type="button" class="secondary" disabled={busy || pages.length < 2} onClick={() => void splitEach()}>
              Elke pagina apart
            </button>
          </p>
        </section>
      ) : null}
      <Status notice={notice} />
    </div>
  )
}

function countLabel(count: number) {
  return `${count} ${count === 1 ? 'pagina' : 'pagina\'s'}`
}

function isPdf(file: File) {
  return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
}

function openedNotice(name: string, files: number, pages: number, failed: string[], skipped: number): Notice {
  const kept = files - failed.length
  if (pages === 0) {
    const text = kept > 1 ? 'De PDF-bestanden hebben geen pagina\'s.' : `${name} heeft geen pagina's.`
    return withSkips({ kind: 'warning', text }, failed, skipped)
  }
  const lead = kept > 1 ? `${kept} PDF-bestanden samengevoegd, ${countLabel(pages)}.` : `${name} heeft ${countLabel(pages)}.`
  return withSkips({ kind: kept > 1 ? 'success' : 'info', text: lead }, failed, skipped)
}

function addedNotice(total: number, files: number, skipped: number, failed: string[]): Notice {
  const kept = files - failed.length
  if (total === 0) {
    return withSkips({ kind: 'error', text: 'Kon geen pagina\'s toevoegen.' }, failed, skipped)
  }
  const lead = `${countLabel(total)} toegevoegd uit ${kept} PDF-bestand${kept === 1 ? '' : 'en'}.`
  return withSkips({ kind: failed.length || skipped ? 'warning' : 'success', text: lead }, failed, skipped)
}

function withSkips(notice: Notice, failed: string[], skipped: number): Notice {
  const extra = [
    failed.length ? `Niet gelukt: ${failed.join(', ')}.` : '',
    skipped ? `${skipped} ${skipped === 1 ? 'bestand is geen PDF' : 'bestanden zijn geen PDF'}.` : '',
  ].filter(Boolean)
  if (extra.length === 0) return notice
  return { kind: notice.kind === 'error' ? 'error' : 'warning', text: `${notice.text} ${extra.join(' ')}` }
}

function pdfStem(fileName: string) {
  return fileName.replace(/\.pdf$/i, '') || 'document'
}

function indexes(start: number, end: number) {
  return Array.from({ length: end - start + 1 }, (_, index) => start + index)
}

async function imageBytes(file: File) {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? ''
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (file.type === 'image/png' || extension === 'png') return { bytes, kind: 'png' as const }
  if (file.type === 'image/jpeg' || extension === 'jpg' || extension === 'jpeg') return { bytes, kind: 'jpg' as const }
  const image = await loadImage(file)
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Kon de afbeelding niet lezen.')
  context.drawImage(image, 0, 0)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('Kon de afbeelding niet lezen.')
  return { bytes: new Uint8Array(await blob.arrayBuffer()), kind: 'png' as const }
}

function loadImage(file: File) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Kon de afbeelding niet lezen.'))
    }
    image.src = url
  })
}
