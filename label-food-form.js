// ============================================================
// DAVID COACHING — Sản phẩm của tôi: form sản phẩm theo nhãn cho học viên (2026-11-17)
// ============================================================
// Cùng form và cùng kiểm tra với Món theo nhãn của coach (nutrition-label-foods.js), kèm khung chụp
// nhãn để điền sẵn (label-photo-reader.js). Học viên thêm, sửa, xoá sản phẩm của mình trong một khung
// nổi; sản phẩm hiện ngay trong kết quả tìm món của chính học viên.
import { t, fmtNumber } from './i18n.js';
import { errorText } from './error-text.js';
import { estimatedFoodRaw, labelFoodTitle, labelNutrients, normalizeEstimatedFood, normalizeLabelFood } from './nutrition-label-foods.js';
import { bindPhotoBar, photoBarMarkup } from './label-photo-reader.js';

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (value, digits = 1) => fmtNumber(value, { maxFrac: digits, grouping: true });

const field = (key, label, required = false) => `<div class="field"><label for="lf-${key}">${label}${required ? ' <span class="req">*</span>' : ''}</label><input id="lf-${key}" data-key="${key}" inputmode="decimal"></div>`;

/** Form sản phẩm (cùng id và cấu trúc với form ở label-foods.html). photo: false thì không có khung chụp nhãn. */
export function labelFoodFormMarkup({ photo = true } = {}) {
  return `<form class="lf-form" id="lf-form" novalidate>
    ${photo ? photoBarMarkup() : ''}
    <div class="lf-grid">
      <div class="field"><label for="lf-name">${t('lfh.ten_san_pham_span_class_req')}</label><input id="lf-name" maxlength="80" placeholder="${t('lfh.vd_sua_tuoi_khong_duong')}" autocomplete="off"></div>
      <div class="field"><label for="lf-brand">${t('lfh.hang')}</label><input id="lf-brand" maxlength="60" placeholder="${t('ph.e_g_vinamilk')}" autocomplete="off"></div>
    </div>
    <p class="lf-sub">${t('lfh.don_vi')}</p>
    <div class="lf-pills" role="radiogroup" aria-label="${t('lfh.don_vi')}">
      <label><input type="radio" name="lf-unit" value="g" checked> <span>${t('lfh.gram_do_an')}</span></label>
      <label><input type="radio" name="lf-unit" value="ml"> <span>${t('lfh.ml_do_uong')}</span></label>
    </div>
    <div class="lf-grid">
      <div class="field"><label for="lf-serving-label">${t('lfh.khau_phan_tren_nhan')}</label><input id="lf-serving-label" maxlength="40" placeholder="${t('lfh.vd_1_hop_180_ml')}" autocomplete="off"></div>
      <div class="field"><label for="lf-serving-amount">${t('lfh.luong_cua_1_khau_phan_span')}</label><input id="lf-serving-amount" inputmode="decimal" placeholder="${t('ph.e_g_180')}"></div>
    </div>
    <p class="lf-sub">${t('lfh.so_tren_nhan_tinh_theo')}</p>
    <div class="lf-pills" role="radiogroup" aria-label="${t('lfh.so_tren_nhan_tinh_theo')}">
      <label><input type="radio" name="lf-basis" value="per100" checked> 100 <span class="lf-unit-text">g</span></label>
      <label><input type="radio" name="lf-basis" value="perServing"> <span>${t('lfh.mot_khau_phan')}</span></label>
    </div>
    <div class="lf-grid four">
      ${field('kcal', t('lp.f.kcal'), true)}${field('protein', t('lp.f.protein'), true)}${field('carb', t('lp.f.carb'), true)}${field('fat', t('lp.f.fat'), true)}
    </div>
    <p class="lf-sub">${t('lfh.chat_khac_neu_nhan_co_bo')}</p>
    <div class="lf-grid four">
      ${field('fiber', t('lfh.chat_xo_g'))}${field('sodium', t('lp.f.sodium'))}${field('potassium', t('lp.f.potassium'))}${field('calcium', t('lp.f.calcium'))}
      ${field('magnesium', t('lp.f.magnesium'))}${field('iron', t('lfh.sat_mg'))}${field('zinc', t('lfh.kem_mg'))}
    </div>
    <p class="lf-preview" id="lf-preview">${t('lfh.nhap_so_tren_nhan_de_xem')}</p>
    <p class="lf-errors" id="lf-errors" hidden></p>
    <div class="lf-actions">
      <button type="submit" class="btn btn-primary" id="lf-save">${t('lfh.luu_san_pham')}</button>
      <button type="button" class="btn btn-outline" id="lf-cancel" hidden>${t('cdh.huy_sua')}</button>
    </div>
  </form>`;
}

