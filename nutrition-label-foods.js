// ============================================================
// DAVID COACHING — Món theo nhãn dinh dưỡng (David, 2026-11-04)
// ============================================================
// Thuần: không DOM, không Firebase. David nhập sản phẩm đóng gói theo đúng nhãn của nhà sản xuất
// (sữa, sữa chua, ức gà đóng gói, whey…). Học viên của David chọn được sản phẩm đó khi ghi món.
//
// Số trên nhãn có thể theo 100 g / 100 ml hoặc theo 1 khẩu phần: app quy về 100 g/ml để lưu.
// Calo, đạm, carb, béo là bắt buộc (nhãn ở Việt Nam luôn có); chất nào nhãn không ghi thì để
// trống: tổng chất đó được đánh dấu "thiếu", không coi là 0.
// Mỗi món học viên đã ghi giữ bản sao số liệu, nên David sửa nhãn sau đó không đổi ngày cũ.

import { t } from './i18n.js';
import { MACRO_KEYS, NUTRIENT_KEYS } from './nutrition-composition.js';
import { MICRO_KEYS } from './nutrition-micros.js';

/** Chất David nhập từ nhãn và được lưu (đúng danh sách rules cho phép trong per100). Vitamin không có
 *  ô nhập trên nhãn: không lưu, khi tính được coi là "thiếu". */
export const LABEL_NUTRIENT_KEYS = Object.freeze([...MACRO_KEYS, ...MICRO_KEYS]);
export const LABEL_UNITS = Object.freeze(['g', 'ml']);
export const LABEL_REQUIRED = Object.freeze(['kcal', 'protein', 'carb', 'fat']);
export const MAX_LABEL_AMOUNT = 3000;
const MAX_NAME = 80;
const MAX_BRAND = 60;
const MAX_SERVING_LABEL = 40;
const MAX_SOURCE_REF = 120;
/** Giới hạn trên 100 g/ml, để bắt lỗi gõ nhầm (VD gõ 1000 thay vì 100). */
const LIMITS = Object.freeze({
  kcal: 900, protein: 100, carb: 100, fat: 100, fiber: 100,
  potassium: 10000, sodium: 40000, calcium: 10000, magnesium: 5000, iron: 500, zinc: 500,
});

