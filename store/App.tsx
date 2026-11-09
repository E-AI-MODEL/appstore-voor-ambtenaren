import type { AppMeta } from '@shared/appMeta'
import { useEffect, useRef, useState } from 'preact/hooks'
import site from '../site.json'
import hashes from 'virtual:integrity'
import { DownloadDialog } from './DownloadDialog'
import { IdeaForm } from './IdeaForm'
import { readStorePick } from './pick'

const modules = import.meta.glob('../apps/*/app.json', {
  eager: true,
  import: 'default',
}) as Record<string, AppMeta>

const storePick = readStorePick()

const apps = Object.entries(modules)
  .map(([file, meta]) => {
    const slug = file.match(/apps\/([^/]+)\/app\.json$/)?.[1]
    if (!slug) throw new Error(`Cannot read slug from ${file}`)
    return { slug, ...meta, hash: hashes[slug] }
  })
  .filter((app) => storePick === null || storePick.includes(app.slug))
  .sort((left, right) => left.title.localeCompare(right.title, 'nl'))

const tags = [...new Set(apps.flatMap((app) => app.tags))].sort((left, right) => left.localeCompare(right, 'nl'))

const tabs = [
  { id: 'apps', label: 'Apps' },
  { id: 'why', label: 'Waarom' },
  { id: 'idea', label: 'Idee' },
  { id: 'about', label: 'Over' },
  { id: 'security', label: 'Beveiliging' },
] as const

type TabId = (typeof tabs)[number]['id']
type StoreView = 'cards' | 'list'

const viewKey = 'store-view'

function storedView(): StoreView {
  try {
    const value = localStorage.getItem(viewKey)
    if (value === 'cards' || value === 'list') return value
  } catch {
    /* een opgeslagen weergave is optioneel */
  }
  return 'cards'
}

function rememberView(view: StoreView) {
  try {
    localStorage.setItem(viewKey, view)
  } catch {
    /* doorgaan zonder geheugen */
  }
}

