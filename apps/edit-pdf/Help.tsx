import { ExampleButton } from '@shared/_components'

export function PdfHelp() {
  return (
    <>
      <section class="panel">
        <p>Je wijzigt de pagina's. De woorden op een pagina blijven staan.</p>
        <ol>
          <li>Zet een of meer PDF's neer, of begin met een lege pagina.</li>
          <li>Voeg een lege pagina toe, pagina's uit andere PDF's, of een afbeelding.</li>
          <li>Draai, verplaats of verwijder een pagina en sla de PDF op.</li>
          <li>Kies een pagina en splits erna, of bewaar elke pagina apart.</li>
        </ol>
      </section>
      <section class="panel">
        <p>
          <strong>Samenvoegen.</strong> Zet <code>brief.pdf</code> en <code>bijlage.pdf</code> samen neer. Je krijgt één PDF,{' '}
          <code>samengevoegd.pdf</code>.
        </p>
        <ExampleButton id="merge" />
        <p>
          <strong>Splitsen.</strong> Open <code>brief.pdf</code> met vier pagina's, kies pagina 2 en kies splitsen. Je krijgt{' '}
          <code>brief-gesplitst.zip</code> met deel 1 (pagina 1 en 2) en deel 2 (pagina 3 en 4).
        </p>
        <ExampleButton id="split" />
      </section>
      <p class="warning">
        Een beveiligde PDF gaat niet open. Een afbeelding komt op een A4-pagina. WebP en GIF worden eerst een PNG.
      </p>
    </>
  )
}
