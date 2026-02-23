import { renderHome } from './home.js';
import { renderAdmin, renderForm } from './admin.js';

const pageContainer = document.getElementById('page-container');

function updateActiveNav(page) {
  document.querySelectorAll('.nav-link').forEach((link) => {
    link.classList.toggle('active', link.dataset.page === page);
  });
}

async function router() {
  const hash = window.location.hash || '#/';
  const path = hash.slice(1);

  if (path === '/' || path === '') {
    updateActiveNav('home');
    await renderHome(pageContainer);
  } else if (path === '/admin') {
    updateActiveNav('admin');
    await renderAdmin(pageContainer);
  } else if (path === '/admin/new') {
    updateActiveNav('admin');
    await renderForm(pageContainer);
  } else if (path.startsWith('/admin/edit/')) {
    updateActiveNav('admin');
    const id = path.split('/admin/edit/')[1];
    await renderForm(pageContainer, id);
  } else {
    updateActiveNav('home');
    await renderHome(pageContainer);
  }
}

window.addEventListener('hashchange', router);
window.addEventListener('DOMContentLoaded', router);

router();