export function App() {
  const [tab, setTab] = useState<TabId>('apps')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [view, setView] = useState<StoreView>(storedView)

  function chooseView(next: StoreView) {
    setView(next)
    rememberView(next)
  }
  const [downloadOpen, setDownloadOpen] = useState(false)
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const visible = apps.filter((app) => {
    const text = `${app.title} ${app.description} ${app.slug} ${app.tags.join(' ')}`.toLowerCase()
    return terms.every((term) => text.includes(term)) && selected.every((tag) => app.tags.includes(tag))
  })

  function toggleTag(tag: string) {
    setSelected((current) => (current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag]))
  }

  function onTabKey(event: KeyboardEvent) {
    const index = tabs.findIndex((item) => item.id === tab)
    let next = index
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length
    else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = tabs.length - 1
    else return
    event.preventDefault()
    const id = tabs[next].id
    setTab(id)
    document.getElementById(`tab-${id}`)?.focus()
  }

  return (
    <main class="page">
      <header class="page-header">
        <h1>{site.name}</h1>
        <p class="actions download-open">
          <button type="button" class="secondary" aria-haspopup="dialog" onClick={() => setDownloadOpen(true)}>
            Download alle apps
          </button>
        </p>
      </header>
      <DownloadDialog
        open={downloadOpen}
        apps={apps}
        completeZip={storePick === null}
        onClose={() => setDownloadOpen(false)}
      />
      <div class="tabs" role="tablist" aria-label={site.name}>
        {tabs.map((item) => (
          <button
            id={`tab-${item.id}`}
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            aria-controls={`panel-${item.id}`}
            tabindex={tab === item.id ? 0 : -1}
            onClick={() => setTab(item.id)}
            onKeyDown={onTabKey}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div id="panel-apps" class="tab-panel" role="tabpanel" aria-labelledby="tab-apps" hidden={tab !== 'apps'}>
        {apps.length === 0 ? (
          <p>Nog geen apps.</p>
        ) : (
          <>
            <div class="toolbar">
              <label class="field search">
                Zoeken
                <input
                  type="search"
                  value={query}
                  placeholder="Naam, omschrijving of tag"
                  onInput={(event) => setQuery(event.currentTarget.value)}
                />
              </label>
              {tags.length > 0 ? <TagPicker tags={tags} selected={selected} onToggle={toggleTag} /> : null}
              <p class="app-count">{countLabel(visible.length, apps.length)}</p>
              <div class="view-switch" role="group" aria-label="Weergave">
                <button
                  type="button"
                  class="view-toggle"
                  aria-pressed={view === 'cards'}
                  aria-label="Kaarten"
                  onClick={() => chooseView('cards')}
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <rect x="2.25" y="2.25" width="11.5" height="11.5" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6" />
                  </svg>
                </button>
                <button
                  type="button"
                  class="view-toggle"
                  aria-pressed={view === 'list'}
                  aria-label="Lijst"
                  onClick={() => chooseView('list')}
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M2 3.5h12M2 8h12M2 12.5h12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
                  </svg>
                </button>
              </div>
            </div>
            {visible.length === 0 ? (
              <p>Geen apps gevonden.</p>
            ) : view === 'cards' ? (
              <ul class="cards">
                {visible.map((app) => (
                  <li class="card" key={app.slug}>
                    <div class="card-top">
                      <h2>{app.title}</h2>
                      {app.version ? <p class="version">Versie {app.version}</p> : null}
                    </div>
                    <p>{app.description}</p>
                    <div class="card-bottom">
                      <AppActions app={app} />
                      <AppTags app={app} selected={selected} onToggle={toggleTag} />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <ul class="app-list">
                {visible.map((app) => (
                  <li key={app.slug}>
                    <div class="list-main">
                      <div class="card-top">
                        <h2>{app.title}</h2>
                        <div class="list-meta">
                          <AppTags app={app} selected={selected} onToggle={toggleTag} />
                          {app.version ? <p class="version">Versie {app.version}</p> : null}
                        </div>
                      </div>
                      <p>{app.description}</p>
                    </div>
                    <AppActions app={app} />
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
      <div id="panel-why" class="tab-panel" role="tabpanel" aria-labelledby="tab-why" hidden={tab !== 'why'}>
        <section class="panel why">
          <h2>Een zakmes voor ambtenaren</h2>
          <p>
            Een scout draagt een zakmes: een klein gereedschap met een paar onderdelen, dat je overal mee naartoe neemt.
            Deze pagina is dat mes, maar dan voor ambtenaren. Een set kleine apps die je zelf ophaalt en op je eigen
            computer opent.
          </p>
          <p>
            Je bent zelf verantwoordelijk voor het gebruik. Kijk of een app past bij je werk, bij de regels van je
            organisatie, en bij de gegevens die je erin stopt. De apps draaien op jouw apparaat. Wat je ermee doet,
            kies je zelf.
          </p>
        </section>
      </div>
      <div id="panel-about" class="tab-panel" role="tabpanel" aria-labelledby="tab-about" hidden={tab !== 'about'}>
        <section class="panel about">
          <h2>Over deze pagina</h2>
          <p>
            Appstore voor ambtenaren is een verzameling kleine apps die offline werken. Haal een app op als één
            HTML-bestand en open het op je computer. Er is geen installatie nodig, en het bestand heeft daarna geen
            internetverbinding nodig.
          </p>
          <p>
            Open de lijst met tags, zoek een tag en kies er een of meer. Meerdere tags tegelijk laten de apps zien
            die ze allemaal hebben.
          </p>
        </section>
      </div>
      <div id="panel-security" class="tab-panel" role="tabpanel" aria-labelledby="tab-security" hidden={tab !== 'security'}>
        <section class="panel security">
          <h2>Controleren of een bestand klopt</h2>
          <p>
            Elke app is één HTML-bestand. Op de gepubliceerde pagina staat bij elke app een SHA-256-code. Dat is een
            vingerafdruk van dat bestand. Is de code van het bestand op je computer dezelfde als hier, dan is het
            hetzelfde bestand als op deze pagina.
          </p>
          <p>
            In de zip zit naast elke app een klein tekstbestand met die code. Open de map apps en controleer een
            bestand met <code>shasum -a 256 -c naam.html.sha256</code>.
          </p>
          {apps.some((app) => app.hash) ? (
            <ul class="digests">
              {apps
                .filter((app) => app.hash)
                .map((app) => (
                  <li key={app.slug}>
                    <span>{app.title}</span>
                    <code>{app.hash}</code>
                  </li>
                ))}
            </ul>
          ) : (
            <p>De codes staan hier na het publiceren van de pagina.</p>
          )}
        </section>
      </div>
      <div id="panel-idea" class="tab-panel" role="tabpanel" aria-labelledby="tab-idea" hidden={tab !== 'idea'}>
        <IdeaForm repo={site.github} />
      </div>
    </main>
  )
}

type StoreApp = (typeof apps)[number]

function countLabel(shown: number, total: number) {
  const totalText = total === 1 ? '1 app' : `${total} apps`
  if (shown === total) return totalText
  return `${shown} van ${totalText}`
}

function AppActions({ app }: { app: StoreApp }) {
  const href = import.meta.env.DEV ? `/apps/${app.slug}/` : `./apps/${app.slug}.html`
  return (
    <p class="actions app-actions">
      <a class="button" href={href} aria-label={`Openen ${app.title}`}>
        Openen
      </a>
      {import.meta.env.DEV ? null : (
        <a class="button secondary" href={href} download={`${app.slug}.html`} aria-label={`Downloaden ${app.title}`}>
          Downloaden
        </a>
      )}
    </p>
  )
}

function AppTags({
  app,
  selected,
  onToggle,
}: {
  app: StoreApp
  selected: string[]
  onToggle: (tag: string) => void
}) {
  if (app.tags.length === 0) return null
  return (
    <p class="card-tags">
      {app.tags.map((tag) => (
        <button key={tag} type="button" class="tag" aria-pressed={selected.includes(tag)} onClick={() => onToggle(tag)}>
          {tag}
        </button>
      ))}
    </p>
  )
}

function TagPicker({
  tags,
  selected,
  onToggle,
}: {
  tags: string[]
  selected: string[]
  onToggle: (tag: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState('')
  const root = useRef<HTMLDivElement>(null)
  const needle = filter.trim().toLowerCase()
  const matches = needle ? tags.filter((tag) => tag.toLowerCase().includes(needle)) : tags
  const summary = selected.length === 0 ? 'Alle tags' : selected.join(', ')

  useEffect(() => {
    if (!open) return
    const frame = requestAnimationFrame(() => root.current?.querySelector('input')?.focus())
    function onPointer(event: MouseEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setOpen(false)
      root.current?.querySelector('button')?.focus()
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div class="tag-picker" ref={root}>
      <span>Tags</span>
      <button
        type="button"
        class="tag-toggle"
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={selected.length === 0 ? 'Tags, alle tags' : `Tags: ${summary}`}
        title={summary}
        onClick={() =>
          setOpen((current) => {
            if (!current) setFilter('')
            return !current
          })
        }
      >
        <span class="tag-summary">{summary}</span>
        <span class="tag-caret" aria-hidden="true" />
      </button>
      {open ? (
        <div class="tag-menu">
          <input
            type="search"
            value={filter}
            placeholder="Zoek een tag"
            aria-label="Zoek een tag"
            onInput={(event) => setFilter(event.currentTarget.value)}
          />
          {matches.length === 0 ? (
            <p class="tag-empty">Geen tags gevonden.</p>
          ) : (
            <ul>
              {matches.map((tag) => (
                <li key={tag}>
                  <label>
                    <input type="checkbox" checked={selected.includes(tag)} onChange={() => onToggle(tag)} />
                    {tag}
                  </label>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  )
}
