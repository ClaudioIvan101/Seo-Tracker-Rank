# Navegación de la aplicación

Las rutas autenticadas usan un sidebar fijo desde `lg` (1024 px). La lista de rutas y el estado activo viven en `cliente/src/components/Navbar.tsx`, para que el escritorio y el menú móvil no mantengan copias distintas.

En pantallas menores, la misma navegación se presenta en un panel lateral que se puede cerrar con el botón, el fondo, una selección de ruta o la tecla Escape. La landing, login, registro y retorno de pago conservan su encabezado público porque no forman parte del workspace.

`cliente/src/App.tsx` aplica el único desplazamiento de contenido del shell en escritorio. Las páginas no deben añadir márgenes por la navegación lateral.
