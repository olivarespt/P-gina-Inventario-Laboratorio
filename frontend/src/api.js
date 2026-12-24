// En tu computador usa el backend local; publicado, usa el de Supabase
const API = import.meta.env.VITE_API_URL ?? '/api'
const GUARDADA = 'clave-lab'

// La contraseña se recuerda en este navegador para no pedirla cada vez
function leerGuardada() {
  try {
    return localStorage.getItem(GUARDADA) ?? ''
  } catch {
    return ''
  }
}

let clave = leerGuardada()

export const hayClave = () => Boolean(clave)

export function cambiarClave(nueva) {
  clave = nueva
  try {
    if (nueva) localStorage.setItem(GUARDADA, nueva)
    else localStorage.removeItem(GUARDADA)
  } catch {
    // Si el navegador no deja guardar, se pide de nuevo al recargar
  }
}

async function pedir(ruta, metodo = 'GET', datos) {
    const respuesta = await fetch(`${API}/${ruta}`, {
    method: metodo,
    headers: {
      'Content-Type': 'application/json',
      'x-clave': encodeURIComponent(clave),
    },
    body: datos ? JSON.stringify(datos) : undefined,
  })
  const resultado = await respuesta.json().catch(() => null)
  if (respuesta.status === 401) {
    // Contraseña mala o cambiada: vuelve a la pantalla de entrada
    cambiarClave('')
    window.dispatchEvent(new Event('sin-clave'))
  }
  if (!respuesta.ok) {
    throw new Error(resultado?.error ?? 'No hay conexión con el backend')
  }
  return resultado
}

export const listar = (recurso) => pedir(recurso)
export const crear = (recurso, datos) => pedir(recurso, 'POST', datos)
export const editar = (recurso, id, datos) => pedir(`${recurso}/${id}`, 'PUT', datos)
export const borrar = (recurso, id) => pedir(`${recurso}/${id}`, 'DELETE')