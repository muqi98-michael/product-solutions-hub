import {
  getAllSolutions,
  getSolution,
  saveSolution,
  deleteSolution,
  generateId,
  fileToBase64,
  formatDate,
  formatFileSize,
} from './db.js';
import { icons } from './icons.js';
import { showToast } from './toast.js';
import { openModal, closeModal } from './modal.js';

export async function renderAdmin(container) {
  const solutions = await getAllSolutions();

  container.innerHTML = `
    <div class="page-enter">
      <div class="admin-header">
        <h1>后台管理</h1>
        <a href="#/admin/new" class="btn btn-primary">
          ${icons.plus} 新增作品
        </a>
      </div>
      ${
        solutions.length === 0
          ? `
        <div class="admin-table-wrap">
          <div class="empty-state">
            ${icons.inbox}
            <h3>暂无作品</h3>
            <p>点击"新增作品"开始上传您的产品解决方案</p>
          </div>
        </div>
      `
          : `
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th style="width: 60px">#</th>
                <th style="width: 80px">封面</th>
                <th>标题</th>
                <th style="width: 120px">附件</th>
                <th style="width: 120px">创建时间</th>
                <th style="width: 160px">操作</th>
              </tr>
            </thead>
            <tbody>
              ${solutions
                .map(
                  (s, i) => `
                <tr>
                  <td>${i + 1}</td>
                  <td>
                    ${
                      s.coverImage
                        ? `<img class="table-thumb" src="${s.coverImage}" alt="" />`
                        : `<div class="table-thumb-placeholder">${icons.image}</div>`
                    }
                  </td>
                  <td><span class="table-title">${escapeHtml(s.title)}</span></td>
                  <td>${s.attachments ? s.attachments.length + ' 个文件' : '无'}</td>
                  <td>${formatDate(s.createdAt)}</td>
                  <td>
                    <div class="table-actions">
                      <a href="#/admin/edit/${s.id}" class="btn btn-secondary btn-sm">
                        ${icons.edit} 编辑
                      </a>
                      <button class="btn btn-danger btn-sm" data-delete-id="${s.id}" data-delete-title="${escapeHtml(s.title)}">
                        ${icons.trash} 删除
                      </button>
                    </div>
                  </td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      `
      }
    </div>
  `;

  container.querySelectorAll('[data-delete-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      confirmDelete(btn.dataset.deleteId, btn.dataset.deleteTitle);
    });
  });
}

function confirmDelete(id, title) {
  const html = `
    <div class="confirm-dialog">
      ${icons.warning}
      <h3>确认删除</h3>
      <p>确定要删除「${title}」吗？此操作不可撤销。</p>
      <div class="confirm-actions">
        <button class="btn btn-secondary" id="cancel-delete">取消</button>
        <button class="btn btn-primary" style="background: var(--danger);" id="confirm-delete">确认删除</button>
      </div>
    </div>
  `;

  openModal(html);

  document.getElementById('cancel-delete').addEventListener('click', closeModal);
  document.getElementById('confirm-delete').addEventListener('click', async () => {
    await deleteSolution(id);
    closeModal();
    showToast('删除成功');
    renderAdmin(document.getElementById('page-container'));
  });
}

export async function renderForm(container, editId = null) {
  let existing = null;
  if (editId) {
    existing = await getSolution(editId);
    if (!existing) {
      container.innerHTML = '<div class="empty-state"><h3>作品不存在</h3></div>';
      return;
    }
  }

  container.innerHTML = `
    <div class="form-page page-enter">
      <h1>${existing ? '编辑作品' : '新增作品'}</h1>
      <div class="form-card">
        <form id="solution-form">
          <div class="form-group">
            <label>标题 <span class="required">*</span></label>
            <input type="text" class="form-input" id="form-title" placeholder="请输入作品标题" value="${existing ? escapeHtml(existing.title) : ''}" required />
          </div>

          <div class="form-group">
            <label>描述 <span class="required">*</span></label>
            <textarea class="form-input" id="form-description" placeholder="请输入作品描述">${existing ? escapeHtml(existing.description) : ''}</textarea>
          </div>

          <div class="form-group">
            <label>封面图片</label>
            <div class="upload-zone" id="image-upload-zone">
              ${icons.image}
              <p>点击或拖拽上传封面图片</p>
              <span class="upload-hint">支持 JPG、PNG、GIF、WebP，最大 5MB</span>
              <input type="file" id="image-input" accept="image/*" />
            </div>
            <div class="upload-preview" id="image-preview">
              ${
                existing && existing.coverImage
                  ? `
                <div class="preview-image">
                  <img src="${existing.coverImage}" alt="封面预览" />
                  <button type="button" class="preview-remove" id="remove-image">&times;</button>
                </div>
              `
                  : ''
              }
            </div>
          </div>

          <div class="form-group">
            <label>附件文档</label>
            <div class="upload-zone" id="attachment-upload-zone">
              ${icons.upload}
              <p>点击或拖拽上传附件</p>
              <span class="upload-hint">支持 Word (.doc/.docx) 和 PowerPoint (.ppt/.pptx)，最大 20MB</span>
              <input type="file" id="attachment-input" accept=".doc,.docx,.ppt,.pptx" multiple />
            </div>
            <div class="preview-files" id="attachment-preview">
              ${
                existing && existing.attachments
                  ? existing.attachments
                      .map(
                        (att, i) => `
                <div class="preview-file" data-index="${i}">
                  <div class="preview-file-icon ${getFileTypeClass(att.name)}">${getFileTypeLabel(att.name)}</div>
                  <span class="preview-file-name">${escapeHtml(att.name)} (${formatFileSize(att.size || 0)})</span>
                  <button type="button" class="preview-file-remove" data-remove-att="${i}">
                    ${icons.close}
                  </button>
                </div>
              `
                      )
                      .join('')
                  : ''
              }
            </div>
          </div>

          <div class="form-actions">
            <button type="submit" class="btn btn-primary" id="submit-btn">
              ${existing ? '保存修改' : '创建作品'}
            </button>
            <a href="#/admin" class="btn btn-secondary">取消</a>
          </div>
        </form>
      </div>
    </div>
  `;

  initFormHandlers(existing);
}

function initFormHandlers(existing) {
  let coverImageData = existing?.coverImage || null;
  let attachments = existing?.attachments ? [...existing.attachments] : [];
  let newAttachmentFiles = [];

  const imageZone = document.getElementById('image-upload-zone');
  const imageInput = document.getElementById('image-input');
  const imagePreview = document.getElementById('image-preview');
  const attZone = document.getElementById('attachment-upload-zone');
  const attInput = document.getElementById('attachment-input');
  const attPreview = document.getElementById('attachment-preview');

  // Image upload
  imageZone.addEventListener('click', () => imageInput.click());
  setupDragDrop(imageZone, handleImageFiles);
  imageInput.addEventListener('change', () => handleImageFiles(imageInput.files));

  function handleImageFiles(files) {
    if (!files || !files.length) return;
    const file = files[0];

    if (file.size > 5 * 1024 * 1024) {
      showToast('图片大小不能超过 5MB', 'error');
      return;
    }

    fileToBase64(file).then((data) => {
      coverImageData = data;
      imagePreview.innerHTML = `
        <div class="preview-image">
          <img src="${data}" alt="封面预览" />
          <button type="button" class="preview-remove" id="remove-image">&times;</button>
        </div>
      `;
      document.getElementById('remove-image').addEventListener('click', () => {
        coverImageData = null;
        imagePreview.innerHTML = '';
      });
    });
  }

  imagePreview.addEventListener('click', (e) => {
    if (e.target.id === 'remove-image' || e.target.closest('#remove-image')) {
      coverImageData = null;
      imagePreview.innerHTML = '';
    }
  });

  // Attachment upload
  attZone.addEventListener('click', () => attInput.click());
  setupDragDrop(attZone, handleAttachmentFiles);
  attInput.addEventListener('change', () => handleAttachmentFiles(attInput.files));

  function handleAttachmentFiles(files) {
    if (!files || !files.length) return;
    const validExts = ['doc', 'docx', 'ppt', 'pptx'];

    Array.from(files).forEach((file) => {
      const ext = file.name.split('.').pop().toLowerCase();
      if (!validExts.includes(ext)) {
        showToast(`不支持的文件格式: ${file.name}`, 'error');
        return;
      }
      if (file.size > 20 * 1024 * 1024) {
        showToast(`文件过大: ${file.name}`, 'error');
        return;
      }
      newAttachmentFiles.push(file);
      renderAttachmentPreview();
    });
  }

  function renderAttachmentPreview() {
    const allItems = [
      ...attachments.map((att, i) => ({
        name: att.name,
        size: att.size || 0,
        isExisting: true,
        index: i,
      })),
      ...newAttachmentFiles.map((file, i) => ({
        name: file.name,
        size: file.size,
        isExisting: false,
        index: i,
      })),
    ];

    attPreview.innerHTML = allItems
      .map(
        (item, globalIdx) => `
      <div class="preview-file">
        <div class="preview-file-icon ${getFileTypeClass(item.name)}">${getFileTypeLabel(item.name)}</div>
        <span class="preview-file-name">${escapeHtml(item.name)} (${formatFileSize(item.size)})</span>
        <button type="button" class="preview-file-remove" data-global-idx="${globalIdx}" data-existing="${item.isExisting}" data-idx="${item.index}">
          ${icons.close}
        </button>
      </div>
    `
      )
      .join('');

    attPreview.querySelectorAll('.preview-file-remove').forEach((btn) => {
      btn.addEventListener('click', () => {
        const isExisting = btn.dataset.existing === 'true';
        const idx = parseInt(btn.dataset.idx);
        if (isExisting) {
          attachments.splice(idx, 1);
        } else {
          newAttachmentFiles.splice(idx, 1);
        }
        renderAttachmentPreview();
      });
    });
  }

  // Remove existing attachment binding
  attPreview.querySelectorAll('[data-remove-att]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.removeAtt);
      attachments.splice(idx, 1);
      renderAttachmentPreview();
    });
  });

  // Form submit
  document.getElementById('solution-form').addEventListener('submit', async (e) => {
    e.preventDefault();

    const title = document.getElementById('form-title').value.trim();
    const description = document.getElementById('form-description').value.trim();

    if (!title) {
      showToast('请输入标题', 'error');
      return;
    }
    if (!description) {
      showToast('请输入描述', 'error');
      return;
    }

    const submitBtn = document.getElementById('submit-btn');
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner"></span> 保存中...';

    try {
      const processedNewAttachments = await Promise.all(
        newAttachmentFiles.map(async (file) => {
          const data = await fileToBase64(file);
          return { name: file.name, size: file.size, type: file.type, data };
        })
      );

      const allAttachments = [...attachments, ...processedNewAttachments];

      const solution = {
        id: existing?.id || generateId(),
        title,
        description,
        coverImage: coverImageData,
        attachments: allAttachments,
        createdAt: existing?.createdAt || Date.now(),
        updatedAt: Date.now(),
      };

      await saveSolution(solution);
      showToast(existing ? '修改成功' : '创建成功');
      window.location.hash = '#/admin';
    } catch (err) {
      console.error(err);
      showToast('保存失败，请重试', 'error');
      submitBtn.disabled = false;
      submitBtn.textContent = existing ? '保存修改' : '创建作品';
    }
  });
}

function setupDragDrop(zone, handler) {
  zone.addEventListener('dragover', (e) => {
    e.preventDefault();
    zone.classList.add('dragover');
  });
  zone.addEventListener('dragleave', () => {
    zone.classList.remove('dragover');
  });
  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.classList.remove('dragover');
    handler(e.dataTransfer.files);
  });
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
  div.textContent = str || '';
  return div.innerHTML;
}
