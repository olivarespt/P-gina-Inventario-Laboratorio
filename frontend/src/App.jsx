import { useState } from 'react'
import Inventario from './Inventario'
import Prestamos from './Prestamos'
import Peticiones from './Peticiones'
const PESTANAS = { Inventario, Préstamos: Prestamos, Peticiones }

export default function App() {
  const [actual, setActual] = useState('Inventario')
  const Seccion = PESTANAS[actual]

  return (
    <main>
      <h1>Inventario del laboratorio</h1>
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
    </main>
  )
}