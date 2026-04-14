// Verifica que la sesion siga activa antes de mostrar el dashboard.
const sessionCheck = async () => {
  const response = await fetch('backend/session.php', {
    credentials: 'same-origin'
  });
  if (response.status === 401) {
    window.location.href = 'index.html';
    return null;
  }
  if (!response.ok) {
    throw new Error('No se pudo validar la sesión');
  }
  return response.json();
};

// Helper unico para enviar peticiones al backend.
const api = async (url, method, payload) => {
  const response = await fetch(url, {
    method,
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: payload ? JSON.stringify(payload) : undefined
  });

  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.message || 'No se pudo completar la operación');
    error.status = response.status;
    error.errors = data.errors || null;
    throw error;
  }

  return data;
};

// Configuracion de cada vista principal.
const views = {
  dashboard: {
    title: 'Dashboard',
    loader: async () => {
      const categorias = await window.fetchCategorias();
      const productos = await window.fetchProductos();
      const totalInventario = productos.reduce((acc, item) => acc + Number(item.precio || 0), 0);

      document.getElementById('statProductos').textContent = String(productos.length);
      document.getElementById('statCategorias').textContent = String(categorias.length);
      document.getElementById('statInventario').textContent = `$${totalInventario.toFixed(2)}`;
      document.getElementById('statProductosDelta').textContent = `+${Math.min(productos.length, 12)} este mes`;
      document.getElementById('statCategoriasDelta').textContent = `+${Math.min(categorias.length, 6)} este mes`;
      document.getElementById('statInventarioDelta').textContent = `+${productos.length ? 8 : 0}% vs mes anterior`;
      return [];
    }
  },
  categorias: {
    title: 'Categorías',
    loader: window.fetchCategorias
  },
  productos: {
    title: 'Productos',
    loader: window.fetchProductos
  }
};

const panelTitle = document.getElementById('panelTitle');
const entityActionButton = document.getElementById('entityActionButton');
const cardsGrid = document.getElementById('cardsGrid');
const dashboardCards = document.getElementById('dashboardCards');
const quickActions = document.getElementById('quickActions');
const entityHeader = document.getElementById('entityHeader');
const navButtons = document.querySelectorAll('.tab-btn');
const quickButtons = document.querySelectorAll('#quickActions [data-quick-action], #quickActions [data-view]');
const crudModal = document.getElementById('crudModal');
const crudModalTitle = document.getElementById('crudModalTitle');
const crudCancel = document.getElementById('crudCancel');
const crudForm = document.getElementById('crudForm');
const crudStatus = document.getElementById('crudStatus');
const crudSubmit = document.getElementById('crudSubmit');
const crudId = document.getElementById('crudId');
const crudNombre = document.getElementById('crudNombre');
const crudDescripcion = document.getElementById('crudDescripcion');
const crudPrecio = document.getElementById('crudPrecio');
const crudCategoria = document.getElementById('crudCategoria');
const precioField = document.getElementById('precioField');
const categoriaField = document.getElementById('categoriaField');
const descripcionField = document.getElementById('descripcionField');
const errorNombre = document.getElementById('errorNombre');
const errorDescripcion = document.getElementById('errorDescripcion');
const errorPrecio = document.getElementById('errorPrecio');
const errorCategoria = document.getElementById('errorCategoria');
const confirmModalElement = document.getElementById('confirmDeleteModal');
const confirmDeleteMessage = document.getElementById('confirmDeleteMessage');
const confirmDeleteAccept = document.getElementById('confirmDeleteAccept');
const confirmDeleteCancel = document.getElementById('confirmDeleteCancel');
const confirmDeleteModal = confirmModalElement ? new bootstrap.Modal(confirmModalElement) : null;

let currentView = 'dashboard';
let currentMode = 'create';
let currentEntity = 'categoria';

const uiText = {
  categoria: {
    title: 'Categorías',
    action: '+ Nueva Categoría',
    endpoint: 'backend/categorias.php'
  },
  producto: {
    title: 'Productos',
    action: '+ Nuevo Producto',
    endpoint: 'backend/productos.php'
  }
};

function setViewButtonsVisibility(isDashboard) {
  entityHeader.classList.toggle('hidden', isDashboard);
  dashboardCards.classList.toggle('hidden', !isDashboard);
  quickActions.classList.toggle('hidden', !isDashboard);
  cardsGrid.classList.toggle('hidden', isDashboard);
  if (isDashboard) {
    closeModal();
  }
}

function clearFieldErrors() {
  [errorNombre, errorDescripcion, errorPrecio, errorCategoria].forEach((field) => {
    field.textContent = '';
  });
}

function showFieldErrors(errors = {}) {
  errorNombre.textContent = errors.nombre || '';
  errorDescripcion.textContent = errors.descripcion || '';
  errorPrecio.textContent = errors.precio || '';
  errorCategoria.textContent = errors.categoria_id || '';
}

