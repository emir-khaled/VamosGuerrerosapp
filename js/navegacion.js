// ==========================================================
// NAVEGACION.JS
// Solo cambia qué pantalla está visible. No consulta datos
// ni dibuja tablas: eso le corresponde a busqueda.js y tabla.js.
//
// Al volver a la pantalla principal, dispara el evento
// "pantalla:principal" para que busqueda.js recargue la lista
// con los datos actuales de la base.
// ==========================================================

const cuadroAlta = document.getElementById('cuadro-alta');

// Todos los botones "Volver" (uno por pantalla).
const botonesVolver = document.querySelectorAll('.boton-volver');

// Oculta todas las pantallas y muestra solo la indicada.
const cambiarPantalla = (idPantalla) => {
  document.querySelectorAll('.pantalla').forEach((pantalla) => {
    pantalla.classList.remove('activa');
  });

  document.getElementById(idPantalla).classList.add('activa');

  if (idPantalla === 'pantalla-principal') {
    document.dispatchEvent(new CustomEvent('pantalla:principal'));
  }
};

cuadroAlta.addEventListener('click', () => {
  cambiarPantalla('pantalla-alta');
});

botonesVolver.forEach((boton) => {
  boton.addEventListener('click', () => {
    cambiarPantalla(boton.dataset.volver);
  });
});
