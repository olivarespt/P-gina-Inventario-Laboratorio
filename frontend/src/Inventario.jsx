import { useEffect, useState } from 'react'
import { listar, crear, editar, borrar } from './api'
import { disponibilidad } from './estados'

const VACIO = {
  nombre: '',
  categoria: '',
  marca_modelo: '',
  numero_activo: '',
  cantidad: 1,
  ubicacion: '',
  estado: 'Sin revisar',
  observaciones: '',
}

const CAMPOS = [
  ['nombre', 'Nombre'],
  ['categoria', 'Categoría'],
  ['marca_modelo', 'Marca / modelo'],
  ['numero_activo', 'N° de activo'],
  ['cantidad', 'Cantidad'],
  ['ubicacion', 'Ubicación'],
  ['estado', 'Estado'],
  ['observaciones', 'Observaciones'],
]

const ESTADOS = ['Sin revisar', 'Operativo', 'En reparación', 'Dañado', 'De baja']

export default function Inventario() {
  const [equipos, setEquipos] = useState([])
  const [prestamos, setPrestamos] = useState([])
  const [form, setForm] = useState(VACIO)
  const [editandoId, setEditandoId] = useState(null)
  const [busqueda, setBusqueda] = useState('')
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([listar('equipos'), listar('prestamos')])
      .then(([listaEquipos, listaPrestamos]) => {
        setEquipos(listaEquipos)
        setPrestamos(listaPrestamos)
      })
      .catch((e) => setError(e.message))
      .finally(() => setCargando(false))
  }, [])

  function cambiar(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  function limpiar() {
    setForm(VACIO)
    setEditandoId(null)
  }

  async function guardar(e) {
    e.preventDefault()
    setError('')
    setGuardando(true)
    try {
      const datos = { ...form, cantidad: Number(form.cantidad) }
      if (editandoId) {
        const guardado = await editar('equipos', editandoId, datos)
        setEquipos((lista) => lista.map((x) => (x.id === guardado.id ? guardado : x)))
      } else {
        const guardado = await crear('equipos', datos)
        setEquipos((lista) => [...lista, guardado])
      }
      limpiar()
    } catch (e) {
      setError(e.message)
    } finally {
      setGuardando(false)
    }
  }

  async function eliminar(equipo) {
    if (!confirm(`¿Eliminar "${equipo.nombre}" del inventario?`)) return
    setError('')
    try {
      await borrar('equipos', equipo.id)
      setEquipos((lista) => lista.filter((x) => x.id !== equipo.id))
      if (editandoId === equipo.id) limpiar()
    } catch (e) {
      setError(e.message)
    }
  }

  function empezarEdicion(equipo) {
    setForm(equipo)
    setEditandoId(equipo.id)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function entrada(campo) {
    const props = { name: campo, value: form[campo], onChange: cambiar }
    if (campo === 'estado') {
      return <select {...props}>{ESTADOS.map((x) => <option key={x}>{x}</option>)}</select>
    }
    if (campo === 'cantidad') return <input {...props} type="number" min="0" required />
    return <input {...props} required={campo === 'nombre'} />
  }

  const texto = busqueda.trim().toLowerCase()
  const visibles = equipos.filter((x) =>
    [...CAMPOS.map(([campo]) => x[campo]), disponibilidad(x, prestamos).texto]
      .some((valor) => String(valor).toLowerCase().includes(texto)),
  )

  return (
    <section>
      <form className="tarjeta formulario" onSubmit={guardar}>
        <h2>{editandoId ? 'Editar equipo' : 'Agregar equipo'}</h2>
        {CAMPOS.map(([campo, titulo]) => (
          <label key={campo}>{titulo}{entrada(campo)}</label>
        ))}
        <div className="acciones">
          <button type="submit" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
          {editandoId && <button type="button" className="secundario" onClick={limpiar}>Cancelar</button>}
        </div>
      </form>

      {error && <p className="error" role="alert">{error}</p>}

      <input
        className="buscador"
        type="search"
        aria-label="Buscar en el inventario"
        placeholder="Buscar por nombre, N° de activo, ubicación…"
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
      />

      <div className="tarjeta tabla">
        <table>
          <thead>
            <tr>
              {CAMPOS.map(([campo, titulo]) => <th key={campo}>{titulo}</th>)}
              <th>Disponibilidad</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {visibles.map((x) => {
              const uso = disponibilidad(x, prestamos)
              return (
                <tr key={x.id}>
                  {CAMPOS.map(([campo]) => <td key={campo}>{x[campo]}</td>)}
                  <td><span className={`etiqueta ${uso.color}`}>{uso.texto}</span></td>
                  <td className="acciones">
                    <button className="secundario" onClick={() => empezarEdicion(x)}>Editar</button>
                    <button className="peligro" onClick={() => eliminar(x)}>Eliminar</button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {cargando && <p>Cargando…</p>}
        {!cargando && !error && visibles.length === 0 && <p>No hay equipos para mostrar.</p>}
      </div>
    </section>
  )
}