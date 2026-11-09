import builtOn from 'virtual:built'
import site from '../site.json'
import './base.css'

export function StoreFooter({ version }: { version?: string }) {
  return (
    <footer>
      <p>
        <a href={site.url}>{site.name}</a>
        {version ? ` · Versie ${version} - Gebouwd op ${builtOn}` : null}
      </p>
    </footer>
  )
}
