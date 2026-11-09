import { bootstrap } from '@shared/bootstrap'
import meta from './app.json'
import { App } from './App'
import { CompareHelp } from './Help'

bootstrap(<App />, meta, <CompareHelp />)
