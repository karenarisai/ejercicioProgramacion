window.loadProductos = async function loadProductos() {
  try {
    const response = await fetch('backend/productos.php', {
      credentials: 'same-origin'
    });
    if (response.status === 401) {
      throw Object.assign(new Error('Sesión requerida'), { status: 401 });
    }

    const data = await response.json();

    if (!data.success) {
      throw new Error(data.message || 'No se pudieron cargar los productos');
    }

    return data.data;
  } catch (error) {
    throw error;
  }
};

window.fetchProductos = window.loadProductos;
