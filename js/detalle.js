// ==========================================================
// DETALLE.JS
// Abre la pantalla de detalle de un centro y controla sus
// pestañas y sub-pestañas. Al abrir un centro avisa con el
// evento "centro:abierto" para que historial, captura y
// gestionar carguen sus datos.
// ==========================================================

let centroSeleccionado = null;

const nombreCentroDetalle = document.getElementById('nombre-centro-detalle');
const nombreCentroBaja = document.getElementById('nombre-centro-baja');
const botonesPestana = document.querySelectorAll('.boton-pestana');
const botonesSubpestana = document.querySelectorAll('.boton-subpestana');

// Muestra una pestaña principal y oculta las demás.
const activarPestana = (nombre) => {
  botonesPestana.forEach((boton) => {
    boton.classList.toggle('activa', boton.dataset.pestana === nombre);
  });

  document.querySelectorAll('.contenido-pestana').forEach((contenido) => {
    contenido.classList.toggle('activa', contenido.id === `contenido-${nombre}`);
  });

  // Al entrar a "Gestionar datos", siempre se abre "Modificar datos".
  if (nombre === 'gestionar') {
    activarSubpestana('modificar');
  }
};

// Muestra una sub-pestaña dentro de "Gestionar datos".
const activarSubpestana = (nombre) => {
  botonesSubpestana.forEach((boton) => {
    boton.classList.toggle('activa', boton.dataset.subpestana === nombre);
  });

  document.querySelectorAll('.contenido-subpestana').forEach((contenido) => {
    contenido.classList.toggle('activa', contenido.id === `subcontenido-${nombre}`);
  });
};

// Abre el detalle del centro recibido desde la tabla.
// textContent evita que el nombre se interprete como HTML.
const mostrarDetalle = (centro) => {
  centroSeleccionado = centro;

  nombreCentroDetalle.textContent = centro.nombre;
  nombreCentroBaja.textContent = centro.nombre;

  document.dispatchEvent(new CustomEvent('centro:seleccionado', { detail: centro }));
  activarPestana('historial');
  cambiarPantalla('pantalla-detalle');

  document.dispatchEvent(new CustomEvent('centro:abierto', { detail: centro }));
};

botonesPestana.forEach((boton) => {
  boton.addEventListener('click', () => {
    activarPestana(boton.dataset.pestana);
  });
});

botonesSubpestana.forEach((boton) => {
  boton.addEventListener('click', () => {
    activarSubpestana(boton.dataset.subpestana);
  });
});
