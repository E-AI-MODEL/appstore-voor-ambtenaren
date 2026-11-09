import { render } from 'preact'
import type { ComponentChildren } from 'preact'
import type { AppMeta } from './appMeta'
import { AppShell } from './AppShell'

export function bootstrap(view: ComponentChildren, meta: AppMeta, help?: ComponentChildren) {
  const root = document.getElementById('app')
  if (!root) throw new Error('Missing #app')
  render(
    <AppShell meta={meta} help={help}>
      {view}
    </AppShell>,
    root,
  )
}
