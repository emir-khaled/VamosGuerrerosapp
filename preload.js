const { contextBridge, ipcRenderer } = require('electron');

// Electron agrega un prefijo técnico a los errores de IPC
// ("Error invoking remote method 'canal': Error: ..."). Aquí se quita,
// para que el usuario vea solo el mensaje.
const invocar = async (canal, ...args) => {
  try {
    return await ipcRenderer.invoke(canal, ...args);
  } catch (error) {
    const mensaje = (error.message || '')
      .replace(/^Error invoking remote method '[^']+': (Error: )?/, '');
    throw new Error(mensaje || 'Ocurrió un problema inesperado.');
  }
};

contextBridge.exposeInMainWorld('api', {
  // Encargados (un encargado tiene un solo teléfono, único en la base)
  listarEncargados: () => invocar('encargados:listar'),
  crearEncargado: (datos) => invocar('encargados:crear', datos),
  actualizarEncargado: (id, datos) => invocar('encargados:actualizar', id, datos),

  // Centros
  listarCentros: () => invocar('centros:listar'),
  buscarCentros: (texto) => invocar('centros:buscar', texto),
  altaCentro: (datos) => invocar('centros:alta', datos),
  modificarCentro: (datos) => invocar('centros:modificar', datos), // centro y encargado en una transacción
  darDeBajaCentro: (id) => invocar('centros:baja', id), // Soft delete: activo = 0

  // Entregas
  listarEntregas: (centroId) => invocar('entregas:listar', centroId),
  crearEntrega: (datos) => invocar('entregas:crear', datos),
  actualizarEntrega: (id, datos) => invocar('entregas:actualizar', id, datos),
  totalEntregas: (centroId) => invocar('entregas:total', centroId),
});
