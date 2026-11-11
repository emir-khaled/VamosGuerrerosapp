// ==========================================================
// BUSQUEDA.JS
// Consulta la base de datos con window.api.buscarCentros y
// entrega el resultado a tabla.js para que lo dibuje.
//
// - Espera 250 ms después de la última tecla (debounce).
// - Descarta respuestas viejas: si una consulta llega después
//   de una más reciente, no se dibuja.
// - Recarga la lista al volver a la pantalla principal, con el
//   texto que siga escrito en el buscador.
// ==========================================================

const buscador = document.getElementById('buscador');

const ESPERA_MS = 250;
const LIMITE_TEXTO = 100;

let ultimaConsulta = 0;
let temporizador = null;

const consultarCentros = async (texto = '') => {
  const consulta = ++ultimaConsulta;
  const textoLimpio = texto.trim().slice(0, LIMITE_TEXTO);

  try {
    const centros = await window.api.buscarCentros(textoLimpio);

    if (consulta === ultimaConsulta) {
      pintarTabla(centros);
    }
  } catch (error) {
    if (consulta === ultimaConsulta) {
      console.error('No se pudieron cargar los centros:', error);
      mostrarErrorTabla('No se pudieron cargar los centros.');
    }
  }
};

buscador.addEventListener('input', () => {
  clearTimeout(temporizador);
  temporizador = setTimeout(() => {
    consultarCentros(buscador.value);
  }, ESPERA_MS);
});

// navegacion.js dispara este evento al volver a la pantalla principal.
document.addEventListener('pantalla:principal', () => {
  clearTimeout(temporizador);
  consultarCentros(buscador.value);
});

// Carga inicial al abrir la app.
consultarCentros(buscador.value);
