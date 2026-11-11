// ==========================================================
// TABLA.JS
// Dibuja la tabla principal de centros a partir de la lista que
// recibe (busqueda.js la obtiene de la base de datos).
// No consulta la base por su cuenta.
// ==========================================================

const cuerpoTabla = document.getElementById('cuerpo-tabla');
const sinResultados = document.getElementById('sin-resultados');

// Crea una celda con texto. textContent evita que lo escrito por el
// usuario se interprete como HTML.
const crearCelda = (texto) => {
  const celda = document.createElement('td');
  celda.textContent = texto ?? '';
  return celda;
};

// Muestra un mensaje en lugar de las filas (sin resultados o error).
const mostrarErrorTabla = (texto) => {
  cuerpoTabla.innerHTML = '';
  sinResultados.textContent = texto;
  sinResultados.style.display = 'block';
};

// Dibuja una fila por centro. Cada fila conserva el objeto completo
// del centro (con su id) para abrir su detalle al hacer clic.
const pintarTabla = (centros) => {
  cuerpoTabla.innerHTML = '';

  if (centros.length === 0) {
    mostrarErrorTabla('No se encontraron registros.');
    return;
  }

  sinResultados.style.display = 'none';

  centros.forEach((centro) => {
    const fila = document.createElement('tr');
    fila.dataset.id = centro.id;

    fila.append(
      crearCelda(centro.encargado_nombre),
      crearCelda(centro.encargado_telefono),
      crearCelda(centro.domicilio),
      crearCelda(centro.nombre)
    );

    fila.addEventListener('click', () => mostrarDetalle(centro));

    cuerpoTabla.appendChild(fila);
  });
};
