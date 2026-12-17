(function () {
  const state = {
    villages: [],
    today: '',
    publicBaseUrl: 'https://banchqs-lamthuong.vercel.app',
    permitImageDataUrl: null,
    unitPermitImageDataUrl: null,
    lastSubmittedRecord: null,
    loginType: 'admin',
    token: sessionStorage.getItem('chqs_token') || '',
    role: sessionStorage.getItem('chqs_role') || '',
    roleLabel: sessionStorage.getItem('chqs_roleLabel') || '',
    village: sessionStorage.getItem('chqs_village') || '',
    currentItems: [],
    currentUnitNotices: [],
    activeSubtab: 'declarations',
  };

  // Elements - Navigation
  const navTabs = document.querySelectorAll('.nav-tab[data-tab]');
  const navQrBtn = document.getElementById('nav-qr-btn');
  const viewDeclaration = document.getElementById('view-declaration');
  const viewUnitNotice = document.getElementById('view-unit-notice');
  const viewManagement = document.getElementById('view-management');

  // Elements - Unit Notice Form
  const unitNoticeFormCard = document.getElementById('unit-notice-form-card');
  const unitNoticeForm = document.getElementById('unit-notice-form');
  const unitFormError = document.getElementById('unit-form-error');
  const unVillageSelect = document.getElementById('un-village');
  const unStartDateInput = document.getElementById('un-startDate');
  const unReturnDateInput = document.getElementById('un-returnDate');
  const unStartDatePicker = document.getElementById('un-startDatePicker');
  const unReturnDatePicker = document.getElementById('un-returnDatePicker');
  const unUploadBox = document.getElementById('un-upload-box');
  const unPermitImageInput = document.getElementById('un-permitImage');
  const unUploadPreview = document.getElementById('un-upload-preview');
  const unPreviewImg = document.getElementById('un-preview-img');
  const unPreviewName = document.getElementById('un-preview-name');
  const unRemoveImageBtn = document.getElementById('un-remove-image-btn');
  const unSubmitBtn = document.getElementById('un-submit-btn');
  const unitSuccessCard = document.getElementById('unit-notice-success-card');
  const unSuccessId = document.getElementById('un-success-id');
  const unSuccessSummary = document.getElementById('un-success-summary');
  const unNewBtn = document.getElementById('un-new-btn');

  // Elements - Declaration Form
  const declarationFormCard = document.getElementById('declaration-form-card');
  const declarationForm = document.getElementById('declaration-form');
  const formError = document.getElementById('form-error');
  const villageSelect = document.getElementById('village');
  const startDateInput = document.getElementById('startDate');
  const returnDateInput = document.getElementById('returnDate');
  const startDatePicker = document.getElementById('startDatePicker');
  const returnDatePicker = document.getElementById('returnDatePicker');
  const uploadBox = document.getElementById('upload-box');
  const permitImageInput = document.getElementById('permitImage');
  const uploadPreview = document.getElementById('upload-preview');
  const previewImg = document.getElementById('preview-img');
  const previewName = document.getElementById('preview-name');
  const removeImageBtn = document.getElementById('remove-image-btn');
  const submitBtn = document.getElementById('submit-btn');

  // Elements - Declaration Success
  const successCard = document.getElementById('declaration-success-card');
  const successId = document.getElementById('success-id');
  const successSummary = document.getElementById('success-summary');
  const downloadSlipBtn = document.getElementById('download-slip-btn');
  const newDeclarationBtn = document.getElementById('new-declaration-btn');

  // Elements - Management Login
  const loginPanel = document.getElementById('login-panel');
  const loginForm = document.getElementById('login-form');
  const roleBtns = document.querySelectorAll('.role-btn');
  const loginVillageGroup = document.getElementById('login-village-group');
  const loginVillage = document.getElementById('login-village');
  const loginPasswordLabel = document.getElementById('login-password-label');
  const loginPassword = document.getElementById('login-password');
  const loginError = document.getElementById('login-error');

  // Elements - Dashboard
  const dashboardPanel = document.getElementById('dashboard-panel');
  const currentRoleEl = document.getElementById('current-role');
  const currentTodayEl = document.getElementById('current-today');
  const logoutBtn = document.getElementById('logout-btn');
  const exportExcelBtn = document.getElementById('export-excel-btn');
  const showQrBtn = document.getElementById('show-qr-btn');
  const downloadQrDirectBtn = document.getElementById('download-qr-direct-btn');
  const gasConfigBtn = document.getElementById('gas-config-btn');
  const syncStatusBadge = document.getElementById('sync-status-badge');

  // GAS Config Modal
  const gasModal = document.getElementById('gas-modal');
  const gasConfigForm = document.getElementById('gas-config-form');
  const gasUrlInput = document.getElementById('gas-url-input');
  const gasError = document.getElementById('gas-error');
  const gasSuccess = document.getElementById('gas-success');
  const saveGasBtn = document.getElementById('save-gas-btn');
  const disconnectGasBtn = document.getElementById('disconnect-gas-btn');
  const closeGasModal = document.getElementById('close-gas-modal');
  const toggleGasCodeBtn = document.getElementById('toggle-gas-code-btn');
  const gasCodePanel = document.getElementById('gas-code-panel');
  const gasCodeText = document.getElementById('gas-code-text');
  const copyGasCodeBtn = document.getElementById('copy-gas-code-btn');

  // Filters & Table - Declarations
  const filterVillage = document.getElementById('filter-village');
  const filterStatus = document.getElementById('filter-status');
  const filterSearch = document.getElementById('filter-search');
  const declarationsTbody = document.getElementById('declarations-tbody');
  const emptyState = document.getElementById('empty-state');

  // Dashboard Sub-tabs & Unit Notices Table
  const subtabBtns = document.querySelectorAll('.subtab-btn[data-subtab]');
  const subpanelDeclarations = document.getElementById('subpanel-declarations');
  const subpanelUnitNotices = document.getElementById('subpanel-unit-notices');
  const subtabCountDecl = document.getElementById('subtab-count-decl');
  const subtabCountUnit = document.getElementById('subtab-count-unit');
  const unStorageNotice = document.getElementById('un-storage-notice');
  const unFilterVillage = document.getElementById('un-filter-village');
  const unFilterType = document.getElementById('un-filter-type');
  const unFilterSearch = document.getElementById('un-filter-search');
  const unitNoticesTbody = document.getElementById('unit-notices-tbody');
  const unEmptyState = document.getElementById('un-empty-state');

  // Modals
  const imageModal = document.getElementById('image-modal');
  const modalPermitImg = document.getElementById('modal-permit-img');
  const modalImgFallback = document.getElementById('modal-img-fallback');
  const openDriveImgBtn = document.getElementById('open-drive-img-btn');
  const closeImageModal = document.getElementById('close-image-modal');
  const qrModal = document.getElementById('qr-modal');
  const qrImg = document.getElementById('qr-img');
  const qrUrlText = document.getElementById('qr-url-text');
  const downloadQrBtn = document.getElementById('download-qr-btn');
  const closeQrModal = document.getElementById('close-qr-modal');

  // Edit Modal (Admin)
  const editModal = document.getElementById('edit-modal');
  const editForm = document.getElementById('edit-form');
  const editError = document.getElementById('edit-error');
  const closeEditModal = document.getElementById('close-edit-modal');
  const editVillageSelect = document.getElementById('edit-village');
  const editStartDateInput = document.getElementById('edit-startDate');
  const editReturnDateInput = document.getElementById('edit-returnDate');

  async function safeParseResponse(res) {
    const rawText = await res.text();
    try {
      return JSON.parse(rawText);
    } catch (_) {
      throw new Error('Máy chủ trả về phản hồi không hợp lệ. Vui lòng thử lại sau.');
    }
  }

  function formatDateVN(ymd) {
    if (!ymd) return '';
    const parts = ymd.split('-');
    if (parts.length !== 3) return ymd;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }

  function parseVNDateToYMD(dmy) {
    const match = String(dmy || '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (!match) return null;
    const day = Number(match[1]);
    const month = Number(match[2]);
    const year = Number(match[3]);
    const dt = new Date(year, month - 1, day);
    if (
      dt.getFullYear() !== year ||
      dt.getMonth() !== month - 1 ||
      dt.getDate() !== day
    ) {
      return null;
    }
    return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }

  function attachVNDateMask(textInput, pickerInput) {
    textInput.addEventListener('input', () => {
      const digits = textInput.value.replace(/\D/g, '').slice(0, 8);
      let formatted = digits;
      if (digits.length > 4) {
        formatted = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
      } else if (digits.length > 2) {
        formatted = `${digits.slice(0, 2)}/${digits.slice(2)}`;
      }
      textInput.value = formatted;

      const ymd = parseVNDateToYMD(formatted);
      if (ymd && pickerInput) {
        pickerInput.value = ymd;
      }
    });

    if (pickerInput) {
      pickerInput.addEventListener('change', () => {
        if (pickerInput.value) {
          textInput.value = formatDateVN(pickerInput.value);
        }
      });
    }
  }

  attachVNDateMask(startDateInput, startDatePicker);
  attachVNDateMask(returnDateInput, returnDatePicker);
  attachVNDateMask(unStartDateInput, unStartDatePicker);
  attachVNDateMask(unReturnDateInput, unReturnDatePicker);
  attachVNDateMask(editStartDateInput, null);
  attachVNDateMask(editReturnDateInput, null);

  document.querySelectorAll('.date-picker-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const picker = document.getElementById(btn.dataset.target);
      if (!picker) return;
      if (typeof picker.showPicker === 'function') {
        picker.showPicker();
      } else {
        picker.focus();
        picker.click();
      }
    });
  });

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function switchTab(tabName, updateHash = true) {
    navTabs.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    viewDeclaration.classList.toggle('active', tabName === 'declaration');
    if (viewUnitNotice) {
      viewUnitNotice.classList.toggle('active', tabName === 'unit-notice');
    }
    viewManagement.classList.toggle('active', tabName === 'management');

    if (tabName === 'management') {
      if (updateHash && window.location.hash !== '#quan-ly') {
        window.location.hash = 'quan-ly';
      }
      if (state.token) {
        showDashboard();
      } else {
        showLogin();
      }
    } else if (tabName === 'unit-notice') {
      if (updateHash && window.location.hash !== '#don-vi-thong-bao') {
        window.location.hash = 'don-vi-thong-bao';
      }
    } else {
      if (updateHash && window.location.hash !== '#khai-bao') {
        window.location.hash = 'khai-bao';
      }
    }
  }

  function syncTabFromHash() {
    const hash = window.location.hash;
    if (hash === '#quan-ly') {
      switchTab('management', false);
    } else if (hash === '#don-vi-thong-bao') {
      switchTab('unit-notice', false);
    } else {
      switchTab('declaration', false);
    }
  }

  window.addEventListener('hashchange', syncTabFromHash);

  navTabs.forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Load initial config
  async function loadConfig() {
    try {
      const res = await fetch('/api/config');
      const data = await res.json();
      state.villages = data.villages || [];
      state.today = data.today || '';
      if (data.publicBaseUrl) {
        state.publicBaseUrl = String(data.publicBaseUrl).replace(/\/+$/, '');
      }

      state.villages.forEach((v) => {
        [villageSelect, unVillageSelect, filterVillage, unFilterVillage, loginVillage, editVillageSelect].forEach((sel) => {
          if (!sel) return;
          const opt = document.createElement('option');
          opt.value = v;
          opt.textContent = v;
          sel.appendChild(opt);
        });
      });

      if (state.today && !startDateInput.value) {
        startDateInput.value = formatDateVN(state.today);
        if (startDatePicker) startDatePicker.value = state.today;
      }
    } catch (err) {
      console.error('Lỗi tải cấu hình:', err);
    }
  }

  // Image upload + automatic compression (< 500KB)
  async function compressImageUnder500KB(file) {
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

    const img = await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = dataUrl;
    });

    const MAX_BYTES = 480 * 1024;
    let maxDim = 1280;
    let quality = 0.82;
    let resultDataUrl = dataUrl;

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    for (let attempt = 0; attempt < 6; attempt++) {
      let width = img.width;
      let height = img.height;
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }

      canvas.width = width;
      canvas.height = height;
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      resultDataUrl = canvas.toDataURL('image/jpeg', quality);
      const base64Part = resultDataUrl.split(',')[1] || '';
      const approxBytes = Math.ceil((base64Part.length * 3) / 4);

      if (approxBytes <= MAX_BYTES) {
        return { dataUrl: resultDataUrl, sizeKB: Math.round(approxBytes / 1024) };
      }

      quality -= 0.14;
      if (quality < 0.4) {
        quality = 0.65;
        maxDim = Math.round(maxDim * 0.75);
      }
    }

    const finalBytes = Math.ceil(((resultDataUrl.split(',')[1] || '').length * 3) / 4);
    return { dataUrl: resultDataUrl, sizeKB: Math.round(finalBytes / 1024) };
  }

  uploadBox.addEventListener('click', () => permitImageInput.click());

  permitImageInput.addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    hideError(formError);
    previewName.textContent = 'Đang nén ảnh dưới 500KB...';
    uploadPreview.classList.add('visible');

    try {
      const { dataUrl, sizeKB } = await compressImageUnder500KB(file);
      state.permitImageDataUrl = dataUrl;
      previewImg.src = dataUrl;
      previewName.textContent = `${file.name} (đã nén: ${sizeKB} KB)`;
    } catch (err) {
      showError(formError, 'Không thể xử lý ảnh đã chọn. Vui lòng thử ảnh khác.');
      permitImageInput.value = '';
      uploadPreview.classList.remove('visible');
    }
  });

  removeImageBtn.addEventListener('click', () => {
    state.permitImageDataUrl = null;
    permitImageInput.value = '';
    previewImg.src = '';
    uploadPreview.classList.remove('visible');
  });

  // Unit Notice image upload + compression
  if (unUploadBox && unPermitImageInput) {
    unUploadBox.addEventListener('click', () => unPermitImageInput.click());

    unPermitImageInput.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      hideError(unitFormError);
      unPreviewName.textContent = 'Đang nén ảnh dưới 500KB...';
      unUploadPreview.classList.add('visible');

      try {
        const { dataUrl, sizeKB } = await compressImageUnder500KB(file);
        state.unitPermitImageDataUrl = dataUrl;
        unPreviewImg.src = dataUrl;
        unPreviewName.textContent = `${file.name} (đã nén: ${sizeKB} KB)`;
      } catch (err) {
        showError(unitFormError, 'Không thể xử lý ảnh đã chọn. Vui lòng thử ảnh khác.');
        unPermitImageInput.value = '';
        unUploadPreview.classList.remove('visible');
      }
    });

    unRemoveImageBtn.addEventListener('click', () => {
      state.unitPermitImageDataUrl = null;
      unPermitImageInput.value = '';
      unPreviewImg.src = '';
      unUploadPreview.classList.remove('visible');
    });
  }

  // Unit Notice Form Submit
  if (unitNoticeForm) {
    unitNoticeForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      hideError(unitFormError);

      const leaveTypeChecked = unitNoticeForm.querySelector('input[name="unLeaveType"]:checked');
      const rawStart = unStartDateInput.value.trim();
      const rawReturn = unReturnDateInput.value.trim();
      const startDateYMD = rawStart ? parseVNDateToYMD(rawStart) : '';
      const returnDateYMD = rawReturn ? parseVNDateToYMD(rawReturn) : '';

      const payload = {
        unit: unitNoticeForm.unit.value.trim(),
        notifierName: unitNoticeForm.notifierName.value.trim(),
        notifierPhone: unitNoticeForm.notifierPhone.value.trim(),
        fullName: unitNoticeForm.fullName.value.trim(),
        rankPosition: unitNoticeForm.rankPosition.value.trim(),
        village: unitNoticeForm.village.value,
        leaveType: leaveTypeChecked ? leaveTypeChecked.value : 'Nghỉ phép',
        startDate: startDateYMD || '',
        returnDate: returnDateYMD || '',
        permitNumber: unitNoticeForm.permitNumber.value.trim(),
        note: unitNoticeForm.note ? unitNoticeForm.note.value.trim() : '',
        permitImage: state.unitPermitImageDataUrl,
      };

      if (!payload.unit || !payload.notifierName || !payload.notifierPhone || !payload.fullName) {
        showError(unitFormError, 'Vui lòng nhập đầy đủ các mục bắt buộc (*): Đơn vị, Cán bộ/Người thông báo, SĐT liên hệ của đơn vị và Họ tên quân nhân.');
        return;
      }

      if ((rawStart && !startDateYMD) || (rawReturn && !returnDateYMD)) {
        showError(unitFormError, 'Vui lòng nhập Từ ngày / Đến ngày theo đúng định dạng ngày/tháng/năm (ví dụ: 17/12/2026).');
        return;
      }

      if (startDateYMD && returnDateYMD && returnDateYMD < startDateYMD) {
        showError(unitFormError, 'Đến ngày không được nhỏ hơn Từ ngày.');
        return;
      }

      unSubmitBtn.disabled = true;
      unSubmitBtn.textContent = 'Đang gửi thông báo...';

      try {
        const res = await fetch('/api/unit-notices', {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload),
        });
        const data = await safeParseResponse(res);
        if (!res.ok) {
          throw new Error(data.error || 'Không thể gửi thông báo phép.');
        }

        renderUnitNoticeSuccess(data);
      } catch (err) {
        showError(unitFormError, err.message);
      } finally {
        unSubmitBtn.disabled = false;
        unSubmitBtn.textContent = 'Gửi thông báo tới Ban CHQS xã';
      }
    });
  }

  function renderUnitNoticeSuccess(record) {
    unitNoticeFormCard.style.display = 'none';
    unitSuccessCard.classList.add('visible');
    unSuccessId.textContent = record.id;

    const dateRange =
      record.startDate || record.returnDate
        ? `${record.startDate ? formatDateVN(record.startDate) : '---'} &rarr; ${record.returnDate ? formatDateVN(record.returnDate) : '---'}`
        : 'Chưa ghi cụ thể';

    unSuccessSummary.innerHTML = `
      <div class="summary-item"><strong>Đơn vị giải quyết phép</strong>${escapeHtml(record.unit)}</div>
      <div class="summary-item"><strong>Cán bộ / Người thông báo</strong>${escapeHtml(record.notifierName)} (${escapeHtml(record.notifierPhone)})</div>
      <div class="summary-item"><strong>Họ tên quân nhân</strong>${escapeHtml(record.fullName)}</div>
      <div class="summary-item"><strong>Cấp bậc / Chức vụ</strong>${escapeHtml(record.rankPosition || '---')}</div>
      <div class="summary-item"><strong>Thôn / Bản về nghỉ</strong>${escapeHtml(record.village || 'Chưa chọn')}</div>
      <div class="summary-item"><strong>Loại nghỉ</strong>${escapeHtml(record.leaveType)}</div>
      <div class="summary-item"><strong>Thời gian nghỉ</strong>${dateRange}</div>
      <div class="summary-item"><strong>Số giấy phép / Quyết định</strong>${escapeHtml(record.permitNumber || '---')}</div>
      ${
        record.note
          ? `<div class="summary-item full-width"><strong>Ghi chú / Nội dung gửi Ban CHQS xã</strong><div class="summary-note-text">${escapeHtml(record.note)}</div></div>`
          : ''
      }
    `;
  }

  if (unNewBtn) {
    unNewBtn.addEventListener('click', () => {
      unitNoticeForm.reset();
      if (unStartDatePicker) unStartDatePicker.value = '';
      if (unReturnDatePicker) unReturnDatePicker.value = '';
      state.unitPermitImageDataUrl = null;
      unPermitImageInput.value = '';
      unPreviewImg.src = '';
      unUploadPreview.classList.remove('visible');
      hideError(unitFormError);
      unitSuccessCard.classList.remove('visible');
      unitNoticeFormCard.style.display = 'block';
    });
  }

  function showError(el, msg) {
    el.textContent = msg;
    el.classList.add('visible');
  }

  function hideError(el) {
    el.textContent = '';
    el.classList.remove('visible');
  }

  // Declaration Form Submit
  declarationForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideError(formError);

    const leaveTypeChecked = declarationForm.querySelector('input[name="leaveType"]:checked');
    const startDateYMD = parseVNDateToYMD(declarationForm.startDate.value);
    const returnDateYMD = parseVNDateToYMD(declarationForm.returnDate.value);

    const payload = {
      fullName: declarationForm.fullName.value.trim(),
      rankPosition: declarationForm.rankPosition.value.trim(),
      unit: declarationForm.unit.value.trim(),
      village: declarationForm.village.value,
      phone: declarationForm.phone.value.trim(),
      leaveType: leaveTypeChecked ? leaveTypeChecked.value : 'Nghỉ phép năm',
      startDate: startDateYMD || '',
      returnDate: returnDateYMD || '',
      permitNumber: declarationForm.permitNumber.value.trim(),
      senderNote: declarationForm.senderNote ? declarationForm.senderNote.value.trim() : '',
      permitImage: state.permitImageDataUrl,
    };

    if (
      !payload.fullName ||
      !payload.rankPosition ||
      !payload.unit ||
      !payload.village ||
      !payload.phone ||
      !declarationForm.startDate.value.trim() ||
      !declarationForm.returnDate.value.trim() ||
      !payload.permitNumber
    ) {
      showError(formError, 'Vui lòng điền đầy đủ tất cả các trường thông tin bắt buộc (*).');
      return;
    }

    if (!startDateYMD || !returnDateYMD) {
      showError(formError, 'Vui lòng nhập ngày bắt đầu và ngày phải trả phép theo đúng định dạng ngày/tháng/năm (ví dụ: 15/12/2026).');
      return;
    }

    if (payload.returnDate < payload.startDate) {
      showError(formError, 'Ngày phải trả phép không được nhỏ hơn ngày bắt đầu nghỉ phép.');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Đang gửi khai báo...';

    try {
      const res = await fetch('/api/declarations', {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
      });
      const data = await safeParseResponse(res);
      if (!res.ok) {
        throw new Error(data.error || 'Không thể gửi khai báo.');
      }

      state.lastSubmittedRecord = data;
      renderSuccessPanel(data);
    } catch (err) {
      showError(formError, err.message);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Gửi khai báo';
    }
  });

  function renderSuccessPanel(record) {
    declarationFormCard.style.display = 'none';
    successCard.classList.add('visible');
    successId.textContent = record.id;

    successSummary.innerHTML = `
      <div class="summary-item"><strong>Họ và tên chiến sĩ</strong>${escapeHtml(record.fullName)}</div>
      <div class="summary-item"><strong>Cấp bậc, chức vụ</strong>${escapeHtml(record.rankPosition)}</div>
      <div class="summary-item"><strong>Đơn vị công tác</strong>${escapeHtml(record.unit)}</div>
      <div class="summary-item"><strong>Thôn cư trú</strong>${escapeHtml(record.village)}</div>
      <div class="summary-item"><strong>Số điện thoại</strong>${escapeHtml(record.phone)}</div>
      <div class="summary-item"><strong>Hình thức nghỉ</strong>${escapeHtml(record.leaveType)}</div>
      <div class="summary-item"><strong>Thời gian nghỉ phép</strong>${formatDateVN(record.startDate)} &rarr; ${formatDateVN(record.returnDate)}</div>
      <div class="summary-item"><strong>Số giấy nghỉ phép</strong>${escapeHtml(record.permitNumber)}</div>
      ${
        record.senderNote
          ? `<div class="summary-item full-width"><strong>Ghi chú / Nội dung gửi Ban CHQS xã</strong><div class="summary-note-text">${escapeHtml(record.senderNote)}</div></div>`
          : ''
      }
    `;
  }

  newDeclarationBtn.addEventListener('click', () => {
    declarationForm.reset();
    if (state.today) {
      startDateInput.value = formatDateVN(state.today);
      if (startDatePicker) startDatePicker.value = state.today;
    }
    if (returnDatePicker) returnDatePicker.value = '';
    state.permitImageDataUrl = null;
    uploadPreview.classList.remove('visible');
    hideError(formError);
    successCard.classList.remove('visible');
    declarationFormCard.style.display = 'block';
  });

  // Generate & Download Confirmation Slip (PNG via Canvas)
  downloadSlipBtn.addEventListener('click', () => {
    const rec = state.lastSubmittedRecord;
    if (!rec) return;

    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = rec.senderNote ? 1180 : 1120;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#1B4D3E';
    ctx.lineWidth = 10;
    ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);

    ctx.strokeStyle = '#F4C430';
    ctx.lineWidth = 3;
    ctx.strokeRect(32, 32, canvas.width - 64, canvas.height - 64);

    ctx.fillStyle = '#1B4D3E';
    ctx.fillRect(34, 34, canvas.width - 68, 145);

    ctx.fillStyle = '#F4C430';
    ctx.font = 'bold 20px Segoe UI, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BAN CHỈ HUY QUÂN SỰ XÃ LÂM THƯỢNG', canvas.width / 2, 78);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 28px Segoe UI, Arial, sans-serif';
    ctx.fillText('PHIẾU XÁC NHẬN ĐÃ KHAI BÁO NGHỈ PHÉP', canvas.width / 2, 122);

    ctx.fillStyle = '#F4C430';
    ctx.font = '16px Segoe UI, Arial, sans-serif';
    ctx.fillText(`Mã hồ sơ: ${rec.id}`, canvas.width / 2, 156);

    const rows = [
      ['Họ và tên chiến sĩ:', rec.fullName],
      ['Cấp bậc, chức vụ:', rec.rankPosition],
      ['Đơn vị công tác:', rec.unit],
      ['Thôn cư trú:', rec.village],
      ['Số điện thoại liên hệ:', rec.phone],
      ['Hình thức nghỉ:', rec.leaveType],
      ['Số giấy nghỉ phép:', rec.permitNumber],
      ['Ngày bắt đầu nghỉ phép:', formatDateVN(rec.startDate)],
      ['Ngày phải trả phép:', formatDateVN(rec.returnDate)],
      ['Thời gian khai báo:', new Date(rec.createdAt).toLocaleString('vi-VN')],
    ];
    if (rec.senderNote) {
      rows.push(['Ghi chú gửi Ban CHQS:', rec.senderNote.replace(/\s+/g, ' ').slice(0, 62)]);
    }

    let y = 235;
    ctx.textAlign = 'left';
    rows.forEach(([label, val], idx) => {
      if (idx % 2 === 0) {
        ctx.fillStyle = '#F4F7F5';
        ctx.fillRect(60, y - 28, canvas.width - 120, 46);
      }
      ctx.fillStyle = '#4A5D55';
      ctx.font = 'bold 19px Segoe UI, Arial, sans-serif';
      ctx.fillText(label, 80, y);

      ctx.fillStyle = '#111827';
      ctx.font = '600 19px Segoe UI, Arial, sans-serif';
      ctx.fillText(String(val || ''), 340, y);
      y += 52;
    });

    y += 24;
    ctx.fillStyle = '#FFFBEB';
    ctx.fillRect(60, y, canvas.width - 120, 140);
    ctx.strokeStyle = '#D9A814';
    ctx.lineWidth = 2;
    ctx.strokeRect(60, y, canvas.width - 120, 140);

    ctx.fillStyle = '#1B4D3E';
    ctx.font = 'bold 20px Segoe UI, Arial, sans-serif';
    ctx.fillText('NHẮC NHỞ CHẤP HÀNH KỶ LUẬT:', 84, y + 38);

    ctx.fillStyle = '#1F2937';
    ctx.font = '18px Segoe UI, Arial, sans-serif';
    ctx.fillText('Đề nghị đồng chí chấp hành nghiêm kỷ luật quân đội và quy định', 84, y + 74);
    ctx.fillText('địa phương trong thời gian nghỉ phép; trả phép đúng thời hạn.', 84, y + 104);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#1B4D3E';
    ctx.font = 'bold 18px Segoe UI, Arial, sans-serif';
    ctx.fillText('XÁC NHẬN CỦA HỆ THỐNG BAN CHQS XÃ LÂM THƯỢNG', canvas.width / 2, canvas.height - 120);
    ctx.fillStyle = '#55645E';
    ctx.font = 'italic 16px Segoe UI, Arial, sans-serif';
    ctx.fillText('Phiếu được xuất tự động từ Hệ thống Khai báo Quân nhân Nghỉ phép', canvas.width / 2, canvas.height - 88);

    const link = document.createElement('a');
    link.download = `Phieu-xac-nhan-khai-bao-${rec.id}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  });

  // ==================== 2-LEVEL LOGIN & ROLE MANAGEMENT ====================
  function setLoginMode(type) {
    state.loginType = type;
    roleBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.loginType === type);
    });
    hideError(loginError);

    if (type === 'village_leader') {
      loginVillageGroup.style.display = 'flex';
      loginVillage.required = true;
      loginPasswordLabel.textContent = 'Mã truy cập của thôn';
      loginPassword.placeholder = 'Nhập mã truy cập của thôn...';
    } else {
      loginVillageGroup.style.display = 'none';
      loginVillage.required = false;
      loginPasswordLabel.textContent = 'Mật khẩu quản trị';
      loginPassword.placeholder = 'Nhập mật khẩu quản trị...';
    }
  }

  roleBtns.forEach((btn) => {
    btn.addEventListener('click', () => setLoginMode(btn.dataset.loginType));
  });

  function showLogin() {
    loginPanel.style.display = 'block';
    dashboardPanel.style.display = 'none';
  }

  function showDashboard() {
    loginPanel.style.display = 'none';
    dashboardPanel.style.display = 'block';
    currentRoleEl.textContent = state.roleLabel || 'Cán bộ Ban CHQS xã';

    const isAdmin = state.role === 'admin';
    exportExcelBtn.style.display = isAdmin ? 'inline-flex' : 'none';
    showQrBtn.style.display = 'inline-flex';
    downloadQrDirectBtn.style.display = 'inline-flex';
    gasConfigBtn.style.display = isAdmin ? 'inline-flex' : 'none';

    if (isAdmin) {
      filterVillage.disabled = false;
      if (unFilterVillage) unFilterVillage.disabled = false;
    } else {
      filterVillage.value = state.village;
      filterVillage.disabled = true;
      if (unFilterVillage) {
        unFilterVillage.value = state.village;
        unFilterVillage.disabled = true;
      }
    }

    switchDashboardSubtab(state.activeSubtab || 'declarations');
    loadDeclarations();
    loadUnitNotices();
  }

  function switchDashboardSubtab(subtab) {
    state.activeSubtab = subtab;
    subtabBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.subtab === subtab);
    });
    if (subpanelDeclarations) {
      subpanelDeclarations.classList.toggle('active', subtab === 'declarations');
    }
    if (subpanelUnitNotices) {
      subpanelUnitNotices.classList.toggle('active', subtab === 'unit-notices');
    }
    if (exportExcelBtn) {
      exportExcelBtn.textContent =
        subtab === 'unit-notices' ? 'Xuất Excel Đơn vị báo phép' : 'Xuất báo cáo Excel';
    }
  }

  subtabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      switchDashboardSubtab(btn.dataset.subtab);
      if (btn.dataset.subtab === 'unit-notices') {
        loadUnitNotices();
      } else {
        loadDeclarations();
      }
    });
  });

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideError(loginError);

    if (state.loginType === 'village_leader' && !loginVillage.value) {
      showError(loginError, 'Vui lòng chọn tên Thôn trước khi đăng nhập.');
      return;
    }

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          loginType: state.loginType,
          village: loginVillage.value,
          password: loginPassword.value,
        }),
      });
      const data = await safeParseResponse(res);
      if (!res.ok) {
        throw new Error(data.error || 'Đăng nhập thất bại.');
      }

      state.token = data.token;
      state.role = data.role;
      state.roleLabel = data.roleLabel;
      state.village = data.village || '';
      sessionStorage.setItem('chqs_token', data.token);
      sessionStorage.setItem('chqs_role', data.role);
      sessionStorage.setItem('chqs_roleLabel', data.roleLabel);
      sessionStorage.setItem('chqs_village', state.village);
      loginPassword.value = '';
      showDashboard();
    } catch (err) {
      showError(loginError, err.message);
    }
  });

  logoutBtn.addEventListener('click', async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${state.token}` },
      });
    } catch (_) {}
    state.token = '';
    state.role = '';
    state.roleLabel = '';
    state.village = '';
    sessionStorage.removeItem('chqs_token');
    sessionStorage.removeItem('chqs_role');
    sessionStorage.removeItem('chqs_roleLabel');
    sessionStorage.removeItem('chqs_village');
    filterVillage.disabled = false;
    filterVillage.value = 'all';
    if (unFilterVillage) {
      unFilterVillage.disabled = false;
      unFilterVillage.value = 'all';
    }
    showLogin();
  });

  async function loadDeclarations() {
    const params = new URLSearchParams();
    if (state.role === 'admin' && filterVillage.value !== 'all') {
      params.set('village', filterVillage.value);
    }
    if (filterStatus.value !== 'all') params.set('status', filterStatus.value);
    if (filterSearch.value.trim()) params.set('q', filterSearch.value.trim());

    try {
      const res = await fetch(`/api/declarations?${params.toString()}`, {
        headers: { Authorization: `Bearer ${state.token}` },
      });
      if (res.status === 401) {
        state.token = '';
        sessionStorage.removeItem('chqs_token');
        showLogin();
        showError(loginError, 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
        return;
      }
      const data = await safeParseResponse(res);
      if (!res.ok) throw new Error(data.error || 'Lỗi tải dữ liệu.');
      state.currentItems = data.items || [];
      currentTodayEl.textContent = formatDateVN(data.today);
      if (syncStatusBadge) {
        if (data.gasConnected) {
          syncStatusBadge.textContent = 'Đã kết nối Google Sheets';
          syncStatusBadge.className = 'sub-badge sub-badge-done';
        } else {
          syncStatusBadge.textContent = 'Lưu cục bộ (chưa gắn Google Sheets)';
          syncStatusBadge.className = 'sub-badge sub-badge-muted';
        }
      }
      updateSummaryStats(data.summary);
      renderTable(state.currentItems);
    } catch (err) {
      console.error('Lỗi tải danh sách:', err);
    }
  }

  function updateSummaryStats(summary) {
    if (!summary) return;
    document.getElementById('stat-total').textContent = summary.total ?? 0;
    document.getElementById('stat-active').textContent = summary.active ?? 0;
    document.getElementById('stat-warning').textContent = summary.warning ?? 0;
    document.getElementById('stat-overdue').textContent = summary.overdue ?? 0;
    document.getElementById('stat-returned').textContent = summary.returned ?? 0;
    if (subtabCountDecl) subtabCountDecl.textContent = summary.total ?? 0;
  }

  async function loadUnitNotices() {
    if (!state.token || !unitNoticesTbody) return;
    const params = new URLSearchParams();
    if (state.role === 'admin' && unFilterVillage && unFilterVillage.value !== 'all') {
      params.set('village', unFilterVillage.value);
    }
    if (unFilterType && unFilterType.value !== 'all') {
      params.set('leaveType', unFilterType.value);
    }
    if (unFilterSearch && unFilterSearch.value.trim()) {
      params.set('q', unFilterSearch.value.trim());
    }

    try {
      const res = await fetch(`/api/unit-notices?${params.toString()}`, {
        headers: { Authorization: `Bearer ${state.token}` },
      });
      if (res.status === 401) return;
      const data = await safeParseResponse(res);
      if (!res.ok) throw new Error(data.error || 'Lỗi tải danh sách Đơn vị thông báo.');
      state.currentUnitNotices = data.items || [];

      if (unStorageNotice) {
        unStorageNotice.style.display =
          state.role === 'admin' && data.storageMode === 'local_fallback' ? 'block' : 'none';
      }

      if (data.summary) {
        document.getElementById('un-stat-total').textContent = data.summary.total ?? 0;
        document.getElementById('un-stat-pending').textContent = data.summary.pending ?? 0;
        document.getElementById('un-stat-confirmed').textContent = data.summary.confirmed ?? 0;
        document.getElementById('un-stat-matched').textContent = data.summary.matched ?? 0;
        if (subtabCountUnit) subtabCountUnit.textContent = data.summary.total ?? 0;
      }

      renderUnitNoticesTable(state.currentUnitNotices);
    } catch (err) {
      console.error('Lỗi tải danh sách đơn vị thông báo:', err);
    }
  }

  function renderUnitNoticesTable(items) {
    if (!unitNoticesTbody) return;
    unitNoticesTbody.innerHTML = '';
    if (!items.length) {
      if (unEmptyState) unEmptyState.style.display = 'block';
      return;
    }
    if (unEmptyState) unEmptyState.style.display = 'none';

    const isAdmin = state.role === 'admin';

    items.forEach((item, index) => {
      const tr = document.createElement('tr');
      const phoneClean = String(item.notifierPhone || '').replace(/\s+/g, '');
      const dateHtml =
        item.startDate || item.returnDate
          ? `<div>Từ: ${item.startDate ? formatDateVN(item.startDate) : '---'}</div><div>Đến: <strong>${item.returnDate ? formatDateVN(item.returnDate) : '---'}</strong></div>`
          : `<span style="color: var(--text-muted);">Chưa ghi cụ thể</span>`;

      const matchBadge = item.matchedDeclaration
        ? `<span class="status-badge badge-green">&#10004; Chiến sĩ/Thôn đã khai báo</span>`
        : `<span class="status-badge badge-yellow">Chưa khai báo tại địa phương</span>`;

      const confirmStatusHtml = item.receivedConfirmed
        ? `<br/><span class="sub-badge sub-badge-done">&#10004; Ban CHQS đã tiếp nhận</span>`
        : `<br/><span class="sub-badge sub-badge-muted">Mới nhận từ đơn vị</span>`;

      let actionHtml = '';
      if (isAdmin) {
        actionHtml = `
          <div class="action-stack">
            <label class="stamp-check ${item.receivedConfirmed ? 'checked' : ''}">
              <input type="checkbox" class="unit-confirm-checkbox" data-id="${escapeHtml(item.id)}" ${item.receivedConfirmed ? 'checked' : ''} />
              <span>Ban CHQS đã tiếp nhận</span>
            </label>
            <div class="action-row">
              <button type="button" class="btn btn-danger btn-sm delete-unit-notice-btn" data-id="${escapeHtml(item.id)}" data-name="${escapeHtml(item.fullName)}">Xóa</button>
            </div>
          </div>
        `;
      } else {
        actionHtml = item.receivedConfirmed
          ? `<span class="sub-badge sub-badge-done">&#10004; Ban CHQS đã tiếp nhận</span>`
          : `<span class="sub-badge sub-badge-info">Thông báo trước để thôn nắm</span>`;
      }

      tr.innerHTML = `
        <td>
          <strong>#${index + 1}</strong><br/>
          <span style="font-size: 0.76rem; color: var(--text-muted);">${escapeHtml(item.id)}</span>
        </td>
        <td>
          <strong style="color: var(--army-green);">${escapeHtml(item.unit)}</strong><br/>
          <span>Người báo: ${escapeHtml(item.notifierName)}</span><br/>
          <span style="font-size: 0.82rem; color: var(--text-muted);">SĐT: <a class="phone-inline-link" href="tel:${escapeHtml(phoneClean)}">${escapeHtml(item.notifierPhone)}</a></span>
        </td>
        <td>
          <strong>${escapeHtml(item.fullName)}</strong>${item.rankPosition ? `<br/><span>${escapeHtml(item.rankPosition)}</span>` : ''}
          <div style="font-size: 0.82rem; color: var(--text-muted); margin-top: 2px;">
            <span class="sub-badge sub-badge-info" style="margin-top: 0;">${escapeHtml(item.leaveType)}</span>
            ${item.permitNumber ? ` &bull; Số GP/QĐ: <strong>${escapeHtml(item.permitNumber)}</strong>` : ''}
          </div>
          ${
            item.permitImageUrl
              ? `<button type="button" class="btn btn-outline btn-sm view-photo-btn" data-url="${escapeHtml(item.permitImageUrl)}" style="margin-top: 6px;">Xem ảnh giấy phép / công văn</button>`
              : ''
          }
        </td>
        <td>
          <strong>${escapeHtml(item.village || 'Chưa xác định')}</strong>
        </td>
        <td>
          ${dateHtml}
          <div style="font-size: 0.75rem; color: var(--text-muted); margin-top: 4px;">
            Báo lúc: ${new Date(item.createdAt).toLocaleString('vi-VN')}
          </div>
        </td>
        <td>
          ${
            item.note
              ? `<div class="sender-note-cell">${escapeHtml(item.note)}</div>`
              : `<span class="sender-note-empty">Không có</span>`
          }
        </td>
        <td>
          ${matchBadge}
          ${confirmStatusHtml}
        </td>
        <td>${actionHtml}</td>
      `;

      unitNoticesTbody.appendChild(tr);
    });
  }

  function extractGoogleDriveFileId(url) {
    const str = String(url || '').trim();
    if (!str) return null;
    const patterns = [
      /[?&]id=([a-zA-Z0-9_-]{10,})/,
      /\/file\/d\/([a-zA-Z0-9_-]{10,})/,
      /googleusercontent\.com\/d\/([a-zA-Z0-9_-]{10,})/,
    ];
    for (const re of patterns) {
      const m = str.match(re);
      if (m && m[1]) return m[1];
    }
    return null;
  }

  function openPermitImageModal(rawUrl) {
    if (!rawUrl) return;
    const fileId = extractGoogleDriveFileId(rawUrl);

    if (modalImgFallback) modalImgFallback.style.display = 'none';
    modalPermitImg.style.display = 'inline-block';
    modalPermitImg.onerror = null;

    if (fileId) {
      const thumbUrl = `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w1200`;
      const lh3Url = `https://lh3.googleusercontent.com/d/${encodeURIComponent(fileId)}`;
      const driveViewUrl = `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/view`;

      if (openDriveImgBtn) {
        openDriveImgBtn.href = driveViewUrl;
        openDriveImgBtn.style.display = 'inline-flex';
      }

      let triedFallback = false;
      modalPermitImg.onerror = () => {
        if (!triedFallback) {
          triedFallback = true;
          modalPermitImg.src = lh3Url;
        } else {
          modalPermitImg.style.display = 'none';
          if (modalImgFallback) modalImgFallback.style.display = 'block';
        }
      };
      modalPermitImg.src = thumbUrl;
    } else {
      if (openDriveImgBtn) {
        openDriveImgBtn.style.display = 'none';
        openDriveImgBtn.href = '#';
      }
      modalPermitImg.onerror = () => {
        modalPermitImg.style.display = 'none';
        if (modalImgFallback) modalImgFallback.style.display = 'block';
      };
      modalPermitImg.src = rawUrl;
    }

    imageModal.classList.add('visible');
  }

  if (unitNoticesTbody) {
    unitNoticesTbody.addEventListener('change', async (e) => {
      const cb = e.target.closest('.unit-confirm-checkbox');
      if (!cb) return;
      const id = cb.dataset.id;
      cb.disabled = true;
      try {
        const res = await fetch(`/api/unit-notices/${encodeURIComponent(id)}/confirm`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${state.token}`,
          },
          body: JSON.stringify({ receivedConfirmed: cb.checked }),
        });
        if (!res.ok) throw new Error('Không thể cập nhật trạng thái tiếp nhận.');
        await loadUnitNotices();
      } catch (err) {
        alert(err.message);
        cb.checked = !cb.checked;
        cb.disabled = false;
      }
    });

    unitNoticesTbody.addEventListener('click', async (e) => {
      const delBtn = e.target.closest('.delete-unit-notice-btn');
      if (delBtn) {
        const id = delBtn.dataset.id;
        const name = delBtn.dataset.name;
        if (!window.confirm(`Bạn có chắc muốn xóa thông báo của đơn vị về quân nhân "${name}" (${id})?`)) return;
        delBtn.disabled = true;
        try {
          const res = await fetch(`/api/unit-notices/${encodeURIComponent(id)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${state.token}` },
          });
          if (!res.ok) throw new Error('Không thể xóa thông báo đơn vị.');
          await loadUnitNotices();
        } catch (err) {
          alert(err.message);
          delBtn.disabled = false;
        }
        return;
      }

      const photoBtn = e.target.closest('.view-photo-btn');
      if (photoBtn) {
        openPermitImageModal(photoBtn.dataset.url);
      }
    });
  }

  function getBadgeClass(color) {
    if (color === 'green') return 'badge-green';
    if (color === 'yellow') return 'badge-yellow';
    if (color === 'red') return 'badge-red';
    return 'badge-gray';
  }

  function getDaysHint(item) {
    if (item.returned) return '';
    if (item.daysRemaining === 0) return 'Hôm nay hết phép';
    if (item.daysRemaining === 1) return 'Còn 1 ngày';
    if (item.daysRemaining > 1) return `Còn ${item.daysRemaining} ngày`;
    return `Quá hạn ${Math.abs(item.daysRemaining)} ngày`;
  }

  function renderTable(items) {
    declarationsTbody.innerHTML = '';
    if (!items.length) {
      emptyState.style.display = 'block';
      return;
    }
    emptyState.style.display = 'none';

    const isAdmin = state.role === 'admin';

    items.forEach((item, index) => {
      const tr = document.createElement('tr');
      const daysHint = getDaysHint(item);
      const presenceClass = item.villagePresenceStatus === 'Thôn đã nắm' ? 'sub-badge-info' : 'sub-badge-muted';

      let actionHtml = '';
      if (isAdmin) {
        actionHtml = `
          <div class="action-stack">
            <label class="stamp-check ${item.returned ? 'checked' : ''}">
              <input type="checkbox" class="stamp-checkbox" data-id="${escapeHtml(item.id)}" ${item.returned ? 'checked' : ''} />
              <span>Đã đóng dấu xác nhận trả phép</span>
            </label>
            ${
              item.returned && item.returnedAt
                ? `<div style="font-size: 0.75rem; color: #15803D;">Đóng dấu: ${new Date(item.returnedAt).toLocaleString('vi-VN')}</div>`
                : ''
            }
            <div class="action-row">
              <button type="button" class="btn btn-outline btn-sm edit-record-btn" data-id="${escapeHtml(item.id)}">Sửa</button>
              <button type="button" class="btn btn-danger btn-sm delete-record-btn" data-id="${escapeHtml(item.id)}" data-name="${escapeHtml(item.fullName)}">Xóa</button>
            </div>
          </div>
        `;
      } else {
        actionHtml = `
          <div class="action-stack">
            ${
              item.villagePresenceStatus === 'Thôn đã nắm'
                ? `<span class="sub-badge sub-badge-info">&#10004; Thôn đã nắm</span>`
                : `<button type="button" class="btn btn-primary btn-sm village-presence-btn" data-id="${escapeHtml(item.id)}">Xác nhận có mặt tại thôn</button>`
            }
            ${
              item.returned
                ? `<span class="sub-badge sub-badge-done">&#10004; Ban CHQS đã đóng dấu</span>`
                : item.villageReportedReturn
                  ? `<span class="sub-badge sub-badge-done">&#10004; Đã báo trả phép</span>`
                  : `<button type="button" class="btn btn-gold btn-sm village-report-btn" data-id="${escapeHtml(item.id)}" data-name="${escapeHtml(item.fullName)}">Báo đã trả phép</button>`
            }
          </div>
        `;
      }

      tr.innerHTML = `
        <td>
          <strong>#${index + 1}</strong><br/>
          <span style="font-size: 0.76rem; color: var(--text-muted);">${escapeHtml(item.id)}</span>
        </td>
        <td>
          <strong style="color: var(--army-green);">${escapeHtml(item.fullName)}</strong><br/>
          <span>${escapeHtml(item.rankPosition)}</span><br/>
          <span style="font-size: 0.82rem; color: var(--text-muted);">SĐT: ${escapeHtml(item.phone)}</span>
        </td>
        <td>
          <div>${escapeHtml(item.unit)}</div>
          <div style="font-size: 0.82rem; color: var(--text-muted); margin-top: 2px;">
            ${escapeHtml(item.leaveType)} &bull; Số GP: <strong>${escapeHtml(item.permitNumber)}</strong>
          </div>
          ${
            item.permitImageUrl
              ? `<button type="button" class="btn btn-outline btn-sm view-photo-btn" data-url="${escapeHtml(item.permitImageUrl)}" style="margin-top: 6px;">Xem ảnh giấy phép</button>`
              : ''
          }
        </td>
        <td>
          <strong>${escapeHtml(item.village)}</strong><br/>
          <span class="sub-badge ${presenceClass}">${escapeHtml(item.villagePresenceStatus)}</span>
          ${
            item.villageReportedReturn && !item.returned
              ? `<br/><span class="sub-badge sub-badge-done">Thôn đã báo trả phép</span>`
              : ''
          }
        </td>
        <td>
          <div>Từ: ${formatDateVN(item.startDate)}</div>
          <div>Trả phép: <strong>${formatDateVN(item.returnDate)}</strong></div>
          ${
            daysHint
              ? `<div style="font-size: 0.78rem; font-weight: 600; margin-top: 3px; color: var(--text-muted);">${daysHint}</div>`
              : ''
          }
        </td>
        <td>
          <span class="status-badge ${getBadgeClass(item.statusColor)}">${escapeHtml(item.statusLabel)}</span>
        </td>
        <td>
          ${
            item.senderNote
              ? `<div class="sender-note-cell">${escapeHtml(item.senderNote)}</div>`
              : `<span class="sender-note-empty">Không có</span>`
          }
        </td>
        <td>
          <div class="note-box">
            <textarea class="note-input" data-id="${escapeHtml(item.id)}" placeholder="Chấp hành tốt...">${escapeHtml(item.disciplineNote || '')}</textarea>
            <div class="note-actions">
              <button type="button" class="btn btn-outline btn-sm save-note-btn" data-id="${escapeHtml(item.id)}">Lưu ghi chú</button>
              <span class="save-status" id="save-status-${escapeHtml(item.id)}"></span>
            </div>
          </div>
        </td>
        <td>${actionHtml}</td>
      `;

      declarationsTbody.appendChild(tr);
    });
  }

  // Checkbox change for Admin stamp confirmation
  declarationsTbody.addEventListener('change', async (e) => {
    const cb = e.target.closest('.stamp-checkbox');
    if (!cb) return;
    const id = cb.dataset.id;
    cb.disabled = true;
    try {
      const res = await fetch(`/api/declarations/${encodeURIComponent(id)}/confirm-return`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${state.token}`,
        },
        body: JSON.stringify({ returned: cb.checked }),
      });
      if (!res.ok) throw new Error('Không thể cập nhật trạng thái đóng dấu.');
      await loadDeclarations();
    } catch (err) {
      alert(err.message);
      cb.checked = !cb.checked;
      cb.disabled = false;
    }
  });

  // Event delegation for table buttons
  declarationsTbody.addEventListener('click', async (e) => {
    const presenceBtn = e.target.closest('.village-presence-btn');
    if (presenceBtn) {
      const id = presenceBtn.dataset.id;
      presenceBtn.disabled = true;
      try {
        const res = await fetch(`/api/declarations/${encodeURIComponent(id)}/village-presence`, {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${state.token}` },
        });
        if (!res.ok) throw new Error('Không thể xác nhận có mặt tại thôn.');
        await loadDeclarations();
      } catch (err) {
        alert(err.message);
        presenceBtn.disabled = false;
      }
      return;
    }

    const reportBtn = e.target.closest('.village-report-btn');
    if (reportBtn) {
      const id = reportBtn.dataset.id;
      const name = reportBtn.dataset.name;
      if (!window.confirm(`Báo đã trả phép cho quân nhân "${name}" để Ban CHQS xã làm căn cứ đóng dấu?`)) return;

      const textarea = declarationsTbody.querySelector(`.note-input[data-id="${CSS.escape(id)}"]`);
      reportBtn.disabled = true;
      try {
        const res = await fetch(`/api/declarations/${encodeURIComponent(id)}/village-report-return`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${state.token}`,
          },
          body: JSON.stringify({ disciplineNote: textarea ? textarea.value : '' }),
        });
        if (!res.ok) throw new Error('Không thể báo đã trả phép.');
        await loadDeclarations();
      } catch (err) {
        alert(err.message);
        reportBtn.disabled = false;
      }
      return;
    }

    const editBtn = e.target.closest('.edit-record-btn');
    if (editBtn) {
      const id = editBtn.dataset.id;
      const record = state.currentItems.find((i) => i.id === id);
      if (!record) return;
      hideError(editError);
      document.getElementById('edit-id').value = record.id;
      document.getElementById('edit-fullName').value = record.fullName;
      document.getElementById('edit-rankPosition').value = record.rankPosition;
      document.getElementById('edit-unit').value = record.unit;
      document.getElementById('edit-village').value = record.village;
      document.getElementById('edit-phone').value = record.phone;
      document.getElementById('edit-leaveType').value = record.leaveType;
      document.getElementById('edit-permitNumber').value = record.permitNumber;
      editStartDateInput.value = formatDateVN(record.startDate);
      editReturnDateInput.value = formatDateVN(record.returnDate);
      const editSenderNoteEl = document.getElementById('edit-senderNote');
      if (editSenderNoteEl) editSenderNoteEl.value = record.senderNote || '';
      editModal.classList.add('visible');
      return;
    }

    const deleteBtn = e.target.closest('.delete-record-btn');
    if (deleteBtn) {
      const id = deleteBtn.dataset.id;
      const name = deleteBtn.dataset.name;
      if (!window.confirm(`Bạn có chắc muốn xóa bản ghi của quân nhân "${name}" (${id})? Thao tác này không thể hoàn tác.`)) return;

      deleteBtn.disabled = true;
      try {
        const res = await fetch(`/api/declarations/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${state.token}` },
        });
        if (!res.ok) throw new Error('Không thể xóa bản ghi.');
        await loadDeclarations();
      } catch (err) {
        alert(err.message);
        deleteBtn.disabled = false;
      }
      return;
    }

    const saveNoteBtn = e.target.closest('.save-note-btn');
    if (saveNoteBtn) {
      const id = saveNoteBtn.dataset.id;
      const textarea = declarationsTbody.querySelector(`.note-input[data-id="${CSS.escape(id)}"]`);
      const statusSpan = document.getElementById(`save-status-${id}`);
      saveNoteBtn.disabled = true;
      try {
        const res = await fetch(`/api/declarations/${encodeURIComponent(id)}/note`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${state.token}`,
          },
          body: JSON.stringify({ disciplineNote: textarea ? textarea.value : '' }),
        });
        if (!res.ok) throw new Error('Lỗi lưu ghi chú.');
        if (statusSpan) {
          statusSpan.textContent = 'Đã lưu!';
          setTimeout(() => {
            statusSpan.textContent = '';
          }, 2500);
        }
      } catch (err) {
        alert(err.message);
      } finally {
        saveNoteBtn.disabled = false;
      }
      return;
    }

    const photoBtn = e.target.closest('.view-photo-btn');
    if (photoBtn) {
      openPermitImageModal(photoBtn.dataset.url);
    }
  });

  // Admin Edit Form Submit
  editForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideError(editError);

    const id = document.getElementById('edit-id').value;
    const startDateYMD = parseVNDateToYMD(editStartDateInput.value);
    const returnDateYMD = parseVNDateToYMD(editReturnDateInput.value);

    if (!startDateYMD || !returnDateYMD) {
      showError(editError, 'Vui lòng nhập ngày theo định dạng dd/mm/yyyy.');
      return;
    }

    try {
      const res = await fetch(`/api/declarations/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${state.token}`,
        },
        body: JSON.stringify({
          fullName: document.getElementById('edit-fullName').value.trim(),
          rankPosition: document.getElementById('edit-rankPosition').value.trim(),
          unit: document.getElementById('edit-unit').value.trim(),
          village: document.getElementById('edit-village').value,
          phone: document.getElementById('edit-phone').value.trim(),
          leaveType: document.getElementById('edit-leaveType').value,
          permitNumber: document.getElementById('edit-permitNumber').value.trim(),
          startDate: startDateYMD,
          returnDate: returnDateYMD,
          senderNote: document.getElementById('edit-senderNote')
            ? document.getElementById('edit-senderNote').value.trim()
            : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Không thể lưu chỉnh sửa.');
      editModal.classList.remove('visible');
      await loadDeclarations();
    } catch (err) {
      showError(editError, err.message);
    }
  });

  closeEditModal.addEventListener('click', () => editModal.classList.remove('visible'));
  editModal.addEventListener('click', (e) => {
    if (e.target === editModal) editModal.classList.remove('visible');
  });

  // Filters listeners
  filterVillage.addEventListener('change', loadDeclarations);
  filterStatus.addEventListener('change', loadDeclarations);
  let searchTimer = null;
  filterSearch.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(loadDeclarations, 250);
  });

  if (unFilterVillage) unFilterVillage.addEventListener('change', loadUnitNotices);
  if (unFilterType) unFilterType.addEventListener('change', loadUnitNotices);
  let unSearchTimer = null;
  if (unFilterSearch) {
    unFilterSearch.addEventListener('input', () => {
      clearTimeout(unSearchTimer);
      unSearchTimer = setTimeout(loadUnitNotices, 250);
    });
  }

  // Export Excel (Admin only - exports active subtab list)
  exportExcelBtn.addEventListener('click', async () => {
    const isUnitTab = state.activeSubtab === 'unit-notices';
    const params = new URLSearchParams();
    if (isUnitTab) {
      if (unFilterVillage && unFilterVillage.value !== 'all') params.set('village', unFilterVillage.value);
      if (unFilterType && unFilterType.value !== 'all') params.set('leaveType', unFilterType.value);
    } else {
      if (filterVillage.value !== 'all') params.set('village', filterVillage.value);
      if (filterStatus.value !== 'all') params.set('status', filterStatus.value);
    }

    const endpoint = isUnitTab ? '/api/unit-notices/export-excel' : '/api/export-excel';
    const filename = isUnitTab
      ? `Don-vi-thong-bao-phep-Lam-Thuong-${state.today || 'export'}.xlsx`
      : `Bao-cao-quan-nhan-nghi-phep-Lam-Thuong-${state.today || 'export'}.xlsx`;

    exportExcelBtn.disabled = true;
    exportExcelBtn.textContent = 'Đang xuất Excel...';
    try {
      const res = await fetch(`${endpoint}?${params.toString()}`, {
        headers: { Authorization: `Bearer ${state.token}` },
      });
      if (!res.ok) throw new Error('Không thể xuất báo cáo Excel.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(err.message);
    } finally {
      exportExcelBtn.disabled = false;
      exportExcelBtn.textContent = isUnitTab ? 'Xuất Excel Đơn vị báo phép' : 'Xuất báo cáo Excel';
    }
  });

  // QR Modal & Direct Download (uses official public domain https://banchqs-lamthuong.vercel.app)
  async function fetchCurrentQrData() {
    const baseUrl = (state.publicBaseUrl || 'https://banchqs-lamthuong.vercel.app').replace(/\/+$/, '');
    const targetUrl = `${baseUrl}/#khai-bao`;
    const res = await fetch(`/api/qr?url=${encodeURIComponent(targetUrl)}`);
    return safeParseResponse(res);
  }

  async function openQrModal() {
    try {
      const data = await fetchCurrentQrData();
      qrImg.src = data.qrDataUrl;
      qrUrlText.textContent = data.url;
      downloadQrBtn.href = data.qrDataUrl;
      qrModal.classList.add('visible');
    } catch (err) {
      alert('Không thể tạo mã QR.');
    }
  }

  if (navQrBtn) navQrBtn.addEventListener('click', openQrModal);
  if (showQrBtn) showQrBtn.addEventListener('click', openQrModal);

  if (downloadQrDirectBtn) {
    downloadQrDirectBtn.addEventListener('click', async () => {
      downloadQrDirectBtn.disabled = true;
      try {
        const data = await fetchCurrentQrData();
        const link = document.createElement('a');
        link.href = data.qrDataUrl;
        link.download = 'QR-Khai-bao-Ban-CHQS-Lam-Thuong.png';
        link.click();
      } catch (err) {
        alert('Không thể tải ảnh mã QR.');
      } finally {
        downloadQrDirectBtn.disabled = false;
      }
    });
  }

  closeImageModal.addEventListener('click', () => imageModal.classList.remove('visible'));
  imageModal.addEventListener('click', (e) => {
    if (e.target === imageModal) imageModal.classList.remove('visible');
  });

  closeQrModal.addEventListener('click', () => qrModal.classList.remove('visible'));
  qrModal.addEventListener('click', (e) => {
    if (e.target === qrModal) qrModal.classList.remove('visible');
  });

  // Google Sheets Config Modal
  gasConfigBtn.addEventListener('click', async () => {
    hideError(gasError);
    gasSuccess.style.display = 'none';
    gasCodePanel.style.display = 'none';
    try {
      const res = await fetch('/api/admin/gas-config', {
        headers: { Authorization: `Bearer ${state.token}` },
      });
      const data = await res.json();
      gasUrlInput.value = data.gasWebAppUrl || '';
      gasModal.classList.add('visible');
    } catch (err) {
      alert('Không thể tải cấu hình Google Sheets.');
    }
  });

  gasConfigForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideError(gasError);
    gasSuccess.style.display = 'none';
    saveGasBtn.disabled = true;
    saveGasBtn.textContent = 'Đang kiểm tra...';

    try {
      const res = await fetch('/api/admin/gas-config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${state.token}`,
        },
        body: JSON.stringify({ gasWebAppUrl: gasUrlInput.value.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Kết nối thất bại.');

      gasSuccess.textContent = data.connected
        ? 'Kết nối Google Sheets thành công! Dữ liệu hiện đang đồng bộ thời gian thực.'
        : 'Đã chuyển về chế độ lưu trữ cục bộ.';
      gasSuccess.style.display = 'block';
      await loadDeclarations();
      await loadUnitNotices();
    } catch (err) {
      showError(gasError, err.message);
    } finally {
      saveGasBtn.disabled = false;
      saveGasBtn.textContent = 'Lưu & Kết nối';
    }
  });

  disconnectGasBtn.addEventListener('click', async () => {
    hideError(gasError);
    gasSuccess.style.display = 'none';
    try {
      const res = await fetch('/api/admin/gas-config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${state.token}`,
        },
        body: JSON.stringify({ gasWebAppUrl: '' }),
      });
      if (!res.ok) throw new Error('Không thể ngắt kết nối.');
      gasUrlInput.value = '';
      gasSuccess.textContent = 'Đã ngắt kết nối Google Sheets, chuyển sang lưu cục bộ.';
      gasSuccess.style.display = 'block';
      await loadDeclarations();
    } catch (err) {
      showError(gasError, err.message);
    }
  });

  toggleGasCodeBtn.addEventListener('click', async () => {
    if (gasCodePanel.style.display === 'block') {
      gasCodePanel.style.display = 'none';
      return;
    }
    if (!gasCodeText.value) {
      try {
        const res = await fetch('/api/admin/gas-script', {
          headers: { Authorization: `Bearer ${state.token}` },
        });
        const data = await res.json();
        gasCodeText.value = data.code || '';
      } catch (_) {}
    }
    gasCodePanel.style.display = 'block';
  });

  copyGasCodeBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(gasCodeText.value);
      copyGasCodeBtn.textContent = 'Đã sao chép!';
      setTimeout(() => {
        copyGasCodeBtn.textContent = 'Sao chép mã';
      }, 2000);
    } catch (_) {
      gasCodeText.select();
      document.execCommand('copy');
    }
  });

  closeGasModal.addEventListener('click', () => gasModal.classList.remove('visible'));
  gasModal.addEventListener('click', (e) => {
    if (e.target === gasModal) gasModal.classList.remove('visible');
  });

  // Init
  setLoginMode('admin');
  loadConfig().then(() => {
    syncTabFromHash();
  });

  // Register PWA Service Worker
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch((err) => {
        console.warn('Không thể đăng ký Service Worker:', err);
      });
    });
  }
})();
