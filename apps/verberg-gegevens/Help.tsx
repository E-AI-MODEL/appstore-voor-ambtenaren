import { ExampleButton } from '@shared/_components'

export function VerbergHelp() {
  return (
    <>
      <section class="panel">
        <p>Namen, e-mailadressen, telefoonnummers, BSN’s en rekeningnummers worden op dit apparaat vervangen. Er wordt niets verstuurd.</p>
        <ol>
          <li>Plak een tekst en kies Verbergen.</li>
          <li>Kopieer de tekst met placeholders, bijvoorbeeld <code>[VOORNAAM_1]</code>.</li>
          <li>Plak die tekst later terug in het tweede vak en kies Zet terug.</li>
        </ol>
        <ExampleButton />
      </section>
      <section class="panel">
        <p>
          De pagina onthoudt de oorspronkelijke waarden tot je haar ververst of op Vergeet de waarden drukt. Dezelfde naam krijgt steeds dezelfde placeholder.
        </p>
        <p>
          Namen met de, van of van der worden meegenomen. Plaats, provincie en postcode blijven staan. De herkenning is een hulpmiddel: lees de tekst zelf nog na. Tekst in een ander schrift dan het Latijnse wordt niet herkend.
        </p>
      </section>
      <p class="warning">
        Gebaseerd op Rampart van National Design Studio, licentie CC BY 4.0. Het model draait als ONNX in deze pagina.
      </p>
    </>
  )
}
