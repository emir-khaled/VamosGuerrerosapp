// ==========================================================
// DB.JS
// Capa de base de datos (SQLite). Solo la usa el proceso principal.
// main.js valida los datos antes de llamar a estas funciones; aquí
// solo se ejecutan consultas parametrizadas.
// ==========================================================

const path = require('path');
const Database = require('better-sqlite3');

let db = null;

// ----- Apertura y esquema -----

// Abre (o crea) app.db en la carpeta de datos de la app.
// Devuelve la ruta del archivo.
const open = (userDataDir) => {
  const archivo = path.join(userDataDir, 'app.db');

  db = new Database(archivo);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  crearEsquema();
  registrarFunciones();
  sembrarSiVacia();

  return archivo;
};

const crearEsquema = () => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS encargados (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      telefono TEXT NOT NULL UNIQUE
    );

    CREATE TABLE IF NOT EXISTS centros (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      domicilio TEXT NOT NULL,
      activo INTEGER NOT NULL DEFAULT 1,
      encargado_id INTEGER NOT NULL REFERENCES encargados(id)
    );

    CREATE TABLE IF NOT EXISTS entregas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fecha TEXT NOT NULL,
      cantidad_kg REAL NOT NULL CHECK (cantidad_kg > 0),
      centro_id INTEGER NOT NULL REFERENCES centros(id)
    );

    CREATE INDEX IF NOT EXISTS idx_centros_encargado ON centros(encargado_id);
    CREATE INDEX IF NOT EXISTS idx_entregas_centro   ON entregas(centro_id);
  `);
};

// Función propia de SQLite para buscar sin acentos (ver buscarCentros).
// Se registra en cada conexión, porque no se guarda en el archivo.
const registrarFunciones = () => {
  db.function('sin_acentos', (texto) =>
    (texto ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  );
};

// Datos de prueba: solo se insertan si la tabla de encargados está vacía.
const sembrarSiVacia = () => {
  const { n } = db.prepare('SELECT COUNT(*) AS n FROM encargados').get();
  if (n > 0) return;

  db.transaction(() => {
    const insertarEncargado = db.prepare('INSERT INTO encargados (nombre, telefono) VALUES (?, ?)');
    const insertarCentro = db.prepare('INSERT INTO centros (nombre, domicilio, encargado_id) VALUES (?, ?, ?)');
    const insertarEntrega = db.prepare('INSERT INTO entregas (fecha, cantidad_kg, centro_id) VALUES (?, ?, ?)');

    const encargados = [
      ['Carlos Mendoza', '3312345678'],
      ['Ana García', '3323456789'],
      ['Luis Hernández', '3334567890'],
      ['Sofía López', '3345678901'],
      ['Miguel Torres', '3356789012'],
    ].map(([nombre, telefono]) => insertarEncargado.run(nombre, telefono).lastInsertRowid);

    const centros = [
      ['Centro Plaza Norte', 'Av. Patria 1250, Col. Jardines', encargados[0]],
      ['Centro Histórico', 'Calle Hidalgo 420, Col. Centro', encargados[1]],
      ['Centro Parque Tecnológico', 'Av. Universidad 800, Col. Real', encargados[2]],
      ['Centro Estación Metro', 'Calzada Independencia 210, Col. Balcones', encargados[3]],
      ['Centro Las Rosas', 'Av. De los Cerezos 55, Col. Las Rosas', encargados[4]],
    ].map(([nombre, domicilio, encargadoId]) =>
      insertarCentro.run(nombre, domicilio, encargadoId).lastInsertRowid
    );

    [
      ['2026-10-01', 45.5, centros[0]],
      ['2026-10-03', 120.0, centros[1]],
      ['2026-10-05', 85.2, centros[2]],
      ['2026-10-08', 200.0, centros[3]],
      ['2026-10-10', 60.4, centros[4]],
    ].forEach(([fecha, cantidad, centroId]) => insertarEntrega.run(fecha, cantidad, centroId));
  })();
};

const cerrar = () => {
  if (db) {
    db.close();
    db = null;
  }
};

// ----- Encargados -----

const listarEncargados = () =>
  db.prepare('SELECT id, nombre, telefono FROM encargados ORDER BY nombre').all();

const crearEncargado = ({ nombre, telefono }) =>
  Number(db.prepare('INSERT INTO encargados (nombre, telefono) VALUES (?, ?)')
    .run(nombre, telefono).lastInsertRowid);

const actualizarEncargado = (id, { nombre, telefono }) => {
  const info = db.prepare('UPDATE encargados SET nombre = ?, telefono = ? WHERE id = ?')
    .run(nombre, telefono, id);
  if (info.changes === 0) throw new Error('El encargado no existe.');
  return true;
};

// ----- Centros -----

// Solo centros activos. Incluye encargado_id, que necesita el selector de "Modificar datos".
const listarCentros = () =>
  db.prepare(`
    SELECT c.id, c.nombre, c.domicilio, c.encargado_id,
           e.nombre AS encargado_nombre, e.telefono AS encargado_telefono
    FROM centros c
    JOIN encargados e ON e.id = c.encargado_id
    WHERE c.activo = 1
    ORDER BY c.nombre
  `).all();

// Escapa los caracteres con significado especial en LIKE, para que
// "%" y "_" se busquen como texto y no como comodines.
const escaparLike = (texto) => texto.replace(/[\\%_]/g, '\\$&');

// Búsqueda sin acentos: "jose" encuentra "José".
const buscarCentros = (texto) =>
  db.prepare(`
    SELECT c.id, c.nombre, c.domicilio, c.encargado_id,
           e.nombre AS encargado_nombre, e.telefono AS encargado_telefono
    FROM centros c
    JOIN encargados e ON e.id = c.encargado_id
    WHERE c.activo = 1
      AND (sin_acentos(c.nombre) LIKE sin_acentos(@t) ESCAPE '\\'
        OR sin_acentos(c.domicilio) LIKE sin_acentos(@t) ESCAPE '\\'
        OR sin_acentos(e.nombre) LIKE sin_acentos(@t) ESCAPE '\\')
    ORDER BY c.nombre
  `).all({ t: `%${escaparLike(texto)}%` });

// Alta en una sola transacción: si el encargado es nuevo, se inserta
// junto con el centro. Si algo falla, no queda nada a medio guardar.
const altaCentro = ({ nombre, domicilio, encargado_id, encargado }) =>
  db.transaction(() => {
    const encargadoId = encargado
      ? Number(db.prepare('INSERT INTO encargados (nombre, telefono) VALUES (?, ?)')
          .run(encargado.nombre, encargado.telefono).lastInsertRowid)
      : encargado_id;

    return Number(db.prepare('INSERT INTO centros (nombre, domicilio, encargado_id) VALUES (?, ?, ?)')
      .run(nombre, domicilio, encargadoId).lastInsertRowid);
  })();

// Modifica el centro y los datos de su encargado en una sola transacción.
// Si cualquiera de los dos pasos falla (por ejemplo, teléfono repetido),
// SQLite revierte los dos: no queda un cambio a medias.
const modificarCentro = ({ id, nombre, domicilio, encargado }) =>
  db.transaction(() => {
    const infoEncargado = db.prepare('UPDATE encargados SET nombre = ?, telefono = ? WHERE id = ?')
      .run(encargado.nombre, encargado.telefono, encargado.id);
    if (infoEncargado.changes === 0) throw new Error('El encargado no existe.');

    const infoCentro = db.prepare('UPDATE centros SET nombre = ?, domicilio = ?, encargado_id = ? WHERE id = ?')
      .run(nombre, domicilio, encargado.id, id);
    if (infoCentro.changes === 0) throw new Error('El centro no existe.');

    return true;
  })();

// Borrado lógico: el centro deja de aparecer, pero sus entregas se conservan.
const darDeBajaCentro = (id) => {
  const info = db.prepare('UPDATE centros SET activo = 0 WHERE id = ?').run(id);
  if (info.changes === 0) throw new Error('El centro no existe.');
  return true;
};

// ----- Entregas -----

const listarEntregas = (centroId) =>
  db.prepare(`
    SELECT id, fecha, cantidad_kg
    FROM entregas
    WHERE centro_id = ?
    ORDER BY fecha DESC, id DESC
  `).all(centroId);

const crearEntrega = ({ fecha, cantidad_kg, centro_id }) =>
  Number(db.prepare('INSERT INTO entregas (fecha, cantidad_kg, centro_id) VALUES (?, ?, ?)')
    .run(fecha, cantidad_kg, centro_id).lastInsertRowid);

const actualizarEntrega = (id, { fecha, cantidad_kg, centro_id }) => {
  const info = db.prepare('UPDATE entregas SET fecha = ?, cantidad_kg = ?, centro_id = ? WHERE id = ?')
    .run(fecha, cantidad_kg, centro_id, id);
  if (info.changes === 0) throw new Error('La entrega no existe.');
  return true;
};

const totalEntregas = (centroId) =>
  db.prepare('SELECT COALESCE(SUM(cantidad_kg), 0) AS total FROM entregas WHERE centro_id = ?')
    .get(centroId).total;

module.exports = {
  open,
  cerrar,
  listarEncargados,
  crearEncargado,
  actualizarEncargado,
  listarCentros,
  buscarCentros,
  altaCentro,
  modificarCentro,
  darDeBajaCentro,
  listarEntregas,
  crearEntrega,
  actualizarEntrega,
  totalEntregas,
};
