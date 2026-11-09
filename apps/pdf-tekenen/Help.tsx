import { ExampleButton } from '@shared/_components'

export function DrawHelp() {
  return (
    <>
      <section class="panel">
        <p>Je tekent op de pagina. De tekening wordt vast op de PDF gezet.</p>
        <ol>
          <li>Zet een PDF neer.</li>
          <li>Kies pen of markeerstift en teken. De gum haalt een lijn weg.</li>
          <li>Ongedaan maakt de laatste stap ongedaan. Blader naar een andere pagina om daar te tekenen.</li>
          <li>Sla de PDF op.</li>
        </ol>
      </section>
      <section class="panel">
        <p>
          <strong>Markeren.</strong> Voorbeeld: <code>brief.pdf</code> heeft een gele markering door Gemeentebrief en een rode streep op pagina 1.
        </p>
        <ExampleButton />
      </section>
      <p class="warning">
        Een beveiligde PDF gaat niet open. Een digitale handtekening op de PDF blijft daarna niet geldig. Na het opslaan staat de tekening vast op de pagina.
      </p>
    </>
  )
}
