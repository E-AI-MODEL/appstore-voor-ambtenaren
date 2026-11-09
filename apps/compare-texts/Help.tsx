import { ExampleButton } from '@shared/_components'

export function CompareHelp() {
  return (
    <>
      <section class="panel">
        <p>Je vergelijkt de woorden, regel voor regel. De opmaak van een document wordt niet meegenomen.</p>
        <ol>
          <li>Plak links en rechts een tekst, of kies een document.</li>
          <li>Kies vergelijken.</li>
          <li>Een regel met − staat alleen links. Een regel met + staat alleen rechts.</li>
        </ol>
      </section>
      <section class="panel">
        <p>
          <strong>Voorbeeld.</strong> Plak links <code>De brief is verstuurd.</code> en rechts{' '}
          <code>De brief is vandaag verstuurd.</code> De linkerregel krijgt een − en de rechterregel een +.
        </p>
        <ExampleButton />
      </section>
      <p class="warning">
        Een PDF die een scan of foto is, blijft leeg. Oudere .doc- en .ppt-bestanden worden niet gelezen. Bij een lange tekst worden gelijke stukken ingekort.
      </p>
    </>
  )
}
