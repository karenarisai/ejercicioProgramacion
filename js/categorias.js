window.loadCategorias = async function loadCategorias() {
  try {
    const response = await fetch('backend/categorias.php', {
      credentials: 'same-origin'
    });
    if (response.status === 401) {
      throw Object.assign(new Error('Sesión requerida'), { status: 401 });
    }

    const data = await response.json();

    if (!data.success) {
      throw new Error(data.message || 'No se pudieron cargar las categorías');
    }

    return data.data;
  } catch (error) {
    throw error;
  }
};

window.fetchCategorias = window.loadCategorias;
