// Standalone entry for the hosted preview: the same game, without the Next.js shell
// (no server, no router), so it runs from any address as plain files.
import { createRoot } from 'react-dom/client'
import '../src/app/globals.css'
import Game from '../src/game/Game'

createRoot(document.getElementById('root')!).render(<Game />)
