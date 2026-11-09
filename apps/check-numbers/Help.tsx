import { ExampleButton } from '@shared/_components'

export function NumberHelp() {
  return (
    <>
      <section class="panel">
        <p>De controle gebeurt op dit apparaat. Er wordt niets opgezocht en niets verstuurd.</p>
        <ol>
          <li>Zet één nummer op een regel.</li>
          <li>Lees per regel of de controlesom of de vorm klopt.</li>
        </ol>
      </section>
      <section class="panel">
        <p>
          <strong>Voorbeeld.</strong> <code>123456782</code> is een BSN waarvan de elfproef klopt. <code>NL91 ABNA 0417 1643 00</code> is
          een IBAN waarvan de controlesom klopt. <code>12345678</code> heeft de vorm van een KvK-nummer. <code>NL123456782B01</code> is
          een btw-nummer waarvan de elfproef klopt.
        </p>
        <ExampleButton />
      </section>
      <p class="warning">
        Een KvK-nummer heeft geen controlesom. Een kloppende som betekent niet dat het nummer bij een persoon, rekening of
        bedrijf hoort.
      </p>
    </>
  )
}
