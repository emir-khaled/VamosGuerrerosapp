// ==========================================================
// GESTIONAR-DATOS.JS
// Pestaña "Gestionar datos" del centro abierto.
//
// - Modificar datos: el selector elige el encargado del centro.
//   El nombre y teléfono que se muestran son los de ese encargado;
//   al guardar, se actualizan en la tabla encargados (y por tanto
//   se reflejan en todos sus centros) y el centro con su domicilio,
//   nombre y encargado_id.
// - Dar de baja: borrado lógico (activo = 0). Las entregas se conservan.
// ==========================================================

const formularioModificar = document.getElementById('formulario-modificar-centro');
const selectEncargado = document.getElementById('modificar-encargado-select');
const inputEncargadoNombre = document.getElementById('modificar-encargado-nombre');
const inputTelefono = document.getElementById('modificar-telefono');
const inputDomicilio = document.getElementById('modificar-domicilio');
const inputCentro = document.getElementById('modificar-centro-acopio');
const mensajeExito = document.getElementById('mensaje-exito-modificar');
const botonGuardarModificar = formularioModificar.querySelector('button[type="submit"]');
const botonConfirmarBaja = document.getElementById('boton-confirmar-baja');

const PATRON_NOMBRE_GESTION = /^[A-Za-zÀ-ÿ\s]{3,100}$/;

// Lista de encargados cargada desde la base, para rellenar el selector.
let encargados = [];

const mostrarErrorGestion = (input, idMensaje, texto) => {
  input.classList.add('campo-invalido');
  const mensaje = document.getElementById(idMensaje);
  mensaje.textContent = texto;
  mensaje.classList.add('mostrar');
};

const limpiarErrorGestion = (input, idMensaje) => {
  input.classList.remove('campo-invalido');
  const mensaje = document.getElementById(idMensaje);
  mensaje.textContent = '';
  mensaje.classList.remove('mostrar');
};

const cargarSelectorEncargados = async () => {
  try {
    encargados = await window.api.listarEncargados();
  } catch (error) {
    console.error('No se pudieron cargar los encargados:', error);
    encargados = [];
  }

  selectEncargado.innerHTML = '';
  encargados.forEach((encargado) => {
    selectEncargado.append(
      new Option(`${encargado.nombre} (${encargado.telefono})`, String(encargado.id))
    );
  });
};

// Muestra en los campos los datos del encargado elegido en el selector.
const rellenarDatosEncargado = () => {
  const encargado = encargados.find((e) => String(e.id) === selectEncargado.value);
  inputEncargadoNombre.value = encargado ? encargado.nombre : '';
  inputTelefono.value = encargado ? encargado.telefono : '';
};

const llenarFormulario = (centro) => {
  selectEncargado.value = String(centro.encargado_id);
  rellenarDatosEncargado();
  inputDomicilio.value = centro.domicilio;
  inputCentro.value = centro.nombre;

  [
    [selectEncargado, 'error-modificar-encargado-select'],
    [inputEncargadoNombre, 'error-modificar-encargado-nombre'],
    [inputTelefono, 'error-modificar-telefono'],
    [inputDomicilio, 'error-modificar-domicilio'],
    [inputCentro, 'error-modificar-centro-acopio'],
  ].forEach(([input, idMensaje]) => limpiarErrorGestion(input, idMensaje));

  mensajeExito.classList.remove('mostrar');
};

