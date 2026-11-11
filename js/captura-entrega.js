// ==========================================================
// CAPTURA-ENTREGA.JS
// Registra una entrega nueva del centro abierto, o corrige una
// existente (modo edición). Pide Día, Mes, Año y Cantidad por
// separado, y arma la fecha como AAAA-MM-DD para la base.
// ==========================================================

const formularioCaptura = document.getElementById('formulario-captura-entrega');
const botonGuardarCaptura = document.getElementById('boton-guardar-captura');
const botonCancelarEdicion = document.getElementById('boton-cancelar-edicion');

const inputDia = document.getElementById('captura-dia');
const inputMes = document.getElementById('captura-mes');
const inputAnio = document.getElementById('captura-anio');
const inputCantidad = document.getElementById('captura-cantidad');

// Entrega que se está corrigiendo, o null si se captura una nueva.
let entregaEnEdicion = null;

const mostrarErrorCaptura = (input, idMensaje, texto) => {
  input.classList.add('campo-invalido');
  const mensaje = document.getElementById(idMensaje);
  mensaje.textContent = texto;
  mensaje.classList.add('mostrar');
};

const limpiarErrorCaptura = (input, idMensaje) => {
  input.classList.remove('campo-invalido');
  const mensaje = document.getElementById(idMensaje);
  mensaje.textContent = '';
  mensaje.classList.remove('mostrar');
};

const validarCaptura = () => {
  let valido = true;

  const dia = Number(inputDia.value);
  const mes = Number(inputMes.value);
  const anio = Number(inputAnio.value);
  const cantidad = Number(inputCantidad.value);

  if (!Number.isInteger(dia) || dia < 1 || dia > 31) {
    mostrarErrorCaptura(inputDia, 'error-captura-dia', 'Día inválido (1-31).');
    valido = false;
  } else {
    limpiarErrorCaptura(inputDia, 'error-captura-dia');
  }

  if (!Number.isInteger(mes) || mes < 1 || mes > 12) {
    mostrarErrorCaptura(inputMes, 'error-captura-mes', 'Mes inválido (1-12).');
    valido = false;
  } else {
    limpiarErrorCaptura(inputMes, 'error-captura-mes');
  }

  if (!Number.isInteger(anio) || anio < 2000 || anio > 2100) {
    mostrarErrorCaptura(inputAnio, 'error-captura-anio', 'Escribe un año válido.');
    valido = false;
  } else {
    limpiarErrorCaptura(inputAnio, 'error-captura-anio');
  }

  if (!(cantidad > 0)) {
    mostrarErrorCaptura(inputCantidad, 'error-captura-cantidad', 'La cantidad debe ser mayor a 0.');
    valido = false;
  } else {
    limpiarErrorCaptura(inputCantidad, 'error-captura-cantidad');
  }

  return valido;
};

// Carga una entrega existente en el formulario para corregirla.
// Se llama desde historial.js al presionar "Editar".
const iniciarEdicionEntrega = (entrega) => {
  entregaEnEdicion = entrega;

  const [anio, mes, dia] = entrega.fecha.split('-');
  inputDia.value = Number(dia);
  inputMes.value = Number(mes);
  inputAnio.value = Number(anio);
  inputCantidad.value = entrega.cantidad_kg;

  botonGuardarCaptura.textContent = 'Guardar cambios';
  botonCancelarEdicion.classList.remove('oculto');

  activarPestana('captura');
};

// Vuelve el formulario al modo de captura nueva.
const cancelarEdicionEntrega = () => {
  entregaEnEdicion = null;
  formularioCaptura.reset();
  botonGuardarCaptura.textContent = 'Registrar entrega';
  botonCancelarEdicion.classList.add('oculto');
};

formularioCaptura.addEventListener('submit', async (evento) => {
  evento.preventDefault();

  if (!validarCaptura()) {
    return;
  }

  const fecha = [
    inputAnio.value,
    String(inputMes.value).padStart(2, '0'),
    String(inputDia.value).padStart(2, '0'),
  ].join('-');

  const datos = {
    fecha,
    cantidad_kg: Number(inputCantidad.value),
    centro_id: centroSeleccionado.id,
  };

  botonGuardarCaptura.disabled = true;

  try {
    if (entregaEnEdicion) {
      await window.api.actualizarEntrega(entregaEnEdicion.id, datos);
    } else {
      await window.api.crearEntrega(datos);
    }
  } catch (error) {
    console.error('No se pudo guardar la entrega:', error);
    alert(`No se pudo guardar la entrega. ${error.message}`);
    return;
  } finally {
    botonGuardarCaptura.disabled = false;
  }

  cancelarEdicionEntrega();
  await cargarHistorial();
  activarPestana('historial');
});

botonCancelarEdicion.addEventListener('click', () => {
  cancelarEdicionEntrega();
  activarPestana('historial');
});

// Al abrir otro centro, cualquier edición pendiente se descarta.
document.addEventListener('centro:seleccionado', cancelarEdicionEntrega);
