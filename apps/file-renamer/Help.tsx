import { ExampleButton } from '@shared/_components'

export function RenameHelp() {
  return (
    <>
      <section class="panel">
        <p>Je bewaart een kopie. De bestanden op je computer blijven hun oude naam houden.</p>
        <ol>
          <li>Zet bestanden of een map neer.</li>
          <li>Kies hoe de namen gelijk worden getrokken.</li>
          <li>Bewaar één bestand, of een zip als het er meer zijn.</li>
        </ol>
      </section>
      <section class="panel">
        <p>
          <strong>Voorbeeld.</strong> <code>Notulen 1 maart 2024.PDF</code> wordt <code>2024-03-01-notulen.pdf</code>.{' '}
          <code>Begroting_2024 (definitief).docx</code> wordt <code>begroting-2024-definitief.docx</code>.
        </p>
        <ExampleButton />
      </section>
      <section class="panel">
        <p>
          <strong>Reguliere expressie.</strong> Open Geavanceerd en vink die optie aan. Zoek wordt dan een patroon voor de
          bestandsnaam, zonder de extensie. <code>verslag-(\d{'{4}'})</code> en vervang <code>notulen-$1</code> maakt van{' '}
          <code>verslag-2024.docx</code> de naam <code>notulen-2024.docx</code>. De andere keuzes gelden daarna nog. Een
          fout patroon wordt overgeslagen.
        </p>
      </section>
      <p class="warning">
        Een datum wordt alleen verplaatst als er een dag, een maand en een jaar in de naam staan. Gelijke namen krijgen
        een nummer. Tekens die een bestandsnaam stukmaken, gaan eruit.
      </p>
    </>
  )
}
