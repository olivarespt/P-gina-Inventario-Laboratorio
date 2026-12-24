import { useEffect, useState } from 'react'
import { listar, crear, editar, borrar } from './api'
import { hoy, verFecha } from './estados'

const VACIO = {
  articulo: '',
  cantidad: 1,
  motivo: '',
  periodo: '',
  pedido_por: '',
  prioridad: 'Media',
}

const PRIORIDADES = ['Alta', 'Media', 'Baja']
const COLOR_PRIORIDAD = { Alta: 'rojo', Media: 'azul', Baja: 'gris' }
const FILTROS = ['Todas', 'Pendientes', 'Completadas']

export default function Peticiones() {
  const [peticiones, setPeticiones] = useState([])
  const [form, setForm] = useState(VACIO)
  const [editandoId, setEditandoId] = useState(null)
  const [filtro, setFiltro] = useState('Todas')
  const [busqueda, setBusqueda] = useState('')
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    listar('peticiones')
      .then(setPeticiones)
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

  function reemplazar(guardada) {
    setPeticiones((lista) => lista.map((x) => (x.id === guardada.id ? guardada : x)))
  }

  async function guardar(e) {
    e.preventDefault()
    setError('')
    setGuardando(true)
    try {
      const datos = {
        articulo: form.articulo.trim(),
        cantidad: Number(form.cantidad),
        motivo: form.motivo,
        periodo: form.periodo.trim(),
        pedido_por: form.pedido_por.trim(),
        prioridad: form.prioridad,
      }
      if (editandoId) {
        reemplazar(await editar('peticiones', editandoId, datos))
      } else {
        const guardada = await crear('peticiones', datos)
        setPeticiones((lista) => [...lista, guardada])
      }
      limpiar()
    } catch (e) {
      setError(e.message)
    } finally {
      setGuardando(false)
    }
  }

  async function cambiarCompletada(peticion, fecha) {
    setError('')
    try {
      reemplazar(await editar('peticiones', peticion.id, { completada_el: fecha }))
    } catch (e) {
      setError(e.message)
    }
  }

  async function eliminar(peticion) {
    if (!confirm(`¿Eliminar la petición "${peticion.articulo}"?`)) return
    setError('')
    try {
      await borrar('peticiones', peticion.id)
      setPeticiones((lista) => lista.filter((x) => x.id !== peticion.id))
      if (editandoId === peticion.id) limpiar()
    } catch (e) {
      setError(e.message)
    }
  }

  function empezarEdicion(peticion) {
    setForm(peticion)
    setEditandoId(peticion.id)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const orden = { Alta: 0, Media: 1, Baja: 2 }
  const texto = busqueda.trim().toLowerCase()
  const visibles = peticiones
    .filter((x) => filtro === 'Todas' || (filtro === 'Completadas') === Boolean(x.completada_el))
    .filter((x) =>
      [x.articulo, x.motivo, x.periodo, x.pedido_por].join(' ').toLowerCase().includes(texto),
    )
    // Primero las pendientes, luego por prioridad y lo más nuevo
    .sort((a, b) =>
      Boolean(a.completada_el) - Boolean(b.completada_el) ||
      orden[a.prioridad] - orden[b.prioridad] ||
      b.id - a.id,
    )

  return (
    <section>
      <form className="tarjeta formulario" onSubmit={guardar}>
        <h2>{editandoId ? 'Editar petición' : 'Nueva petición'}</h2>
        <label>Qué se necesita<input name="articulo" value={form.articulo} onChange={cambiar} placeholder="Ej: Kit ESP32 Keystudio" required /></label>
        <label>Cantidad<input name="cantidad" type="number" min="1" value={form.cantidad} onChange={cambiar} required /></label>
        <label>Para cuándo<input name="periodo" value={form.periodo} onChange={cambiar} placeholder="Ej: 2027-1 o 2028" /></label>
        <label>Pedido por<input name="pedido_por" value={form.pedido_por} onChange={cambiar} /></label>
        <label>Prioridad
          <select name="prioridad" value={form.prioridad} onChange={cambiar}>
            {PRIORIDADES.map((x) => <option key={x}>{x}</option>)}
          </select>
        </label>
        <label>Motivo<input name="motivo" value={form.motivo} onChange={cambiar} placeholder="Para qué se usará" /></label>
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
          aria-label="Buscar peticiones"
          placeholder="Buscar por artículo, motivo, período o persona…"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
      </div>

      <div className="prestamos">
        {visibles.map((x) => {
          const estado = x.completada_el
            ? { texto: 'Completada', color: 'verde' }
            : { texto: 'Pendiente', color: 'amarillo' }
          return (
            <article key={x.id} className={`tarjeta prestamo borde-${estado.color}`}>
              <header>
                <h3>{x.articulo}{x.cantidad > 1 && ` × ${x.cantidad}`}</h3>
                <span className={`etiqueta ${estado.color}`}>{estado.texto}</span>
              </header>
              <p><span className={`etiqueta ${COLOR_PRIORIDAD[x.prioridad]}`}>Prioridad {x.prioridad.toLowerCase()}</span></p>
              {x.periodo && <p>Para: <strong>{x.periodo}</strong></p>}
              {x.pedido_por && <p>Pedido por {x.pedido_por}</p>}
              {x.motivo && <p className="detalle">{x.motivo}</p>}
              <p className="detalle">Creada: {verFecha(x.creado.slice(0, 10))}</p>
              {x.completada_el && <p>Completada: {verFecha(x.completada_el)}</p>}
              <div className="acciones">
                {x.completada_el
                  ? <button className="secundario" onClick={() => cambiarCompletada(x, null)}>Deshacer</button>
                  : <button onClick={() => cambiarCompletada(x, hoy())}>Marcar completada</button>}
                <button className="secundario" onClick={() => empezarEdicion(x)}>Editar</button>
                <button className="peligro" onClick={() => eliminar(x)}>Eliminar</button>
              </div>
            </article>
          )
        })}
      </div>
      {cargando && <p>Cargando…</p>}
      {!cargando && !error && visibles.length === 0 && <p>No hay peticiones para mostrar.</p>}
    </section>
  )
}