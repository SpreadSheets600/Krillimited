import '@fontsource/jersey-10'
import './style.css'
import { render } from 'preact'
import { scene } from './scene.js'
import { paintFrames } from './Pixel.jsx'
import { App } from './App.jsx'

paintFrames()
scene.start(document.getElementById('sea'))
render(<App />, document.getElementById('app'))
