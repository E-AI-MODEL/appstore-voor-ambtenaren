import { render } from 'preact'
import { App } from './App'
import '../src/base.css'
import './store.css'

const root = document.getElementById('app')
if (!root) throw new Error('Missing #app')
render(<App />, root)