function applyEntityFormLayout(entity) {
  const isProduct = entity === 'producto';

  precioField.hidden = !isProduct;
  categoriaField.hidden = !isProduct;
  descripcionField.hidden = isProduct;

  precioField.classList.toggle('hidden', !isProduct);
  categoriaField.classList.toggle('hidden', !isProduct);
  descripcionField.classList.toggle('hidden', isProduct);
}

function openModal(entity, mode = 'create', record = {}) {
  currentEntity = entity;
  currentMode = mode;

  crudStatus.textContent = '';
  clearFieldErrors();
  crudForm.reset();
  crudId.value = record.id || '';
  crudNombre.value = record.nombre || '';
  crudDescripcion.value = record.descripcion || '';
  crudPrecio.value = record.precio ?? '';
  crudCategoria.value = record.categoria_id ?? '';

  crudModalTitle.textContent = mode === 'create' ? `Nueva ${uiText[entity].title.slice(0, -1)}` : `Editar ${uiText[entity].title.slice(0, -1)}`;
  crudSubmit.textContent = mode === 'create' ? 'Crear' : 'Guardar cambios';

  applyEntityFormLayout(entity);

  crudModal.classList.remove('hidden');
  crudModal.setAttribute('aria-hidden', 'false');
  entityActionButton.classList.add('hidden');
  crudModal.scrollIntoView({ behavior: 'smooth', block: 'start' });

  if (entity === 'producto') {
    loadCategoryOptions(record.categoria_id);
  }
}

function closeModal() {
  crudModal.classList.add('hidden');
  crudModal.setAttribute('aria-hidden', 'true');
  crudStatus.textContent = '';
  clearFieldErrors();
  crudForm.reset();
  applyEntityFormLayout(currentEntity);
  if (currentView !== 'dashboard') {
    entityActionButton.classList.remove('hidden');
  }
}

async function loadCategoryOptions(selectedId = '') {
  const categories = await window.fetchCategorias();
  const options = ['<option value="">Seleccione una categoría</option>'];
  categories.forEach((category) => {
    const selected = String(category.id) === String(selectedId) ? 'selected' : '';
    options.push(`<option value="${category.id}" ${selected}>${category.nombre}</option>`);
  });
  crudCategoria.innerHTML = options.join('');
}

async function refreshCurrentView() {
  await loadView(currentView);
}

function renderActionButtons(entity, id) {
  return `
    <button class="btn-edit" type="button" data-action="edit" data-entity="${entity}" data-id="${id}">✎ Editar</button>
    <button class="btn-delete" type="button" data-action="delete" data-entity="${entity}" data-id="${id}">🗑 Eliminar</button>
  `;
}

