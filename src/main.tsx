import { StrictMode, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { StatusView } from './StatusView'
import { LotsView } from './LotsView'
import './styles.css'

function App() {
  const [route, setRoute] = useState(window.location.hash || '#/')
  const content = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const navigate = () => setRoute(window.location.hash || '#/')
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  useEffect(() => {
    document.title = `FoodThread · ${route === '#/' ? 'Estado de la red' : 'Lotes de demostración'}`
    const heading = content.current?.querySelector('h1')
    heading?.setAttribute('tabindex', '-1')
    heading?.focus()
  }, [route])
  const isStatus = route === '#/'

  return (
    <main>
      <header><a className="brand" href="#/">FoodThread<span>Del origen a la confianza</span></a><span className="environment">Entorno de desarrollo</span></header>
      <nav className="navigation" aria-label="Navegación principal">
        <a href="#/" aria-current={isStatus ? 'page' : undefined}>Estado de la conexión</a>
        <a href="#/lotes" aria-current={!isStatus ? 'page' : undefined}>Lotes</a>
      </nav>
      <div ref={content}>
        {isStatus ? <StatusView /> : <LotsView key={route} route={route} />}
      </div>
      <footer>FoodThread · Transparencia en cada paso</footer>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
