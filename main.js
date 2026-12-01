const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const db = require('./db');

// ==========================================================
// ERRORES
// Todo error que llega al renderer pasa por convertirError.
// - ErrorUsuario: mensaje pensado para el usuario, se muestra tal cual.
// - Error de SQLite conocido: se traduce a un mensaje claro.
// - Cualquier otro: se registra en la consola del proceso principal
//   y el usuario recibe un mensaje genérico.
// ==========================================================

class ErrorUsuario extends Error {}

const validar = (condicion, mensaje) => {
  if (!condicion) {
    throw new ErrorUsuario(mensaje);
  }
};

const MENSAJES_BASE = {
  SQLITE_CONSTRAINT_UNIQUE: 'Ya existe un encargado con ese teléfono.',
  SQLITE_CONSTRAINT_FOREIGNKEY: 'El encargado seleccionado ya no existe. Recarga la lista.',
  SQLITE_CONSTRAINT_CHECK: 'Algún dato no cumple las reglas de la base.',
  SQLITE_CONSTRAINT_NOTNULL: 'Falta un dato obligatorio.',
  SQLITE_BUSY: 'La base de datos está ocupada. Intenta de nuevo.',
};

const convertirError = (error, canal, mensajeGenerico) => {
  if (error instanceof ErrorUsuario) {
    return error;
  }

  const mensajeBase = error && MENSAJES_BASE[error.code];
  if (mensajeBase) {
    return new ErrorUsuario(mensajeBase);
  }

  console.error(`[${canal}] Error no esperado:`, error);
  return new ErrorUsuario(mensajeGenerico);
};

// Registra un canal IPC. Todo lo que ocurra dentro de "fn"
// (validación incluida) pasa por convertirError.
const registrar = (canal, fn, mensajeGenerico) => {
  ipcMain.handle(canal, (_evento, ...args) => {
    try {
      return fn(...args);
    } catch (error) {
      throw convertirError(error, canal, mensajeGenerico);
    }
  });
};

// ==========================================================
// VALIDACIONES
// El renderer ya valida, pero los mensajes que llegan por IPC
// pueden venir manipulados. Se revisan de nuevo aquí.
// ==========================================================

const esTexto = (valor, min, max) =>
  typeof valor === 'string' && valor.trim().length >= min && valor.trim().length <= max;

const esId = (valor) => Number.isInteger(valor) && valor > 0;

const esTelefono = (valor) =>
  typeof valor === 'string' && /^\d{10}$/.test(valor.replace(/\s/g, ''));

const esFecha = (valor) => {
  if (typeof valor !== 'string') return false;
  const partes = valor.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!partes) return false;
  const mes = Number(partes[2]);
  const dia = Number(partes[3]);
  return mes >= 1 && mes <= 12 && dia >= 1 && dia <= 31;
};

const esCantidad = (valor) =>
  typeof valor === 'number' && Number.isFinite(valor) && valor > 0;

const normalizarEncargado = (datos) => {
  validar(datos && esTexto(datos.nombre, 3, 100), 'Nombre de encargado inválido.');
  validar(datos && esTelefono(datos.telefono), 'Teléfono inválido (debe tener 10 dígitos).');
  return {
    nombre: datos.nombre.trim(),
    telefono: datos.telefono.replace(/\s/g, ''),
  };
};

// Para actualizar un centro existente (ya trae encargado_id).
const normalizarCentro = (datos) => {
  validar(datos && esTexto(datos.nombre, 3, 100), 'Nombre de centro inválido.');
  validar(datos && esTexto(datos.domicilio, 5, 200), 'Domicilio inválido.');
  validar(datos && esId(datos.encargado_id), 'Encargado inválido.');
  return {
    nombre: datos.nombre.trim(),
    domicilio: datos.domicilio.trim(),
    encargado_id: datos.encargado_id,
  };
};

// Para modificar el centro y su encargado en una sola operación.
const normalizarModificar = (datos) => {
  validar(datos && esId(datos.id), 'Centro no válido.');
  validar(datos && esTexto(datos.nombre, 3, 100), 'Nombre de centro inválido.');
  validar(datos && esTexto(datos.domicilio, 5, 200), 'Domicilio inválido.');
  validar(datos && datos.encargado && esId(datos.encargado.id), 'Encargado no válido.');
  validar(esTexto(datos.encargado.nombre, 3, 100), 'Nombre de encargado inválido.');
  validar(esTelefono(datos.encargado.telefono), 'Teléfono inválido (debe tener 10 dígitos).');
  return {
    id: datos.id,
    nombre: datos.nombre.trim(),
    domicilio: datos.domicilio.trim(),
    encargado: {
      id: datos.encargado.id,
      nombre: datos.encargado.nombre.trim(),
      telefono: datos.encargado.telefono.replace(/\s/g, ''),
    },
  };
};

