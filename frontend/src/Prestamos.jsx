import { useEffect, useState } from 'react'
import { listar, crear, editar, borrar } from './api'
import { hoy, verFecha, estadoPrestamo, disponibilidad } from './estados'

const formVacio = () => ({
  equipo_id: '',
  cantidad: 1,
  persona: '',
  correo: '',
  prestado_el: hoy(),
  devolver_el: '',
  observaciones: '',
})

const FILTROS = ['Todos', 'No devueltos', 'Devueltos']

export default function Prestamos() {
  const [equipos, setEquipos] = useState([])
  const [prestamos, setPrestamos] = useState([])
  const [form, setForm] = useState(formVacio)
  const [editandoId, setEditandoId] = useState(null)
  const [filtro, setFiltro] = useState('Todos')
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

  const categorias = [...new Set(equipos.map((x) => x.categoria))]
  const elegido = equipos.find((x) => x.id === Number(form.equipo_id))
  const maximo = elegido ? disponibilidad(elegido, prestamos).quedan : undefined

  function cambiar(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  function limpiar() {
    setForm(formVacio())
    setEditandoId(null)
  }

  function reemplazar(guardado) {
    setPrestamos((lista) => lista.map((p) => (p.id === guardado.id ? guardado : p)))
  }

  async function guardar(e) {
    e.preventDefault()
    setError('')
    setGuardando(true)
    try {
      const datos = {
        persona: form.persona.trim(),
        correo: form.correo.trim(),
        prestado_el: form.prestado_el,
        devolver_el: form.devolver_el || null,
        observaciones: form.observaciones,
      }
      if (editandoId) {
        reemplazar(await editar('prestamos', editandoId, datos))
      } else {
        const guardado = await crear('prestamos', {
          ...datos,
          equipo_id: Number(form.equipo_id),
          cantidad: Number(form.cantidad),
        })
        setPrestamos((lista) => [...lista, guardado])
      }
      limpiar()
    } catch (e) {
      setError(e.message)
    } finally {
      setGuardando(false)
    }
  }

  async function cambiarDevuelto(prestamo, fecha) {
    setError('')
    try {
      reemplazar(await editar('prestamos', prestamo.id, { devuelto_el: fecha }))
    } catch (e) {
      setError(e.message)
    }
  }

  async function eliminar(prestamo) {
    if (!confirm(`¿Eliminar el préstamo a ${prestamo.persona}? También se borra del historial.`)) return
    setError('')
    try {
      await borrar('prestamos', prestamo.id)
      setPrestamos((lista) => lista.filter((p) => p.id !== prestamo.id))
      if (editandoId === prestamo.id) limpiar()
    } catch (e) {
      setError(e.message)
    }
  }

  function empezarEdicion(prestamo) {
    setForm({ ...prestamo, devolver_el: prestamo.devolver_el ?? '' })
    setEditandoId(prestamo.id)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const texto = busqueda.trim().toLowerCase()
  const visibles = prestamos
    .filter((p) => filtro === 'Todos' || (filtro === 'Devueltos') === Boolean(p.devuelto_el))
    .filter((p) =>
      [p.equipos.nombre, p.equipos.marca_modelo, p.equipos.numero_activo, p.persona, p.correo]
        .join(' ')
        .toLowerCase()
        .includes(texto),
    )
    // Primero lo que falta por devolver y, dentro de eso, lo más nuevo
    .sort((a, b) => Boolean(a.devuelto_el) - Boolean(b.devuelto_el) || b.id - a.id)

  return (
    <section>
      <form className="tarjeta formulario" onSubmit={guardar}>
        <h2>{editandoId ? 'Editar préstamo' : 'Nuevo préstamo'}</h2>
        <label>Equipo
          <select name="equipo_id" value={form.equipo_id} onChange={cambiar} disabled={Boolean(editandoId)} required>
            <option value="">Elige un equipo…</option>
            {categorias.map((categoria) => (
              <optgroup key={categoria} label={categoria || 'Sin categoría'}>
                {equipos.filter((x) => x.categoria === categoria).map((x) => {
                  const { quedan } = disponibilidad(x, prestamos)
                  return (
                    <option key={x.id} value={x.id} disabled={quedan === 0}>
                      {[x.nombre, x.marca_modelo, x.numero_activo].filter(Boolean).join(' · ')} (quedan {quedan})
                    </option>
                  )
                })}
              </optgroup>
            ))}
          </select>
        </label>
        <label>Cantidad
          <input
            name="cantidad" type="number" min="1" max={editandoId ? undefined : maximo}
            value={form.cantidad} onChange={cambiar} disabled={Boolean(editandoId)} required
          />
        </label>
        <label>Persona o laboratorio<input name="persona" value={form.persona} onChange={cambiar} required /></label>
        <label>Correo<input name="correo" type="email" value={form.correo} onChange={cambiar} required /></label>
        <label>Fecha del préstamo<input name="prestado_el" type="date" value={form.prestado_el} onChange={cambiar} required /></label>
        <label>Devolver el<input name="devolver_el" type="date" min={form.prestado_el} value={form.devolver_el} onChange={cambiar} /></label>
        <label>Observaciones<input name="observaciones" value={form.observaciones} onChange={cambiar} /></label>
        <div className="acciones">
          <button type="submit" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
          {editandoId && <button type="button" className="secundario" onClick={limpiar}>Cancelar</button>}
        </div>
      </form>

      {error && <p className="error" role="alert">{error}</p>}

      <div className="filtros">
        {FILTROS.map((x) => (
          <button key={x} className={filtro === x ? '' : 'secundario'} aria-pressed={filtro === x} onClick={() => setFiltro(x)}>{x}</button>
        ))}
        <input
          type="search"
          aria-label="Buscar préstamos"
          placeholder="Buscar por equipo, persona o correo…"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
      </div>

      <div className="prestamos">
        {visibles.map((p) => {
          const estado = estadoPrestamo(p)
          return (
            <article key={p.id} className={`tarjeta prestamo borde-${estado.color}`}>
              <header>
                <h3>{p.equipos.nombre}{p.cantidad > 1 && ` × ${p.cantidad}`}</h3>
                <span className={`etiqueta ${estado.color}`}>{estado.texto}</span>
              </header>
              <p className="detalle">
                {[p.equipos.marca_modelo, p.equipos.numero_activo && `N° activo: ${p.equipos.numero_activo}`].filter(Boolean).join(' · ')}
              </p>
              <p>{p.devuelto_el ? 'Lo usó' : 'En uso por'} <strong>{p.persona}</strong></p>
              <p><a href={`mailto:${p.correo}`}>{p.correo}</a></p>
              <p>Prestado: {verFecha(p.prestado_el)}</p>
              <p>Devolver el: {verFecha(p.devolver_el)}</p>
              {p.devuelto_el && <p>Devuelto: {verFecha(p.devuelto_el)}</p>}
              {p.observaciones && <p className="detalle">{p.observaciones}</p>}
              <div className="acciones">
                {p.devuelto_el
                  ? <button className="secundario" onClick={() => cambiarDevuelto(p, null)}>Deshacer</button>
                  : <button onClick={() => cambiarDevuelto(p, hoy())}>Marcar devuelto</button>}
                <button className="secundario" onClick={() => empezarEdicion(p)}>Editar</button>
                <button className="peligro" onClick={() => eliminar(p)}>Eliminar</button>
              </div>
            </article>
          )
        })}
      </div>
      {cargando && <p>Cargando…</p>}
      {!cargando && !error && visibles.length === 0 && <p>No hay préstamos para mostrar.</p>}
    </section>
  )
}