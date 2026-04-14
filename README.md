# CRUD de Categorías y Productos

Autor: Karen Arisai García Hernández
Fecha: 14/04/2026

Proyecto web hecho con HTML, CSS, JavaScript, PHP y MySQL.

Lo que se puede hacer: iniciar sesión, entrar al dashboard y administrar categorías y productos con validaciones por campo.

## Tecnologías usadas

- HTML
- CSS
- JavaScript
- PHP
- MySQL
- Docker (para correr fácil el proyecto)

## Cómo ejecutar el proyecto

### Opción 1: con Docker

1. Instala Docker Desktop.
2. Abre una terminal dentro de la carpeta del proyecto.
3. Ejecuta:

```bash
docker compose up --build
```

4. Abre en el navegador:

- http://localhost:8080/index.html

### Opción 2: en local

Sirve para Windows o Mac si tienes PHP y MySQL instalados.

1. Copia el archivo [.env.example](.env.example) a `.env`.
2. Ajusta tus datos de MySQL en `.env`.
3. Crea la base de datos e importa [db/schema.sql](db/schema.sql).
4. Desde la carpeta del proyecto ejecuta:

```bash
php -S localhost:8080
```

5. Abre en el navegador:

- http://localhost:8080/index.html

Si usas XAMPP, MAMP, WAMP o Laragon, también puedes poner el proyecto dentro de su carpeta pública y abrir `index.html` desde ahí.

## Credenciales de prueba

- Usuario: admin
- Contraseña: admin123

## Qué hace el sistema

### 1) Login

- Tiene pantalla de inicio de sesión.
- Valida usuario y contraseña contra la base de datos.
- Mantiene sesión iniciada con `$_SESSION`.
- Si el login es correcto, redirige al dashboard.

### 2) CRUD de categorías

- Crear categoría.
- Listar categorías.
- Editar categoría.
- Eliminar categoría.

### 3) CRUD de productos

- Crear producto con nombre, precio y categoría.
- Listar productos mostrando su categoría.
- Editar producto.
- Eliminar producto.

### 4) Relación entre tablas

- `productos.categoria_id` está relacionado con `categorias.id`.
- Si una categoría se elimina, el producto queda con categoría nula (`ON DELETE SET NULL`).

### 5) Validaciones por campo

El backend valida y devuelve errores por campo en formato JSON.

Ejemplos:

- Categorías: nombre obligatorio y mínimo de caracteres.
- Productos: nombre obligatorio, precio válido y categoría existente.

### 6) Frontend y responsive

- Formularios funcionales.
- Peticiones con `fetch` (sin recargar toda la página).
- Interfaz simple y clara.
- Adaptado a pantallas de escritorio y móvil.

## Base de datos

Se crean estas tablas:

- `usuarios`
- `categorias`
- `productos`

Archivo base: `db/schema.sql`

Este script se carga automáticamente al levantar MySQL por primera vez con Docker.

Si lo corres en local, solo tienes que importar el archivo manualmente en tu MySQL.

## Estructura principal

- `index.html`: login.
- `dashboard.html`: vista principal.
- `js/dashboard.js`: lógica del dashboard.
- `js/categorias.js`: carga de categorías.
- `js/productos.js`: carga de productos.
- `backend/`: endpoints PHP.
- `db/schema.sql`: estructura inicial de la base de datos.

## Diseño

Los mockups y diseños base del proyecto fueron creados en Figma y están guardados en la carpeta `imagenes/DESIGN/`. Estos archivos muestran la estructura y disposición de la interfaz del sistema.