const text = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
/** Số từ ô nhập: dấu phẩy hay dấu chấm đều được; trống là null. */
export function labelNumber(value) {
  if (value === null || value === undefined || String(value).trim() === '') return null;
  const number = Number(String(value).trim().replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(number) ? number : NaN;
}
const round2 = (value) => Math.round(value * 100) / 100;

/**
 * Kiểm tra và quy đổi một sản phẩm David nhập.
 * raw: { name, brand, unit, servingLabel, servingAmount, basis: 'per100'|'perServing', values: {key: số trên nhãn} }
 * @returns {{ok:true, food:{name, brand, unit, servingLabel, servingAmount, per100}} | {ok:false, errors:string[]}}
 */
export function normalizeLabelFood(raw = {}) {
  const errors = [];
  const name = text(raw.name, MAX_NAME);
  const brand = text(raw.brand, MAX_BRAND);
  const unit = LABEL_UNITS.includes(raw.unit) ? raw.unit : null;
  const servingLabel = text(raw.servingLabel, MAX_SERVING_LABEL);
  const servingAmount = labelNumber(raw.servingAmount);
  const basis = raw.basis === 'perServing' ? 'perServing' : 'per100';
  if (!name) errors.push(t('lf.nhap_ten_san_pham'));
  if (!unit) errors.push(t('lf.chon_don_vi_g_hoac_ml'));
  if (servingAmount !== null && !(servingAmount > 0 && servingAmount <= MAX_LABEL_AMOUNT)) errors.push(`${t('lf.khau_phan_phai_lon_hon_0', { p0: MAX_LABEL_AMOUNT })}`);
  if (basis === 'perServing' && !(servingAmount > 0)) errors.push(t('lf.so_tren_nhan_tinh_theo_khau'));
  const factor = basis === 'perServing' && servingAmount > 0 ? 100 / servingAmount : 1;
  const per100 = {};
  LABEL_NUTRIENT_KEYS.forEach((key) => {
    const value = labelNumber(raw.values?.[key]);
    if (value === null) {
      per100[key] = null;
      if (LABEL_REQUIRED.includes(key)) errors.push(`${t('lf.nhap_tren_nhan', { p0: requiredName(key) })}`);
      return;
    }
    if (!Number.isFinite(value) || value < 0) { errors.push(`${t('lf.so_khong_hop_le', { p0: requiredName(key) || key })}`); per100[key] = null; return; }
    const scaled = round2(value * factor);
    if (scaled > LIMITS[key]) errors.push(`${t('lf.tren_100_la_qua_cao_kiem', { p0: requiredName(key) || key, p1: scaled, p2: unit || 'g' })}`);
    per100[key] = scaled;
  });
  if (errors.length) return { ok: false, errors };
  // Món tự ước tính (2026-12-04) giữ dấu "ước tính"; bản David chép vào danh sách chung ghi lại nguồn.
  const extra = {
    ...(raw.estimated === true ? { estimated: true } : {}),
    ...(typeof raw.sourceRef === 'string' && raw.sourceRef ? { sourceRef: raw.sourceRef.slice(0, MAX_SOURCE_REF) } : {}),
  };
  return { ok: true, food: { name, brand, unit, servingLabel, servingAmount: servingAmount ?? null, per100, ...extra } };
}

// ---- Món tự ước tính (2026-12-04, học viên ở mức Mở rộng) ----
// Món không có nhãn (món nhà nấu, quán ven đường): học viên nhập số cho 1 khẩu phần mình hay ăn.
// Lưu cùng dạng sản phẩm đóng gói (quy về 100 g/ml), có thêm estimated: true.

/** Calo mà đạm, carb, béo của món ước tính cho ra (4, 4, 9 kcal mỗi gram). */
export const macroKcal = (values = {}) => 4 * (Number(values.protein) || 0) + 4 * (Number(values.carb) || 0) + 9 * (Number(values.fat) || 0);

/**
 * Calo lệch quá xa so với đạm, carb, béo: chặn, vì gần như chắc là gõ nhầm.
 * Cho rộng tay vì số ước tính không chính xác, và đồ có cồn có calo không nằm trong 3 chất này:
 * - thấp quá: calo nhỏ hơn 75% số calo của 3 chất, trừ thêm 15 kcal;
 * - cao quá: calo lớn hơn 2 lần số calo của 3 chất, cộng thêm 50 kcal.
 * @returns {'low'|'high'|null}
 */
export function kcalMismatch(values = {}) {
  const kcal = Number(values.kcal);
  if (!Number.isFinite(kcal)) return null;
  const fromMacros = macroKcal(values);
  if (kcal < fromMacros * 0.75 - 15) return 'low';
  if (kcal > fromMacros * 2 + 50) return 'high';
  return null;
}

/**
 * Kiểm tra và quy đổi một món tự ước tính.
 * raw: { name, unit, servingLabel, servingAmount, values: {kcal, protein, carb, fat} } — số cho 1 khẩu phần.
 * @returns {{ok:true, food} | {ok:false, errors:string[]}}
 */
export function normalizeEstimatedFood(raw = {}) {
  const errors = [];
  const servingAmount = labelNumber(raw.servingAmount);
  if (servingAmount === null) errors.push(t('lp.est.needAmount'));
  const values = Object.fromEntries(LABEL_REQUIRED.map((key) => [key, raw.values?.[key]]));
  const result = normalizeLabelFood({
    name: raw.name, brand: '', unit: raw.unit, servingLabel: raw.servingLabel, servingAmount: raw.servingAmount,
    basis: 'perServing', values, estimated: true,
  });
  if (!result.ok) return { ok: false, errors: [...errors, ...result.errors.filter((error) => !(servingAmount === null && error === t('lf.so_tren_nhan_tinh_theo_khau')))] };
  if (errors.length) return { ok: false, errors };
  const numbers = Object.fromEntries(LABEL_REQUIRED.map((key) => [key, labelNumber(values[key])]));
  const mismatch = kcalMismatch(numbers);
  if (mismatch) return { ok: false, errors: [t(mismatch === 'low' ? 'lp.est.kcalLow' : 'lp.est.kcalHigh', { kcal: Math.round(macroKcal(numbers)) })] };
  return result;
}

/** Số cho 1 khẩu phần của một món ước tính đã lưu (để sửa lại trong form). */
export function estimatedFoodRaw(food = {}) {
  const amount = Number(food.servingAmount) || 0;
  const values = Object.fromEntries(LABEL_REQUIRED.map((key) => {
    const per100 = Number(food.per100?.[key]);
    return [key, Number.isFinite(per100) && amount > 0 ? round2(per100 * amount / 100) : ''];
  }));
  return { name: food.name, unit: food.unit === 'ml' ? 'ml' : 'g', servingLabel: food.servingLabel || '', servingAmount: amount || '', values };
}

const NUTRIENT_NAME_KEYS = new Set(["kcal", "protein", "carb", "fat", "fiber", "potassium", "sodium", "calcium", "magnesium", "iron", "zinc"]);
const requiredName = (key) => (NUTRIENT_NAME_KEYS.has(key) ? t(`lf.n.${key}`) : '');

/** Số liệu trên 100 g/ml đã lưu, làm sạch (số hoặc null), để tính và để lưu kèm món đã ghi. */
export function cleanPer100(per100 = {}) {
  return Object.fromEntries(NUTRIENT_KEYS.map((key) => {
    const value = per100?.[key];
    return [key, value === null || value === undefined || !Number.isFinite(Number(value)) || Number(value) < 0 ? null : Number(value)];
  }));
}

/** 11 chất của một lượng sản phẩm (g hoặc ml theo đơn vị của nhãn). */
export function labelNutrients(per100, amount) {
  const clean = cleanPer100(per100);
  const k = Math.max(0, Number(amount) || 0) / 100;
  const values = {};
  const missing = [];
  NUTRIENT_KEYS.forEach((key) => {
    if (clean[key] === null) { values[key] = 0; missing.push(key); } else values[key] = clean[key] * k;
  });
  return { values, missing };
}

/** Tên hiển thị: "Sữa tươi không đường · Vinamilk". */
export const labelFoodTitle = (food) => (food?.brand ? `${food.name} · ${food.brand}` : String(food?.name || ''));

const plain = (value) => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[\u0110\u0111]/g, 'd').toLowerCase().replace(/\s+/g, ' ').trim();

