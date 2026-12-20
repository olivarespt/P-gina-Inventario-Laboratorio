// Fecha de hoy como "2026-12-18"
export const hoy = () => new Date().toLocaleDateString('sv-SE')

// "2026-12-18" -> "18-12-2026"
export const verFecha = (fecha) => (fecha ? fecha.split('-').reverse().join('-') : 'Sin fecha')

export function estadoPrestamo(prestamo) {
  if (prestamo.devuelto_el) return { texto: 'Devuelto', color: 'verde' }
  if (prestamo.devolver_el && prestamo.devolver_el < hoy()) return { texto: 'Atrasado', color: 'rojo' }
  return { texto: 'No devuelto', color: 'amarillo' }
}

export function disponibilidad(equipo, prestamos) {
  const activos = prestamos.filter((p) => p.equipo_id === equipo.id && !p.devuelto_el)
  const prestadas = activos.reduce((suma, p) => suma + p.cantidad, 0)
  const quedan = Math.max(equipo.cantidad - prestadas, 0)
  if (activos.length === 0) return { quedan, texto: 'Disponible', color: 'verde' }

  const personas = [...new Set(activos.map((p) => p.persona))].join(', ')
  if (quedan === 0) return { quedan, texto: `En uso por ${personas}`, color: 'amarillo' }
  return { quedan, texto: `Quedan ${quedan} de ${equipo.cantidad} · En uso por ${personas}`, color: 'azul' }
}