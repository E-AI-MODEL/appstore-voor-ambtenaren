import { ExampleButton } from '@shared/_components'
import { groups, inputLabels } from './formats'

export function DocumentHelp() {
  return (
    <>
      <section class="panel">
        <p>Zet een of meer DOCX-, PDF- of PPTX-bestanden neer. De woorden blijven behouden. De oorspronkelijke opmaak wordt niet gekopieerd.</p>
        <ol>
          <li>Zet de bestanden neer, of kies ze.</li>
          <li>Kies een uitvoer. Bij verschillende typen zie je alleen uitvoer die ze allemaal ondersteunen.</li>
          <li>Eén bestand wordt direct gedownload. Meerdere bestanden worden documenten.zip.</li>
        </ol>
      </section>
      {groups.flatMap((group) =>
        group.outputs.map((output) => (
          <section class="panel" key={`${group.from}-${output.id}`}>
            <p>
              <strong>
                Van {inputLabels[group.from]} naar {output.label}
              </strong>
            </p>
            <p class="meta">Voorbeeld: {output.example}</p>
            <ExampleButton id={`${group.from}-${output.id}`} />
            <p>{output.detail}</p>
          </section>
        )),
      )}
      <p class="warning">Gescande PDF's en .doc- en .ppt-bestanden worden niet omgezet.</p>
    </>
  )
}
