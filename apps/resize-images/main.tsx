import { bootstrap } from '@shared/bootstrap'
import meta from './app.json'
import { App } from './App'
import { ResizeHelp } from './Help'

bootstrap(<App />, meta, <ResizeHelp />)
