async function pedir(ruta, metodo = 'GET', datos) {
  const respuesta = await fetch(`/api/${ruta}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    body: datos ? JSON.stringify(datos) : undefined,
  })
  const resultado = await respuesta.json().catch(() => null)
  if (!respuesta.ok) {
    throw new Error(resultado?.error ?? 'No hay conexión con el backend')
  }
  return resultado
}

export const listar = (recurso) => pedir(recurso)
export const crear = (recurso, datos) => pedir(recurso, 'POST', datos)
export const editar = (recurso, id, datos) => pedir(`${recurso}/${id}`, 'PUT', datos)
export const borrar = (recurso, id) => pedir(`${recurso}/${id}`, 'DELETE')