/** Giá trị form, đúng dạng normalizeLabelFood nhận. */
export function labelFormValues(form) {
  const checked = (name) => form.querySelector(`input[name="${name}"]:checked`)?.value;
  return {
    name: form.querySelector('#lf-name').value, brand: form.querySelector('#lf-brand').value, unit: checked('lf-unit'),
    servingLabel: form.querySelector('#lf-serving-label').value, servingAmount: form.querySelector('#lf-serving-amount').value, basis: checked('lf-basis'),
    values: Object.fromEntries([...form.querySelectorAll('[data-key]')].map((input) => [input.dataset.key, input.value])),
  };
}

const estField = (key, label) => `<div class="field"><label for="lf-est-${key}">${label} <span class="req">*</span></label><input id="lf-est-${key}" data-est-key="${key}" inputmode="decimal"></div>`;

/** Form món tự ước tính (2026-12-04): số cho 1 khẩu phần, không chụp nhãn. */
export function estimateFormMarkup() {
  return `<form class="lf-form" id="lf-est-form" novalidate>
    <p class="small-note" style="margin:0;">${t('lp.est.intro')}</p>
    <div class="field"><label for="lf-est-name">${t('lp.est.name')} <span class="req">*</span></label><input id="lf-est-name" maxlength="80" placeholder="${t('lp.est.namePh')}" autocomplete="off"></div>
    <p class="lf-sub">${t('lfh.don_vi')}</p>
    <div class="lf-pills" role="radiogroup" aria-label="${t('lfh.don_vi')}">
      <label><input type="radio" name="lf-est-unit" value="g" checked> <span>${t('lfh.gram_do_an')}</span></label>
      <label><input type="radio" name="lf-est-unit" value="ml"> <span>${t('lfh.ml_do_uong')}</span></label>
    </div>
    <div class="lf-grid">
      <div class="field"><label for="lf-est-serving-label">${t('lp.est.serving')}</label><input id="lf-est-serving-label" maxlength="40" placeholder="${t('lp.est.servingPh')}" autocomplete="off"></div>
      <div class="field"><label for="lf-est-serving-amount">${t('lp.est.amount')} <span class="req">*</span></label><input id="lf-est-serving-amount" inputmode="decimal" placeholder="${t('lp.est.amountPh')}"></div>
    </div>
    <p class="lf-sub">${t('lp.est.numbers')}</p>
    <div class="lf-grid four">
      ${estField('kcal', t('lp.f.kcal'))}${estField('protein', t('lp.f.protein'))}${estField('carb', t('lp.f.carb'))}${estField('fat', t('lp.f.fat'))}
    </div>
    <p class="lf-preview" id="lf-est-preview">${t('lp.est.previewEmpty')}</p>
    <p class="lf-errors" id="lf-est-errors" hidden></p>
    <div class="lf-actions">
      <button type="submit" class="btn btn-primary" id="lf-est-save">${t('lp.est.save')}</button>
      <button type="button" class="btn btn-outline" id="lf-est-cancel" hidden>${t('cdh.huy_sua')}</button>
    </div>
  </form>`;
}

/** Giá trị form món tự ước tính, đúng dạng normalizeEstimatedFood nhận. */
export function estimateFormValues(form) {
  return {
    estimated: true,
    name: form.querySelector('#lf-est-name').value,
    unit: form.querySelector('input[name="lf-est-unit"]:checked')?.value,
    servingLabel: form.querySelector('#lf-est-serving-label').value,
    servingAmount: form.querySelector('#lf-est-serving-amount').value,
    values: Object.fromEntries([...form.querySelectorAll('[data-est-key]')].map((input) => [input.dataset.estKey, input.value])),
  };
}

