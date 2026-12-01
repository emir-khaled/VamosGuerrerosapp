// ==========================================================
// ENCARGADOS.JS
// Formulario para añadir un encargado nuevo, desde su propia pantalla.
// El teléfono es único: si ya existe, la base lo rechaza y el
// mensaje llega aquí tal cual (lo traduce main.js).
// ==========================================================

const cuadroNuevoEncargado = document.getElementById('cuadro-nuevo-encargado');
const formularioEncargado = document.getElementById('formulario-encargado');
const inputNombreEncargado = document.getElementById('encargado-nombre');
const inputTelefonoEncargado = document.getElementById('encargado-telefono');
const mensajeExitoEncargado = document.getElementById('mensaje-exito-encargado');
const botonGuardarEncargado = formularioEncargado.querySelector('button[type="submit"]');

const PATRON_NOMBRE_ENCARGADO = /^[A-Za-zÀ-ÿ\s]{3,100}$/;

const mostrarErrorEncargado = (input, idMensaje, texto) => {
  input.classList.add('campo-invalido');
  const mensaje = document.getElementById(idMensaje);
  mensaje.textContent = texto;
  mensaje.classList.add('mostrar');
};

const limpiarErrorEncargado = (input, idMensaje) => {
  input.classList.remove('campo-invalido');
  const mensaje = document.getElementById(idMensaje);
  mensaje.textContent = '';
  mensaje.classList.remove('mostrar');
};

// Quita errores y mensajes de un intento anterior.
const limpiarFormularioEncargado = () => {
  formularioEncargado.reset();
  limpiarErrorEncargado(inputNombreEncargado, 'error-encargado-nombre');
  limpiarErrorEncargado(inputTelefonoEncargado, 'error-encargado-telefono');
  mensajeExitoEncargado.classList.remove('mostrar');
};

const validarEncargado = () => {
  let valido = true;

  if (!PATRON_NOMBRE_ENCARGADO.test(inputNombreEncargado.value.trim())) {
    mostrarErrorEncargado(inputNombreEncargado, 'error-encargado-nombre', 'Escribe un nombre válido (solo letras, mínimo 3 caracteres).');
    valido = false;
  } else {
    limpiarErrorEncargado(inputNombreEncargado, 'error-encargado-nombre');
  }

  if (!/^\d{10}$/.test(inputTelefonoEncargado.value.replace(/\s/g, ''))) {
    mostrarErrorEncargado(inputTelefonoEncargado, 'error-encargado-telefono', 'El teléfono debe tener 10 dígitos (solo números).');
    valido = false;
  } else {
    limpiarErrorEncargado(inputTelefonoEncargado, 'error-encargado-telefono');
  }

  return valido;
};

// Abre la pantalla con el formulario vacío.
cuadroNuevoEncargado.addEventListener('click', () => {
  limpiarFormularioEncargado();
  cambiarPantalla('pantalla-encargado');
});

formularioEncargado.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  mensajeExitoEncargado.classList.remove('mostrar');

  if (!validarEncargado()) {
    return;
  }

  botonGuardarEncargado.disabled = true;

  try {
    await window.api.crearEncargado({
      nombre: inputNombreEncargado.value.trim(),
      telefono: inputTelefonoEncargado.value.replace(/\s/g, ''),
    });
  } catch (error) {
    console.error('No se pudo guardar el encargado:', error);
    alert(`No se pudo guardar el encargado. ${error.message}`);
    return;
  } finally {
    botonGuardarEncargado.disabled = false;
  }

  // Limpiamos el formulario para capturar otro, y confirmamos el guardado.
  limpiarFormularioEncargado();
  mensajeExitoEncargado.classList.add('mostrar');
});