const validarModificar = () => {
  let valido = true;

  if (!selectEncargado.value) {
    mostrarErrorGestion(selectEncargado, 'error-modificar-encargado-select', 'Selecciona un encargado.');
    valido = false;
  } else {
    limpiarErrorGestion(selectEncargado, 'error-modificar-encargado-select');
  }

  if (!PATRON_NOMBRE_GESTION.test(inputEncargadoNombre.value.trim())) {
    mostrarErrorGestion(inputEncargadoNombre, 'error-modificar-encargado-nombre', 'Escribe un nombre válido (solo letras, mínimo 3 caracteres).');
    valido = false;
  } else {
    limpiarErrorGestion(inputEncargadoNombre, 'error-modificar-encargado-nombre');
  }

  if (!/^\d{10}$/.test(inputTelefono.value.replace(/\s/g, ''))) {
    mostrarErrorGestion(inputTelefono, 'error-modificar-telefono', 'El teléfono debe tener 10 dígitos (solo números).');
    valido = false;
  } else {
    limpiarErrorGestion(inputTelefono, 'error-modificar-telefono');
  }

  if (inputDomicilio.value.trim().length < 5) {
    mostrarErrorGestion(inputDomicilio, 'error-modificar-domicilio', 'Escribe un domicilio más completo (mínimo 5 caracteres).');
    valido = false;
  } else {
    limpiarErrorGestion(inputDomicilio, 'error-modificar-domicilio');
  }

  if (!PATRON_NOMBRE_GESTION.test(inputCentro.value.trim())) {
    mostrarErrorGestion(inputCentro, 'error-modificar-centro-acopio', 'Escribe un nombre de centro válido (solo letras, mínimo 3 caracteres).');
    valido = false;
  } else {
    limpiarErrorGestion(inputCentro, 'error-modificar-centro-acopio');
  }

  return valido;
};

// Al abrir un centro, se cargan encargados y datos del centro.
document.addEventListener('centro:seleccionado', async (evento) => {
  const centro = evento.detail;
  await cargarSelectorEncargados();
  llenarFormulario(centro);
});

selectEncargado.addEventListener('change', rellenarDatosEncargado);

formularioModificar.addEventListener('submit', async (evento) => {
  evento.preventDefault();

  if (!validarModificar()) {
    mensajeExito.classList.remove('mostrar');
    return;
  }

  const encargadoId = Number(selectEncargado.value);
  const nuevoNombreCentro = inputCentro.value.trim();

  botonGuardarModificar.disabled = true;

  try {
    await window.api.actualizarEncargado(encargadoId, {
      nombre: inputEncargadoNombre.value.trim(),
      telefono: inputTelefono.value.replace(/\s/g, ''),
    });

    await window.api.actualizarCentro(centroSeleccionado.id, {
      nombre: nuevoNombreCentro,
      domicilio: inputDomicilio.value.trim(),
      encargado_id: encargadoId,
    });
  } catch (error) {
    console.error('No se pudieron guardar los cambios:', error);
    alert(`No se pudieron guardar los cambios. ${error.message}`);
    return;
  } finally {
    botonGuardarModificar.disabled = false;
  }

  // Reflejamos los cambios en la pantalla de detalle.
  const encargado = encargados.find((e) => e.id === encargadoId);
  centroSeleccionado.nombre = nuevoNombreCentro;
  centroSeleccionado.domicilio = inputDomicilio.value.trim();
  centroSeleccionado.encargado_id = encargadoId;
  centroSeleccionado.encargado_nombre = inputEncargadoNombre.value.trim();
  centroSeleccionado.encargado_telefono = inputTelefono.value.replace(/\s/g, '');

  document.getElementById('nombre-centro-detalle').textContent = nuevoNombreCentro;
  document.getElementById('nombre-centro-baja').textContent = nuevoNombreCentro;

  // Recargamos el selector para que refleje el teléfono nuevo.
  await cargarSelectorEncargados();
  selectEncargado.value = String(encargadoId);
  rellenarDatosEncargado();

  mensajeExito.classList.add('mostrar');
});

botonConfirmarBaja.addEventListener('click', async () => {
  const confirmado = confirm(
    `¿Dar de baja "${centroSeleccionado.nombre}"? Sus entregas se conservarán.`
  );

  if (!confirmado) {
    return;
  }

  try {
    await window.api.darDeBajaCentro(centroSeleccionado.id);
  } catch (error) {
    console.error('No se pudo dar de baja el centro:', error);
    alert(`No se pudo dar de baja el centro. ${error.message}`);
    return;
  }

  // La pantalla principal se recarga sola al volver (evento pantalla:principal).
  cambiarPantalla('pantalla-principal');
});