const macroLine = (values) => t('cdh.kcal_dam_g_carb_g_beo', { p0: num(values.kcal, 0), p1: num(values.protein), p2: num(values.carb), p3: num(values.fat) });

/**
 * Khung nổi "Sản phẩm của tôi".
 * @param {{ host: HTMLElement, call: Function, list: () => object[], save: (raw, id) => Promise<string>,
 *   remove: (id) => Promise<void>, askDelete: (food) => Promise<boolean>, onChange: () => void, toast: Function }} options
 */
export function createMyProductsSheet({ host, call, list, save, remove, askDelete, onChange, toast,
  rights = () => ({ products: true, estimate: false, photoLimit: 10 }) }) {
  const sheet = document.createElement('div');
  sheet.className = 'lf-sheet';
  sheet.hidden = true;
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  sheet.setAttribute('aria-labelledby', 'lf-sheet-title');
  host.appendChild(sheet);
  let editingId = null;
  let busy = false;
  let photo = null;
  let message = '';
  let mode = 'product'; // 'product' | 'estimate' (Món tự ước tính, chỉ mức Mở rộng)
  let prefillName = '';

  function listMarkup() {
    const foods = list();
    if (!foods.length) return `<p class="small-note">${t('lp.mine.none')}</p>`;
    return `<ul class="lf-mine-list">${foods.map((food) => {
      const n = labelNutrients(food.per100, 100).values;
      const canEdit = food.estimated ? rights().estimate : rights().products;
      return `<li><span><strong>${escapeHtml(labelFoodTitle(food))}</strong>${food.estimated ? `<small class="lf-est-tag">${t('lp.est.source')}</small>` : ''}<small>${t('lfh.tren_100_2', { p0: food.unit, p1: macroLine(n), p2: '' })}</small></span>
        <span class="lf-mine-actions">${canEdit ? `<button type="button" class="btn btn-outline" data-lf-edit="${food.id}">${t('nu.edit')}</button>` : ''}<button type="button" class="btn btn-outline" data-lf-del="${food.id}">${t('nu.delete')}</button></span></li>`;
    }).join('')}</ul>`;
  }

  const modeMarkup = () => (rights().estimate && !editingId ? `<div class="lf-pills lf-mode" role="radiogroup" aria-label="${t('lp.est.modeAria')}">
      <label><input type="radio" name="lf-mode" value="product"${mode === 'product' ? ' checked' : ''}> <span>${t('lp.est.modeProduct')}</span></label>
      <label><input type="radio" name="lf-mode" value="estimate"${mode === 'estimate' ? ' checked' : ''}> <span>${t('lp.est.modeEstimate')}</span></label>
    </div>` : '');

  function render() {
    if (mode === 'estimate' && !rights().estimate) mode = 'product';
    const title = editingId ? t('cdh.sua', { p0: labelFoodTitle(list().find((f) => f.id === editingId) || {}) })
      : rights().estimate ? t('lp.est.addTitle') : t('lp.mine.add');
    sheet.innerHTML = `<div class="lf-sheet-panel">
      <div class="lf-sheet-head"><h3 id="lf-sheet-title">${title}</h3>
        <button type="button" class="btn btn-outline" data-lf-close>${t('progress.dong')}</button></div>
      ${mode === 'product' ? `<p class="small-note" style="margin:4px 0 0;">${t('lp.mine.intro')}</p>` : ''}
      ${message ? `<p class="lf-sheet-done" role="status">${escapeHtml(message)}</p>` : ''}
      ${modeMarkup()}
      ${mode === 'estimate' ? estimateFormMarkup() : labelFoodFormMarkup({ photo: rights().photoLimit > 0 })}
      <h3 style="margin:22px 0 0;font-size:var(--dc-fs-md);">${t('lp.mine.title')}</h3>
      ${listMarkup()}
    </div>`;
    sheet.querySelectorAll('input[name="lf-mode"]').forEach((input) => input.addEventListener('change', () => {
      mode = input.value; message = ''; render();
      sheet.querySelector(mode === 'estimate' ? '#lf-est-name' : '#lf-name')?.focus();
    }));
    bindList();
    if (mode === 'estimate') { bindEstimate(); return; }
    const form = sheet.querySelector('#lf-form');
    const photoRoot = sheet.querySelector('#lf-photo');
    photo = photoRoot ? bindPhotoBar(photoRoot, { form, call }) : null;
    if (prefillName) { form.querySelector('#lf-name').value = prefillName; prefillName = ''; }
    const preview = () => {
      sheet.querySelectorAll('.lf-unit-text').forEach((node) => { node.textContent = form.querySelector('input[name="lf-unit"]:checked').value; });
      const result = normalizeLabelFood(labelFormValues(form));
      sheet.querySelector('#lf-errors').hidden = true;
      if (!result.ok) { sheet.querySelector('#lf-preview').textContent = t('lfh.nhap_ten_va_4_so_bat'); return; }
      const per100 = labelNutrients(result.food.per100, 100).values;
      sheet.querySelector('#lf-preview').innerHTML = `<strong>${t('lfh.tren_100', { p0: result.food.unit })}</strong> ${macroLine(per100)}`;
    };
    form.addEventListener('input', preview);
    form.addEventListener('change', preview);
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (busy) return;
      const raw = labelFormValues(form);
      const result = normalizeLabelFood(raw);
      if (!result.ok) { const box = sheet.querySelector('#lf-errors'); box.textContent = result.errors.join(' '); box.hidden = false; return; }
      busy = true;
      sheet.querySelector('#lf-save').disabled = true;
      try {
        const wasEditing = Boolean(editingId);
        await save(raw, editingId);
        editingId = null;
        message = wasEditing ? t('lp.mine.saved', { name: labelFoodTitle(result.food) }) : t('lp.mine.added', { name: labelFoodTitle(result.food) });
        toast(message);
        await onChange();
        render();
      } catch (error) {
        console.error(error);
        const box = sheet.querySelector('#lf-errors'); box.textContent = t('cdh.chua_luu_duoc', { p0: errorText(error) }); box.hidden = false;
      } finally {
        busy = false;
        const button = sheet.querySelector('#lf-save'); if (button) button.disabled = false;
      }
    });
    sheet.querySelector('#lf-cancel').addEventListener('click', () => { editingId = null; message = ''; render(); });
    if (editingId) { sheet.querySelector('#lf-save').textContent = t('cdh.luu_thay_doi'); sheet.querySelector('#lf-cancel').hidden = false; }
    preview();
  }

  /** Nút đóng, sửa, xoá: dùng chung cho cả hai form. */
  function bindList() {
    sheet.querySelector('[data-lf-close]').addEventListener('click', close);
    sheet.querySelectorAll('[data-lf-edit]').forEach((button) => button.addEventListener('click', () => {
      const food = list().find((item) => item.id === button.dataset.lfEdit);
      if (!food) return;
      editingId = food.id;
      mode = food.estimated ? 'estimate' : 'product';
      message = '';
      render();
      if (food.estimated) fillEstimate(sheet.querySelector('#lf-est-form'), food);
      else fill(sheet.querySelector('#lf-form'), food);
    }));
    sheet.querySelectorAll('[data-lf-del]').forEach((button) => button.addEventListener('click', async () => {
      const food = list().find((item) => item.id === button.dataset.lfDel);
      if (!food || busy || !await askDelete(food)) return;
      busy = true;
      try { await remove(food.id); if (editingId === food.id) editingId = null; message = t('nu.fl.deleted', { name: labelFoodTitle(food) }); toast(message); await onChange(); render(); } catch (error) { console.error(error); toast(t('nu.fl.deleteFailed'), 'error'); } finally { busy = false; }
    }));
  }

  /** Form món tự ước tính: xem trước số trên 100 g/ml, lưu như một sản phẩm có dấu "ước tính". */
  function bindEstimate() {
    const form = sheet.querySelector('#lf-est-form');
    if (prefillName) { form.querySelector('#lf-est-name').value = prefillName; prefillName = ''; }
    const errorsBox = sheet.querySelector('#lf-est-errors');
    const preview = () => {
      errorsBox.hidden = true;
      const result = normalizeEstimatedFood(estimateFormValues(form));
      if (!result.ok) { sheet.querySelector('#lf-est-preview').textContent = t('lp.est.previewEmpty'); return; }
      const per100 = labelNutrients(result.food.per100, 100).values;
      sheet.querySelector('#lf-est-preview').innerHTML = `<strong>${t('lfh.tren_100', { p0: result.food.unit })}</strong> ${macroLine(per100)}`;
    };
    form.addEventListener('input', preview);
    form.addEventListener('change', preview);
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (busy) return;
      const raw = estimateFormValues(form);
      const result = normalizeEstimatedFood(raw);
      if (!result.ok) { errorsBox.textContent = result.errors.join(' '); errorsBox.hidden = false; return; }
      busy = true;
      sheet.querySelector('#lf-est-save').disabled = true;
      try {
        const wasEditing = Boolean(editingId);
        await save(raw, editingId);
        editingId = null;
        message = wasEditing ? t('lp.mine.saved', { name: result.food.name }) : t('lp.est.added', { name: result.food.name });
        toast(message);
        await onChange();
        render();
      } catch (error) {
        console.error(error);
        errorsBox.textContent = t('cdh.chua_luu_duoc', { p0: errorText(error) }); errorsBox.hidden = false;
      } finally {
        busy = false;
        const button = sheet.querySelector('#lf-est-save'); if (button) button.disabled = false;
      }
    });
    sheet.querySelector('#lf-est-cancel').addEventListener('click', () => { editingId = null; message = ''; render(); });
    if (editingId) { sheet.querySelector('#lf-est-save').textContent = t('cdh.luu_thay_doi'); sheet.querySelector('#lf-est-cancel').hidden = false; }
    preview();
  }

  function fillEstimate(form, food) {
    if (!form || !food) return;
    const raw = estimatedFoodRaw(food);
    const decimal = (value) => (value === '' || value === null || value === undefined ? '' : String(value).replace('.', ','));
    form.querySelector('#lf-est-name').value = raw.name || '';
    form.querySelector(`input[name="lf-est-unit"][value="${raw.unit}"]`).checked = true;
    form.querySelector('#lf-est-serving-label').value = raw.servingLabel;
    form.querySelector('#lf-est-serving-amount').value = decimal(raw.servingAmount);
    form.querySelectorAll('[data-est-key]').forEach((input) => { input.value = decimal(raw.values[input.dataset.estKey]); });
    form.dispatchEvent(new Event('change'));
  }

  function fill(form, food) {
    if (!form || !food) return;
    form.querySelector('#lf-name').value = food.name || '';
    form.querySelector('#lf-brand').value = food.brand || '';
    form.querySelector(`input[name="lf-unit"][value="${food.unit === 'ml' ? 'ml' : 'g'}"]`).checked = true;
    form.querySelector('#lf-serving-label').value = food.servingLabel || '';
    form.querySelector('#lf-serving-amount').value = food.servingAmount ? String(food.servingAmount).replace('.', ',') : '';
    form.querySelector('input[name="lf-basis"][value="per100"]').checked = true;
    form.querySelectorAll('[data-key]').forEach((input) => {
      const value = food.per100?.[input.dataset.key];
      input.value = value === null || value === undefined ? '' : String(value).replace('.', ',');
    });
    form.dispatchEvent(new Event('change'));
  }

  const onKey = (event) => { if (event.key === 'Escape') close(); };
  /** open({ mode: 'estimate', name }) mở thẳng form món tự ước tính, điền sẵn tên vừa tìm. */
  function open(options = {}) {
    editingId = null; message = '';
    mode = options.mode === 'estimate' && rights().estimate ? 'estimate' : 'product';
    prefillName = String(options.name || '').slice(0, 80);
    render(); sheet.hidden = false; document.addEventListener('keydown', onKey);
    sheet.querySelector(mode === 'estimate' ? '#lf-est-name' : '#lf-name')?.focus();
  }
  function close() { sheet.hidden = true; photo?.reset(); document.removeEventListener('keydown', onKey); }
  sheet.addEventListener('click', (event) => { if (event.target === sheet) close(); });
  return { open, close };
}
