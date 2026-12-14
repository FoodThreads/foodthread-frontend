import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'

type Status = 'loading' | 'ready' | 'error'

function App() {
  const [status, setStatus] = useState<Status>('loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 15000)
    let active = true
    async function checkStatus() {
      try {
        const response = await fetch('/api/status', { signal: controller.signal, cache: 'no-store' })
        if (!response.ok) throw new Error('Respuesta HTTP incorrecta')
        const data: unknown = await response.json()
        if (typeof data !== 'object' || data === null || !('fabric' in data) || data.fabric !== 'ready') {
          throw new Error('Respuesta inesperada')
        }
        if (active) setStatus('ready')
      } catch {
        if (active) setStatus('error')
      } finally {
        window.clearTimeout(timeout)
      }
    }
    void checkStatus()
    return () => { active = false; window.clearTimeout(timeout); controller.abort() }
  }, [attempt])

  return (
    <main>
      <header><a className="brand" href="/">FoodThread<span>Del origen a la confianza</span></a><span className="environment">Entorno de desarrollo</span></header>
      <section className="intro" aria-labelledby="title">
        <p className="eyebrow">TRAZABILIDAD ALIMENTARIA</p>
        <h1 id="title">Cada alimento<br />tiene una historia.</h1>
        <p>Conectamos la cadena alimentaria con información verificable. El primer paso es comprobar que nuestra red está lista.</p>
      </section>
      <section className={`status-card ${status}`} aria-labelledby="status-title" aria-busy={status === 'loading'}>
        <p className="eyebrow">ESTADO DEL SISTEMA</p>
        <div role="status" aria-live="polite" aria-atomic="true">
          <h2 id="status-title"><span className="dot" aria-hidden="true" />{status === 'loading' ? 'Comprobando la conexión…' : status === 'ready' ? 'La red está lista' : 'No se pudo verificar la conexión'}</h2>
          <p>{status === 'loading' ? 'Estamos consultando el servicio de trazabilidad.' : status === 'ready' ? 'FoodThread se ha conectado con Hyperledger Fabric a través de su API.' : 'El servicio no está disponible o ha devuelto una respuesta inesperada. Vuelve a intentarlo en unos instantes.'}</p>
        </div>
        {status === 'error' && <button onClick={() => { setStatus('loading'); setAttempt(value => value + 1) }}>Reintentar conexión</button>}
      </section>
      <footer>FoodThread · Transparencia en cada paso</footer>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
