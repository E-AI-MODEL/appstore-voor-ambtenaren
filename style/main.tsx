import { render } from 'preact'
import { StyleGuide } from './StyleGuide'

const root = document.getElementById('app')
if (!root) throw new Error('Missing #app')
render(<StyleGuide />, root)
