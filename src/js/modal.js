const overlay = () => document.getElementById('modal-overlay');
const content = () => document.getElementById('modal-content');

export function openModal(html) {
  content().innerHTML = html;
  overlay().classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

export function closeModal() {
  overlay().classList.add('hidden');
  document.body.style.overflow = '';
}

document.addEventListener('click', (e) => {
  if (e.target === overlay()) {
    closeModal();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !overlay().classList.contains('hidden')) {
    closeModal();
  }
});
