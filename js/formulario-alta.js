// ==========================================================
// FORMULARIO-ALTA.JS
// Alta de centro. El encargado se elige de la lista de encargados
// existentes. Para registrar un encargado nuevo se usa primero la
// pantalla "Nuevo encargado" (js/encargados.js).
// La inserción en la base vive en db.js (altaCentro) y se valida
// de nuevo en main.js.
// ==========================================================

const formularioAltaCentro = document.getElementById('formulario-alta-centro');
const selectEncargadoAlta = document.getElementById('alta-encargado-select');
const botonGuardarAlta = document.querySelector('#formulario-alta-centro button[type="submit"]');
const botonAbrirAlta = document.getElementById('cuadro-alta');

const PATRON_NOMBRE_ALTA = /^[A-Za-zÀ-ÿ\s]{3,100}$/;

const mostrarErrorAlta = (input, idMensaje, texto) => {
  input.classList.add('campo-invalido');
  const mensaje = document.getElementById(idMensaje);
  mensaje.textContent = texto;
  mensaje.classList.add('mostrar');
};

const limpiarErrorAlta = (input, idMensaje) => {
  input.classList.remove('campo-invalido');
  const mensaje = document.getElementById(idMensaje);
  mensaje.textContent = '';
  mensaje.classList.remove('mostrar');
};

// Vuelve a llenar la lista con los encargados de la base de datos.
const cargarEncargados = async () => {
  let encargados = [];

  try {
    encargados = await window.api.listarEncargados();
  } catch (error) {
    console.error('No se pudieron cargar los encargados:', error);
    alert(`No se pudieron cargar los encargados. ${error.message}`);
  }

  selectEncargadoAlta.innerHTML = '';

  const sugerencia = new Option('Selecciona un encargado', '', true, true);
  sugerencia.disabled = true;
  selectEncargadoAlta.append(sugerencia);

  encargados.forEach((encargado) => {
    selectEncargadoAlta.append(
      new Option(`${encargado.nombre} (${encargado.telefono})`, String(encargado.id))
    );
  });
};

const validarFormularioAlta = () => {
  let valido = true;

  const inputDomicilio = document.getElementById('alta-domicilio');
  const inputCentro = document.getElementById('alta-centro-acopio');

  if (!selectEncargadoAlta.value) {
    mostrarErrorAlta(selectEncargadoAlta, 'error-alta-encargado-select', 'Selecciona un encargado. Si no existe, regístralo primero en "Nuevo encargado".');
    valido = false;
  } else {
    limpiarErrorAlta(selectEncargadoAlta, 'error-alta-encargado-select');
  }

  if (inputDomicilio.value.trim().length < 5) {
    mostrarErrorAlta(inputDomicilio, 'error-alta-domicilio', 'Escribe un domicilio más completo (mínimo 5 caracteres).');
    valido = false;
  } else {
    limpiarErrorAlta(inputDomicilio, 'error-alta-domicilio');
  }

  if (!PATRON_NOMBRE_ALTA.test(inputCentro.value.trim())) {
    mostrarErrorAlta(inputCentro, 'error-alta-centro-acopio', 'Escribe un nombre de centro válido (solo letras, mínimo 3 caracteres).');
    valido = false;
  } else {
    limpiarErrorAlta(inputCentro, 'error-alta-centro-acopio');
  }

  return valido;
};

formularioAltaCentro.addEventListener('submit', async (evento) => {
  evento.preventDefault();

  if (!validarFormularioAlta()) {
    return;
  }

  botonGuardarAlta.disabled = true;

  try {
    await window.api.altaCentro({
      nombre: document.getElementById('alta-centro-acopio').value.trim(),
      domicilio: document.getElementById('alta-domicilio').value.trim(),
      encargado_id: Number(selectEncargadoAlta.value),
    });
  } catch (error) {
    console.error('No se pudo guardar el centro:', error);
    alert(`No se pudo guardar el centro. ${error.message}`);
    return;
  } finally {
    botonGuardarAlta.disabled = false;
  }

  formularioAltaCentro.reset();
  await cargarEncargados();

  cambiarPantalla('pantalla-principal');
});

botonAbrirAlta.addEventListener('click', cargarEncargados);

cargarEncargados();
