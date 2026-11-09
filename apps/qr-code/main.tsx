import { bootstrap } from '@shared/bootstrap'
import meta from './app.json'
import { App } from './App'
import { QrHelp } from './Help'

bootstrap(<App />, meta, <QrHelp />)