// Para el alta: encargado existente (encargado_id) o nuevo (encargado), no ambos.
const normalizarAlta = (datos) => {
  validar(datos && esTexto(datos.nombre, 3, 100), 'Nombre de centro inválido.');
  validar(datos && esTexto(datos.domicilio, 5, 200), 'Domicilio inválido.');

  const esExistente = Boolean(datos && datos.encargado_id);
  const esNuevo = Boolean(datos && datos.encargado);
  validar(esExistente !== esNuevo, 'Debes elegir un encargado existente o capturar uno nuevo.');

  const base = {
    nombre: datos.nombre.trim(),
    domicilio: datos.domicilio.trim(),
  };

  if (esExistente) {
    validar(esId(datos.encargado_id), 'Encargado inválido.');
    return { ...base, encargado_id: datos.encargado_id };
  }

  validar(esTexto(datos.encargado.nombre, 3, 100), 'Nombre de encargado inválido.');
  validar(esTelefono(datos.encargado.telefono), 'Teléfono inválido (debe tener 10 dígitos).');
  return {
    ...base,
    encargado: {
      nombre: datos.encargado.nombre.trim(),
      telefono: datos.encargado.telefono.replace(/\s/g, ''),
    },
  };
};

const normalizarEntrega = (datos) => {
  validar(datos && esFecha(datos.fecha), 'Fecha inválida (formato AAAA-MM-DD).');
  validar(datos && esCantidad(datos.cantidad_kg), 'La cantidad debe ser mayor a 0.');
  validar(datos && esId(datos.centro_id), 'Centro inválido.');
  return {
    fecha: datos.fecha,
    cantidad_kg: datos.cantidad_kg,
    centro_id: datos.centro_id,
  };
};

// ==========================================================
// HANDLERS IPC
// Los nombres de canal deben coincidir con preload.js.
// ==========================================================

const registrarHandlers = () => {

  // ----- Encargados -----
  registrar('encargados:listar',
    () => db.listarEncargados(),
    'No se pudieron cargar los encargados.');

  registrar('encargados:crear',
    (datos) => db.crearEncargado(normalizarEncargado(datos)),
    'No se pudo guardar el encargado.');

  registrar('encargados:actualizar',
    (id, datos) => {
      validar(esId(id), 'Encargado no válido.');
      return db.actualizarEncargado(id, normalizarEncargado(datos));
    },
    'No se pudo actualizar el encargado.');

  // ----- Centros -----
  // listar y buscar devuelven solo los activos (activo = 1).
  registrar('centros:listar',
    () => db.listarCentros(),
    'No se pudieron cargar los centros.');

  registrar('centros:buscar',
    (texto) => {
      validar(typeof texto === 'string', 'Texto de búsqueda inválido.');
      validar(texto.trim().length <= 100, 'La búsqueda no puede tener más de 100 caracteres.');
      return db.buscarCentros(texto.trim());
    },
    'No se pudo realizar la búsqueda.');

  // Si el encargado es nuevo, db.altaCentro inserta encargado y centro
  // en una sola transacción: si algo falla, no queda un encargado sin centro.
  registrar('centros:alta',
    (datos) => db.altaCentro(normalizarAlta(datos)),
    'No se pudo guardar el centro.');

  // Modifica centro y encargado en una sola transacción: o se guardan
  // los dos cambios, o ninguno.
  registrar('centros:modificar',
    (datos) => db.modificarCentro(normalizarModificar(datos)),
    'No se pudieron guardar los cambios.');

  registrar('centros:actualizar',
    (id, datos) => {
      validar(esId(id), 'Centro no válido.');
      return db.actualizarCentro(id, normalizarCentro(datos));
    },
    'No se pudo actualizar el centro.');

  // Borrado lógico: db.darDeBajaCentro hace UPDATE centros SET activo = 0.
  registrar('centros:baja',
    (id) => {
      validar(esId(id), 'Centro no válido.');
      return db.darDeBajaCentro(id);
    },
    'No se pudo dar de baja el centro.');

  // ----- Entregas -----
  registrar('entregas:listar',
    (centroId) => {
      validar(esId(centroId), 'Centro no válido.');
      return db.listarEntregas(centroId);
    },
    'No se pudo cargar el historial.');

  registrar('entregas:crear',
    (datos) => db.crearEntrega(normalizarEntrega(datos)),
    'No se pudo guardar la entrega.');

  registrar('entregas:actualizar',
    (id, datos) => {
      validar(esId(id), 'Entrega no válida.');
      return db.actualizarEntrega(id, normalizarEntrega(datos));
    },
    'No se pudo actualizar la entrega.');

  registrar('entregas:total',
    (centroId) => {
      validar(esId(centroId), 'Centro no válido.');
      return db.totalEntregas(centroId);
    },
    'No se pudo calcular el total.');
};

// ==========================================================
// VENTANA
// ==========================================================

const crearVentana = () => {
  const ventana = new BrowserWindow({
    width: 1000,
    height: 650,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  ventana.loadFile('index.html');

  // Descomenta la siguiente línea si quieres abrir las herramientas de desarrollo
  // ventana.webContents.openDevTools();
};

// ==========================================================
// CICLO DE VIDA
// Orden: abrir la base -> registrar handlers -> crear la ventana.
// ==========================================================

app.whenReady().then(() => {
  try {
    db.open(app.getPath('userData'));
  } catch (error) {
    console.error('No se pudo abrir la base de datos:', error);
    dialog.showErrorBox(
      'Vamos Guerreros Administrador',
      'No se pudo abrir la base de datos. Cierra otras copias de la app e intenta de nuevo.'
    );
    app.quit();
    return;
  }

  registrarHandlers();
  crearVentana();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      crearVentana();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('will-quit', () => {
  db.cerrar();
});
