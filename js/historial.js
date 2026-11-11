// ==========================================================
// HISTORIAL.JS
// Muestra las entregas del centro seleccionado y su total.
// Ambos datos vienen de la base (listarEntregas y totalEntregas).
// Se recarga cada vez que se abre un centro o se guarda una entrega.
// ==========================================================

const cuerpoHistorial = document.getElementById('cuerpo-historial');
const totalEntregasValor = document.getElementById('total-entregas-valor');

// La base guarda la fecha como AAAA-MM-DD; en pantalla se muestra DD/MM/AAAA.
const formatearFecha = (fechaISO) => {
  const [anio, mes, dia] = fechaISO.split('-');
  return `${dia}/${mes}/${anio}`;
};

const mostrarMensajeHistorial = (texto) => {
  cuerpoHistorial.innerHTML = '';

  const fila = document.createElement('tr');
  const celda = document.createElement('td');
  celda.colSpan = 3;
  celda.textContent = texto;
  fila.append(celda);

  cuerpoHistorial.append(fila);
};

const pintarHistorial = (entregas) => {
  cuerpoHistorial.innerHTML = '';

  if (entregas.length === 0) {
    mostrarMensajeHistorial('Este centro aún no tiene entregas registradas.');
    return;
  }

  entregas.forEach((entrega) => {
    const fila = document.createElement('tr');

    const celdaAcciones = document.createElement('td');
    const botonEditar = document.createElement('button');
    botonEditar.type = 'button';
    botonEditar.className = 'boton-editar-entrega';
    botonEditar.textContent = 'Editar';
    botonEditar.addEventListener('click', () => iniciarEdicionEntrega(entrega));
    celdaAcciones.append(botonEditar);

    const celdaFecha = document.createElement('td');
    celdaFecha.textContent = formatearFecha(entrega.fecha);

    const celdaCantidad = document.createElement('td');
    celdaCantidad.textContent = entrega.cantidad_kg;

    fila.append(celdaAcciones, celdaFecha, celdaCantidad);
    cuerpoHistorial.append(fila);
  });
};

const cargarHistorial = async () => {
  const centro = centroSeleccionado;
  if (!centro) return;

  try {
    const [entregas, total] = await Promise.all([
      window.api.listarEntregas(centro.id),
      window.api.totalEntregas(centro.id),
    ]);

    // Si mientras tanto se abrió otro centro, se descarta esta respuesta.
    if (!centroSeleccionado || centroSeleccionado.id !== centro.id) return;

    pintarHistorial(entregas);
    totalEntregasValor.textContent = total;
  } catch (error) {
    console.error('No se pudo cargar el historial:', error);
    mostrarMensajeHistorial('No se pudo cargar el historial.');
    totalEntregasValor.textContent = '0';
  }
};

// detalle.js dispara este evento al abrir un centro.
document.addEventListener('centro:seleccionado', cargarHistorial);
