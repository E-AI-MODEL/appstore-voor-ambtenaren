import { ExampleButton } from '@shared/_components'
import '@shared/base.css'
import { setExampleFiller } from '@shared/exampleFill'
import { Help } from '@shared/Help'
import { StoreFooter } from '@shared/StoreFooter'
import { useEffect } from 'preact/hooks'
import './guide.css'

export function StyleGuide() {
  useEffect(() => setExampleFiller('guide', () => true), [])
  return (
    <div class="app">
      <main>
        <header class="page-header">
          <h1>Stijlen</h1>
          <p class="lede">Gedeelde interface voor elke app.</p>
          <p class="meta">src/base.css</p>
        </header>
        <div class="page-body">
          <section class="specimen">
            <h2>Palet</h2>
            <ul class="swatches">
              <li><span class="swatch primary" /> Primair <code>#154273</code></li>
              <li><span class="swatch secondary" /> Secundair <code>#3d5166</code></li>
              <li><span class="swatch info" /> Info <code>#0c5478</code></li>
              <li><span class="swatch success" /> Geslaagd <code>#1f6b3a</code></li>
              <li><span class="swatch warning" /> Waarschuwing <code>#8a5b00</code></li>
              <li><span class="swatch error" /> Fout <code>#b42318</code></li>
            </ul>
          </section>

          <section class="specimen">
            <h2>Paginakop</h2>
            <header class="page-header">
              <h1>Titel</h1>
              <p class="lede">Eén zin over wat de app doet.</p>
            </header>
          </section>

          <section class="specimen">
            <h2>Help</h2>
            <header class="page-header">
              <h1>Titel</h1>
              <p class="lede">Eén zin over wat de app doet.</p>
              <Help>
                <section class="panel">
                  <p>
                    <strong>Voorbeeld.</strong> Een kort voorbeeld van het gereedschap.
                  </p>
                  <ExampleButton id="guide" />
                </section>
              </Help>
            </header>
          </section>

          <section class="specimen">
            <h2>Paneel</h2>
            <section class="panel">
              <p>Een vlak met een rand voor het gereedschap zelf.</p>
            </section>
          </section>

          <section class="specimen">
            <h2>Stapel</h2>
            <div class="stack">
              <section class="panel">
                <p>Eerste vlak.</p>
              </section>
              <section class="panel">
                <p>Tweede vlak, met dezelfde tussenruimte als in de apps.</p>
              </section>
            </div>
          </section>

          <section class="specimen">
            <h2>Velden</h2>
            <div class="panel">
              <label class="field">
                Label
                <input type="text" value="Tekst" />
              </label>
              <label class="field">
                Notities
                <textarea rows={3}>Een paar regels tekst.</textarea>
              </label>
              <label class="field">
                Keuze
                <select>
                  <option>Eerste</option>
                  <option>Tweede</option>
                </select>
              </label>
            </div>
          </section>

          <section class="specimen">
            <h2>Knop</h2>
            <p class="actions">
              <button type="button">Primair</button>
              <button class="secondary" type="button">Secundair</button>
              <a class="button" href="#button">
                Koppeling
              </a>
            </p>
          </section>

          <section class="specimen" id="button">
            <h2>Status</h2>
            <p class="status info">Info. Het bestand is van dit apparaat gelezen.</p>
            <p class="status success">Gelukt. Het resultaat is klaar.</p>
            <p class="status warning">Let op. Controleer de getallen voor je verdergaat.</p>
            <p class="status error">Fout. Kon het bestand niet lezen.</p>
            <p class="error">Een korte fout onder andere tekst.</p>
          </section>

          <section class="specimen">
            <h2>Voettekst</h2>
            <StoreFooter version="1" />
          </section>

          <section class="specimen">
            <h2>Koppeling en code</h2>
            <p>
              Een <a href="#button">tekstkoppeling</a> staat naast <code>panel</code>.
            </p>
          </section>
        </div>
      </main>
      <StoreFooter />
    </div>
  )
}
