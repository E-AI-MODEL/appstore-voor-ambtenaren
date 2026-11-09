import { bootstrap } from '@shared/bootstrap'
import meta from './app.json'
import { App } from './App'
import { NumberHelp } from './Help'

bootstrap(<App />, meta, <NumberHelp />)
