// ==========================================================
// FORMULARIO-ALTA.JS
// Alta de centro. El encargado se elige de la lista de
// encargados existentes o se crea uno nuevo desde el mismo
// formulario. La unicidad del teléfono y la inserción en la
// base viven en el proceso principal (db.js y el handler
// centros:alta), no aquí.
// ==========================================================

const formularioAltaCentro = document.getElementById('formulario-alta-centro');
const selectEncargado = document.getElementById('alta-encargado-select');
const bloqueNuevoEncargado = document.getElementById('bloque-nuevo-encargado');
const botonGuardarAlta = document.querySelector('#formulario-alta-centro button[type="submit"]');
const botonAbrirAlta = document.getElementById('cuadro-alta');

const VALOR_NUEVO_ENCARGADO = 'nuevo';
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

const esNuevoEncargado = () => selectEncargado.value === VALOR_NUEVO_ENCARGADO;

// Muestra los campos de encargado nuevo solo cuando se eligió esa opción.
const actualizarBloqueNuevo = () => {
  bloqueNuevoEncargado.classList.toggle('oculto', !esNuevoEncargado());
};

// Vuelve a llenar la lista con los encargados de la base de datos.
const cargarEncargados = async () => {
  let encargados = [];

  try {
    encargados = await window.api.listarEncargados();
  } catch (error) {
    console.error('No se pudieron cargar los encargados:', error);
  }

  selectEncargado.innerHTML = '';

  const sugerencia = new Option('Selecciona un encargado', '', true, true);
  sugerencia.disabled = true;
  selectEncargado.append(sugerencia);

  encargados.forEach((encargado) => {
    selectEncargado.append(
      new Option(`${encargado.nombre} (${encargado.telefono})`, String(encargado.id))
    );
  });

  selectEncargado.append(new Option('+ Nuevo encargado', VALOR_NUEVO_ENCARGADO));
  actualizarBloqueNuevo();
};

const validarFormularioAlta = () => {
  let valido = true;

  const inputNombreEncargado = document.getElementById('alta-encargado-nombre');
  const inputTelefono = document.getElementById('alta-telefono');
  const inputDomicilio = document.getElementById('alta-domicilio');
  const inputCentro = document.getElementById('alta-centro-acopio');

  // Debe haber un encargado elegido (existente o nuevo).
  if (!selectEncargado.value) {
    mostrarErrorAlta(selectEncargado, 'error-alta-encargado-select', 'Selecciona un encargado o crea uno nuevo.');
    valido = false;
  } else {
    limpiarErrorAlta(selectEncargado, 'error-alta-encargado-select');
  }

  if (esNuevoEncargado()) {
    if (!PATRON_NOMBRE_ALTA.test(inputNombreEncargado.value.trim())) {
      mostrarErrorAlta(inputNombreEncargado, 'error-alta-encargado-nombre', 'Escribe un nombre válido (solo letras, mínimo 3 caracteres).');
      valido = false;
    } else {
      limpiarErrorAlta(inputNombreEncargado, 'error-alta-encargado-nombre');
    }

    if (!/^\d{10}$/.test(inputTelefono.value.replace(/\s/g, ''))) {
      mostrarErrorAlta(inputTelefono, 'error-alta-telefono', 'El teléfono debe tener 10 dígitos (solo números).');
      valido = false;
    } else {
      limpiarErrorAlta(inputTelefono, 'error-alta-telefono');
    }
  } else {
    // Si se eligió un encargado existente, sus campos no aplican.
    limpiarErrorAlta(inputNombreEncargado, 'error-alta-encargado-nombre');
    limpiarErrorAlta(inputTelefono, 'error-alta-telefono');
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

// Arma el objeto que recibe altaCentro: con encargado_id si
// es existente, o con los datos del encargado nuevo.
const capturarDatosAlta = () => {
  const datos = {
    nombre: document.getElementById('alta-centro-acopio').value.trim(),
    domicilio: document.getElementById('alta-domicilio').value.trim(),
    encargado_id: null,
    encargado: null,
  };

  if (esNuevoEncargado()) {
    datos.encargado = {
      nombre: document.getElementById('alta-encargado-nombre').value.trim(),
      telefono: document.getElementById('alta-telefono').value.replace(/\s/g, ''),
    };
  } else {
    datos.encargado_id = Number(selectEncargado.value);
  }

  return datos;
};

formularioAltaCentro.addEventListener('submit', async (evento) => {
  evento.preventDefault();

  if (!validarFormularioAlta()) {
    return;
  }

  botonGuardarAlta.disabled = true;

  try {
    await window.api.altaCentro(capturarDatosAlta());
  } catch (error) {
    // Aquí llega, por ejemplo, "Ya existe un encargado con ese teléfono."
    console.error('No se pudo guardar el centro:', error);
    alert(`No se pudo guardar el centro. ${error.message}`);
    return;
  } finally {
    botonGuardarAlta.disabled = false;
  }

  formularioAltaCentro.reset();

  // Recargamos la lista para que el encargado nuevo aparezca en las siguientes altas.
  await cargarEncargados();

  // cambiarPantalla viene de navegacion.js y dispara la recarga de la tabla.
  cambiarPantalla('pantalla-principal');
});

selectEncargado.addEventListener('change', actualizarBloqueNuevo);
botonAbrirAlta.addEventListener('click', cargarEncargados);

cargarEncargados();