// Pinta una tabla reutilizable para categorias y productos.
function renderEntityTable({ ariaLabel, headers, rows }) {
  cardsGrid.classList.add('table-mode');
  cardsGrid.innerHTML = `
    <div class="entity-table-wrap">
      <table class="entity-table" aria-label="${ariaLabel}">
        <thead>
          <tr>
            ${headers.map((header) => `<th>${header}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${rows.join('')}
        </tbody>
      </table>
    </div>
  `;
}

function renderStatusCard(message) {
  cardsGrid.innerHTML = `<article class="entity-card"><p>${message}</p></article>`;
  cardsGrid.classList.remove('table-mode');
}

function renderCategoriaCards(items) {
  const rows = items.map((item) => `
    <tr>
      <td><span class="table-id">#${item.id}</span></td>
      <td>${item.nombre}</td>
      <td>${item.descripcion || 'Sin descripción'}</td>
      <td class="table-actions">${renderActionButtons('categoria', item.id)}</td>
    </tr>
  `);

  renderEntityTable({
    ariaLabel: 'Tabla de categorías',
    headers: ['ID', 'Nombre', 'Descripción', 'Acciones'],
    rows
  });
}

function renderProductoCards(items) {
  const rows = items.map((item) => `
    <tr>
      <td><span class="table-id">#${item.id}</span></td>
      <td>${item.nombre}</td>
      <td>$${Number(item.precio || 0).toFixed(2)}</td>
      <td><span class="table-pill">${item.categoria_nombre || item.categoria_id || 'Sin categoría'}</span></td>
      <td class="table-actions">${renderActionButtons('producto', item.id)}</td>
    </tr>
  `);

  renderEntityTable({
    ariaLabel: 'Tabla de productos',
    headers: ['ID', 'Producto', 'Precio', 'Categoría', 'Acciones'],
    rows
  });
}

async function fetchRecord(entity, id) {
  const list = entity === 'categoria' ? await window.fetchCategorias() : await window.fetchProductos();
  return list.find((item) => String(item.id) === String(id));
}

// Muestra la confirmacion visual antes de borrar un registro.
function requestDeleteConfirmation(message) {
  if (!confirmDeleteModal) {
    return Promise.resolve(false);
  }

  confirmDeleteMessage.textContent = message;

  return new Promise((resolve) => {
    let settled = false;

    const cleanup = () => {
      confirmDeleteAccept.removeEventListener('click', onAccept);
      confirmDeleteCancel.removeEventListener('click', onCancel);
      confirmModalElement.removeEventListener('hidden.bs.modal', onHidden);
    };

    const settle = (value) => {
      if (settled) {
        return;
      }
      settled = true;
      cleanup();
      resolve(value);
    };

    const onAccept = () => {
      settle(true);
      confirmDeleteModal.hide();
    };

    const onCancel = () => {
      settle(false);
    };

    const onHidden = () => {
      settle(false);
    };

    confirmDeleteAccept.addEventListener('click', onAccept);
    confirmDeleteCancel.addEventListener('click', onCancel);
    confirmModalElement.addEventListener('hidden.bs.modal', onHidden);

    confirmDeleteModal.show();
  });
}

async function handleDelete(entity, id) {
  const confirmed = await requestDeleteConfirmation(`¿Eliminar este ${entity === 'categoria' ? 'registro' : 'producto'}?`);
  if (!confirmed) {
    return;
  }

  await api(uiText[entity].endpoint, 'DELETE', { id });
  await refreshCurrentView();
}

async function handleEdit(entity, id) {
  const record = await fetchRecord(entity, id);
  if (!record) {
    return;
  }

  openModal(entity, 'edit', record);
}

function handleCreate(entity) {
  openModal(entity, 'create');
}

// Cambia entre dashboard, categorias y productos.
async function loadView(viewName) {
  currentView = viewName;
  navButtons.forEach((button) => button.classList.toggle('active', button.dataset.view === viewName));
  panelTitle.textContent = views[viewName].title;

  const isDashboard = viewName === 'dashboard';
  setViewButtonsVisibility(isDashboard);

  if (!isDashboard) {
    closeModal();
  }

  if (isDashboard) {
    await views.dashboard.loader();
    return;
  }

  currentEntity = viewName === 'categorias' ? 'categoria' : 'producto';
  entityActionButton.textContent = uiText[currentEntity].action;

  let data;
  try {
    data = await views[viewName].loader();
  } catch (error) {
    if (error.status === 401) {
      window.location.href = 'index.html';
      return;
    }

    renderStatusCard(error.message);
    return;
  }

  if (!data.length) {
    renderStatusCard('No hay registros para mostrar.');
    return;
  }

  if (viewName === 'categorias') {
    renderCategoriaCards(data);
  } else {
    renderProductoCards(data);
  }
}

navButtons.forEach((button) => button.addEventListener('click', () => loadView(button.dataset.view)));

entityActionButton.addEventListener('click', () => handleCreate(currentEntity));

quickButtons.forEach((button) => {
  button.addEventListener('click', async () => {
    if (button.dataset.quickAction === 'producto') {
      await loadView('productos');
      handleCreate('producto');
      return;
    }

    if (button.dataset.quickAction === 'categoria') {
      await loadView('categorias');
      handleCreate('categoria');
      return;
    }

    if (button.dataset.view) {
      await loadView(button.dataset.view);
    }
  });
});

cardsGrid.addEventListener('click', async (event) => {
  const actionButton = event.target.closest('[data-action]');
  if (!actionButton) {
    return;
  }

  const { action, entity, id } = actionButton.dataset;
  if (action === 'edit') {
    await handleEdit(entity, id);
  }

  if (action === 'delete') {
    await handleDelete(entity, id);
  }
});

crudCancel.addEventListener('click', closeModal);

crudForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  crudStatus.textContent = 'Guardando...';
  clearFieldErrors();

  const payload = {
    id: crudId.value ? Number(crudId.value) : undefined,
    nombre: crudNombre.value.trim(),
    descripcion: crudDescripcion.value.trim() || null,
    precio: crudPrecio.value ? Number(crudPrecio.value) : 0,
    categoria_id: crudCategoria.value ? Number(crudCategoria.value) : null
  };

  try {
    if (currentEntity === 'categoria') {
      delete payload.precio;
      delete payload.categoria_id;
    } else {
      delete payload.descripcion;
    }

    await api(uiText[currentEntity].endpoint, currentMode === 'create' ? 'POST' : 'PUT', payload);
    crudStatus.textContent = 'Guardado correctamente';
    closeModal();
    await refreshCurrentView();
  } catch (error) {
    crudStatus.textContent = error.message;
    if (error.status === 401) {
      window.location.href = 'index.html';
      return;
    }

    if (error.errors) {
      showFieldErrors(error.errors);
    }
  }
});

(async () => {
  try {
    await sessionCheck();
    await loadView(currentView);
  } catch (error) {
    window.location.href = 'index.html';
  }
})();
