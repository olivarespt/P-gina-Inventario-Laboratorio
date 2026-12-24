import { useEffect, useState } from 'react'
import Inventario from './Inventario'
import Prestamos from './Prestamos'
import Peticiones from './Peticiones'
import { hayClave, cambiarClave, listar } from './api'

const PESTANAS = { Inventario, Préstamos: Prestamos, Peticiones }

function Entrada({ alEntrar }) {
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [revisando, setRevisando] = useState(false)

  async function entrar(e) {
    e.preventDefault()
    setError('')
    setRevisando(true)
    cambiarClave(clave)
    try {
      await listar('peticiones')
      alEntrar()
    } catch (e) {
      setError(e.message)
    } finally {
      setRevisando(false)
    }
  }

  return (
    <form className="tarjeta entrada" onSubmit={entrar}>
      <h2>Ingrese la contraseña</h2>
      <input
        type="password"
        aria-label="Contraseña"
        value={clave}
        onChange={(e) => setClave(e.target.value)}
        autoFocus
        required
      />
      <button type="submit" disabled={revisando}>{revisando ? 'Revisando…' : 'Entrar'}</button>
      {error && <p className="error" role="alert">{error}</p>}
    </form>
  )
}

export default function App() {
  const [dentro, setDentro] = useState(hayClave)
  const [actual, setActual] = useState('Inventario')
  const Seccion = PESTANAS[actual]

  // Si el backend rechaza la contraseña, vuelve a pedirla
  useEffect(() => {
    const echar = () => setDentro(false)
    window.addEventListener('sin-clave', echar)
    return () => window.removeEventListener('sin-clave', echar)
  }, [])

  function salir() {
    cambiarClave('')
    setDentro(false)
  }

  return (
    <main>
      <header className={dentro ? 'cabecera' : 'cabecera centrada'}>
        <h1>Inventario del laboratorio</h1>
        {dentro && <button className="secundario" onClick={salir}>Salir</button>}
      </header>

      {!dentro && <Entrada alEntrar={() => setDentro(true)} />}

      {dentro && (
        <>
          <nav className="pestanas">
            {Object.keys(PESTANAS).map((nombre) => (
              <button
                key={nombre}
                className={nombre === actual ? 'activa' : ''}
                aria-current={nombre === actual ? 'page' : undefined}
                onClick={() => setActual(nombre)}
              >
                {nombre}
              </button>
            ))}
          </nav>
          <Seccion />
        </>
      )}
    </main>
  )
}