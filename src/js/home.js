import { getAllSolutions, getSolution, formatDate, formatFileSize } from './db.js';
import { icons } from './icons.js';
import { openModal, closeModal } from './modal.js';

let allSolutions = [];

export async function renderHome(container) {
  allSolutions = await getAllSolutions();

  container.innerHTML = `
    <div class="page-enter">
      <div class="hero">
        <h1>产品解决方案</h1>
        <p>浏览和查看所有产品解决方案文档</p>
      </div>
      <div class="search-bar">
        ${icons.search}
        <input type="text" id="search-input" placeholder="搜索解决方案..." />
      </div>
      <div class="solutions-grid" id="solutions-grid">
        ${renderCards(allSolutions)}
      </div>
    </div>
  `;

  container.querySelector('#search-input').addEventListener('input', (e) => {
    const keyword = e.target.value.trim().toLowerCase();
    const filtered = keyword
      ? allSolutions.filter(
          (s) =>
            s.title.toLowerCase().includes(keyword) ||
            s.description.toLowerCase().includes(keyword)
        )
      : allSolutions;
    document.getElementById('solutions-grid').innerHTML = renderCards(filtered);
    bindCardClicks();
  });

  bindCardClicks();
}

function renderCards(solutions) {
  if (solutions.length === 0) {
    return `
      <div class="empty-state" style="grid-column: 1 / -1;">
        ${icons.inbox}
        <h3>暂无解决方案</h3>
        <p>前往后台管理添加您的第一个产品解决方案</p>
      </div>
    `;
  }

  return solutions
    .map(
      (s) => `
    <div class="solution-card" data-id="${s.id}">
      ${
        s.coverImage
          ? `<img class="card-image" src="${s.coverImage}" alt="${s.title}" />`
          : `<div class="card-image-placeholder">${icons.layers}</div>`
      }
      <div class="card-body">
        <h3>${escapeHtml(s.title)}</h3>
        <p>${escapeHtml(s.description)}</p>
      </div>
      <div class="card-meta">
        <span>${formatDate(s.createdAt)}</span>
        ${
          s.attachments && s.attachments.length > 0
            ? `<span class="card-attachments">${icons.paperclip} ${s.attachments.length} 个附件</span>`
            : ''
        }
      </div>
    </div>
  `
    )
    .join('');
}

function bindCardClicks() {
  document.querySelectorAll('.solution-card').forEach((card) => {
    card.addEventListener('click', async () => {
      const id = card.dataset.id;
      const solution = await getSolution(id);
      if (solution) showDetail(solution);
    });
  });
}

function showDetail(solution) {
  const html = `
    <div class="modal-header">
      ${
        solution.coverImage
          ? `<img class="modal-cover" src="${solution.coverImage}" alt="${solution.title}" />`
          : `<div class="modal-cover-placeholder">${icons.layers}</div>`
      }
      <button class="modal-close" onclick="document.getElementById('modal-overlay').classList.add('hidden'); document.body.style.overflow='';">
        ${icons.close}
      </button>
    </div>
    <div class="modal-body">
      <h2>${escapeHtml(solution.title)}</h2>
      <div class="modal-date">${formatDate(solution.createdAt)}</div>
      <div class="modal-description">${escapeHtml(solution.description)}</div>
      ${
        solution.attachments && solution.attachments.length > 0
          ? `
        <div class="attachments-section">
          <h4>${icons.paperclip} 附件文档</h4>
          <div class="attachment-list">
            ${solution.attachments
              .map(
                (att, i) => `
              <div class="attachment-item">
                <div class="attachment-icon ${getFileTypeClass(att.name)}">${getFileTypeLabel(att.name)}</div>
                <div class="attachment-info">
                  <div class="attachment-name">${escapeHtml(att.name)}</div>
                  <div class="attachment-size">${formatFileSize(att.size || 0)}</div>
                </div>
                <button class="attachment-download" data-solution-id="${solution.id}" data-index="${i}">
                  下载
                </button>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      `
          : ''
      }
    </div>
  `;

  openModal(html);

  document.querySelectorAll('.attachment-download').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = parseInt(btn.dataset.index);
      const att = solution.attachments[idx];
      downloadAttachment(att);
    });
  });
}

function downloadAttachment(att) {
  const link = document.createElement('a');
  link.href = att.data;
  link.download = att.name;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function getFileTypeClass(filename) {
  const ext = filename.split('.').pop().toLowerCase();
  if (['doc', 'docx'].includes(ext)) return 'doc';
  if (['ppt', 'pptx'].includes(ext)) return 'ppt';
  return 'default';
}

function getFileTypeLabel(filename) {
  const ext = filename.split('.').pop().toLowerCase();
  if (['doc', 'docx'].includes(ext)) return 'DOC';
  if (['ppt', 'pptx'].includes(ext)) return 'PPT';
  return 'FILE';
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