/** Khoá so trùng: tên + hãng + đơn vị, bỏ dấu, không phân biệt hoa thường. */
export const labelFoodKey = (food) => `${plain(food?.name)}|${plain(food?.brand)}|${food?.unit === 'ml' ? 'ml' : 'g'}`;

/** Khoá "đã bỏ qua" của một sản phẩm khách thêm: mã học viên / mã sản phẩm. */
export const clientLabelFoodRef = (food) => `${food?.studentId || ''}/${food?.id || ''}`;

/**
 * Sản phẩm khách tự thêm, chia nhóm cho trang Món theo nhãn của David (2026-12-01).
 * - pending: chưa có trong danh sách chung (kể cả bản đã ẩn) và David chưa bỏ qua.
 * - shared: đã có trong danh sách chung (trùng tên, hãng, đơn vị).
 * - dismissed: David đã bỏ qua.
 * Khách đã ẩn sản phẩm của mình thì không hiện.
 */
export function clientLabelFoodsForReview(clientFoods = [], sharedFoods = [], dismissed = []) {
  const sharedKeys = new Set(sharedFoods.map(labelFoodKey));
  const dismissedRefs = new Set(dismissed);
  const groups = { pending: [], shared: [], dismissed: [] };
  clientFoods.filter((food) => food && food.name && !food.archived).forEach((food) => {
    if (sharedKeys.has(labelFoodKey(food))) groups.shared.push(food);
    else if (dismissedRefs.has(clientLabelFoodRef(food))) groups.dismissed.push(food);
    else groups.pending.push(food);
  });
  return groups;
}

/** Món theo nhãn để học viên tìm: sản phẩm của mình trước, rồi của David. Sản phẩm David đã đưa vào
 *  danh sách chung (trùng tên, hãng, đơn vị) chỉ hiện một lần, bản của David (số đã được David xem). */
export function mergeLabelFoodsForSearch(mine = [], shared = []) {
  const sharedKeys = new Set(shared.filter((food) => !food.archived).map(labelFoodKey));
  return [...mine.filter((food) => !sharedKeys.has(labelFoodKey(food))), ...shared];
}

/** Dữ liệu form (cho normalizeLabelFood) từ một sản phẩm đã lưu: số đã ở dạng 100 g/ml. */
export function labelFoodRaw(food = {}) {
  return {
    name: food.name, brand: food.brand, unit: food.unit,
    servingLabel: food.servingLabel, servingAmount: food.servingAmount ?? '',
    basis: 'per100', values: { ...(food.per100 || {}) },
    ...(food.estimated === true ? { estimated: true } : {}),
  };
}
