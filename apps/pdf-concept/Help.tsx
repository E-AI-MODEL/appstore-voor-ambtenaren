import { ExampleButton } from '@shared/_components'

export function ConceptHelp() {
  return (
    <>
      <section class="panel">
        <p>Het watermerk komt over de tekst heen. De tekst blijft leesbaar.</p>
        <ol>
          <li>Zet een PDF neer.</li>
          <li>Kies de tekst, de kleur en hoe sterk het watermerk is.</li>
          <li>Bekijk de pagina's. Het voorbeeld is wat er opgeslagen wordt.</li>
          <li>Sla de PDF op. Kies of elke pagina een watermerk krijgt, of alleen de pagina die je ziet.</li>
        </ol>
      </section>
      <section class="panel">
        <p>
          <strong>Concept.</strong> Voorbeeld: <code>brief.pdf</code> krijgt schuin het woord CONCEPT op beide pagina's.
        </p>
        <ExampleButton />
      </section>
      <p class="warning">
        Een beveiligde PDF gaat niet open. Een digitale handtekening op de PDF blijft daarna niet geldig.
      </p>
    </>
  )
}
