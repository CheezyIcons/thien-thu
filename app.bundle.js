(function () {
'use strict';

// ===== utils.js =====
// Thiên Thư v3.0 — Shared utilities

function yinyangSvg(sizeClass = 'yinyang-sm') {
  return `<svg class="yinyang-svg ${sizeClass}" viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <circle cx="32" cy="32" r="30" stroke="#C6A66B" stroke-width="2.2" fill="#111C2E"/>
    <path d="M32 2 A30 30 0 0 1 32 62 A15 15 0 0 1 32 32 A15 15 0 0 0 32 2 Z" fill="#E6D1A3"/>
    <circle cx="32" cy="17" r="4.2" fill="#111C2E"/>
    <circle cx="32" cy="47" r="4.2" fill="#E6D1A3"/>
  </svg>`;
}

function mod12(n) {
  return ((n % 12) + 12) % 12;
}

function removeDiacritics(str) {
  if (!str) return '';
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatDateISO(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function formatDateVN(dd, mm, yy) {
  return `${pad2(dd)}/${pad2(mm)}/${yy}`;
}

function parseISODate(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  return { day: d, month: m, year: y };
}

function getTodayLocal() {
  const now = new Date();
  return {
    day: now.getDate(),
    month: now.getMonth() + 1,
    year: now.getFullYear(),
    weekday: now.getDay(),
    iso: formatDateISO(now),
  };
}

// ===== Custom date entry (day / month / year) — v3.9.0 fix =====
// Replaces native <input type="date"> in the live-updating views (Lịch Âm,
// Ngày Tốt). The native control has browser quirks this site cannot work
// around: picker clicks are lost when the view re-renders on change, the
// re-render destroys the input so focus is lost after each edit, and segment
// typing misfires (year typed digit-by-digit becomes 0002, a leading 0 in
// the month clears the whole value, 2-digit days like 29 cannot be typed).
// Plain number/select fields accept full typed values (2027, 01, 29) and the
// value is committed to state synchronously, so a re-render can never lose it.
const LV_MONTHS = ['Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6', 'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'];

function lvDaysInMonth(month, year) {
  return new Date(year, month, 0).getDate(); // month 1..12
}

function lvClampDateParts(d, m, y) {
  const year = Math.min(2100, Math.max(1900, y || 1900));
  const month = Math.min(12, Math.max(1, m || 1));
  const day = Math.min(lvDaysInMonth(month, year), Math.max(1, d || 1));
  return { day, month, year };
}

function lvDatePartsToISO(p) {
  return `${p.year}-${pad2(p.month)}-${pad2(p.day)}`;
}

// Renders day/month/year fields + a hidden ISO input (so FormData keeps
// working). `prefix` must be unique per view; `hiddenName` sets the hidden
// input's name attribute (omit when the view does not use FormData).
function lvDateControlHTML(prefix, iso, hiddenName) {
  const p = parseISODate(iso) || getTodayLocal();
  const c = lvClampDateParts(p.day, p.month, p.year);
  return `<span class="lv-date-ctl" data-lv-date="${prefix}" style="display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap;">
    <input id="${prefix}-d" type="number" data-part="d" min="1" max="31" value="${c.day}" inputmode="numeric" aria-label="Ngày" title="Ngày" style="width:58px;flex:0 0 auto;" />
    <select id="${prefix}-m" data-part="m" aria-label="Tháng" title="Tháng" style="width:auto;flex:0 0 auto;">${LV_MONTHS.map((label, i) => `<option value="${i + 1}"${i + 1 === c.month ? ' selected' : ''}>${label}</option>`).join('')}</select>
    <input id="${prefix}-y" type="number" data-part="y" min="1900" max="2100" value="${c.year}" inputmode="numeric" aria-label="Năm" title="Năm" style="width:82px;flex:0 0 auto;" />
    <input type="hidden" data-part="iso"${hiddenName ? ` name="${escapeHtml(hiddenName)}"` : ''} value="${lvDatePartsToISO(c)}" />
  </span>`;
}

// Reads the 3 fields, clamps to a valid calendar date, writes the corrected
// values back to the fields + hidden ISO input, and returns the ISO string.
// Returns null when a field is empty/invalid (caller keeps the previous date).
function lvDateControlRead(ctl) {
  if (!ctl) return null;
  const dEl = ctl.querySelector('[data-part="d"]');
  const mEl = ctl.querySelector('[data-part="m"]');
  const yEl = ctl.querySelector('[data-part="y"]');
  const isoEl = ctl.querySelector('[data-part="iso"]');
  const d = Number(dEl.value), m = Number(mEl.value), y = Number(yEl.value);
  if (!dEl.value || !mEl.value || !yEl.value || !Number.isFinite(d) || !Number.isFinite(m) || !Number.isFinite(y)) return null;
  const c = lvClampDateParts(d, m, y);
  dEl.value = c.day; mEl.value = String(c.month); yEl.value = c.year;
  const iso = lvDatePartsToISO(c);
  if (isoEl) isoEl.value = iso;
  return iso;
}

// Sets the 3 fields + hidden ISO input to the given ISO date.
function lvDateControlSet(ctl, iso) {
  if (!ctl) return;
  const p = parseISODate(iso) || getTodayLocal();
  const c = lvClampDateParts(p.day, p.month, p.year);
  const dEl = ctl.querySelector('[data-part="d"]');
  const mEl = ctl.querySelector('[data-part="m"]');
  const yEl = ctl.querySelector('[data-part="y"]');
  const isoEl = ctl.querySelector('[data-part="iso"]');
  if (dEl) dEl.value = c.day;
  if (mEl) mEl.value = String(c.month);
  if (yEl) yEl.value = c.year;
  if (isoEl) isoEl.value = lvDatePartsToISO(c);
}

// Binds change on the 3 fields; onChange(iso) fires only for a valid date.
// An empty/invalid field restores the last good value instead of wiping the date.
function lvBindDateControl(ctl, onChange) {
  if (!ctl) return;
  ctl.querySelectorAll('[data-part="d"], [data-part="m"], [data-part="y"]').forEach((el) => {
    el.addEventListener('change', () => {
      const iso = lvDateControlRead(ctl);
      if (iso) onChange(iso);
      else {
        const isoEl = ctl.querySelector('[data-part="iso"]');
        if (isoEl && isoEl.value) lvDateControlSet(ctl, isoEl.value);
      }
    });
  });
}

const WEEKDAY_VN = [
  'Chủ Nhật',
  'Thứ Hai',
  'Thứ Ba',
  'Thứ Tư',
  'Thứ Năm',
  'Thứ Sáu',
  'Thứ Bảy',
];

// Deterministic PRNG (Mulberry32) for daily readings
function seededRandom(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function slugify(str) {
  return removeDiacritics(str)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'la-so';
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.setAttribute('role', 'status');
  el.textContent = message;
  container.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 280);
  }, 3200);
}

const DISCLAIMER_SHORT = 'Nội dung chỉ mang tính tham khảo, giải trí và tìm hiểu văn hóa dân gian.';
const DISCLAIMER_FULL =
  'Thiên Thư là ứng dụng tra cứu lịch pháp và tìm hiểu văn hóa dân gian phương Đông. Mọi luận giải chỉ mang tính tham khảo, giải trí và chiêm nghiệm cá nhân — không thay thế tư vấn y tế, tài chính hay pháp lý, và không đưa ra kết luận định mệnh tuyệt đối.';

// ===== lunar.js =====
// Thiên Thư v3.0 — Vietnamese Astronomical Lunar Calendar & Can Chi Engine
// Based on Ho Ngoc Duc's classical GMT+7 astronomical algorithms (1900–2100)

const THIEN_CAN = [
  'Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'
];

const DIA_CHI = [
  'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'
];

const CON_GIAP = [
  'Chuột (Tý)', 'Trâu (Sửu)', 'Hổ (Dần)', 'Mèo (Mão)', 'Rồng (Thìn)', 'Rắn (Tỵ)',
  'Ngựa (Ngọ)', 'Dê (Mùi)', 'Khỉ (Thân)', 'Gà (Dậu)', 'Chó (Tuất)', 'Heo (Hợi)'
];

const CANH_GIO = [
  { idx: 0, chi: 'Tý', range: '23:00 – 01:00', label: 'Giờ Tý (23:00 – 01:00)' },
  { idx: 1, chi: 'Sửu', range: '01:00 – 03:00', label: 'Giờ Sửu (01:00 – 03:00)' },
  { idx: 2, chi: 'Dần', range: '03:00 – 05:00', label: 'Giờ Dần (03:00 – 05:00)' },
  { idx: 3, chi: 'Mão', range: '05:00 – 07:00', label: 'Giờ Mão (05:00 – 07:00)' },
  { idx: 4, chi: 'Thìn', range: '07:00 – 09:00', label: 'Giờ Thìn (07:00 – 09:00)' },
  { idx: 5, chi: 'Tỵ', range: '09:00 – 11:00', label: 'Giờ Tỵ (09:00 – 11:00)' },
  { idx: 6, chi: 'Ngọ', range: '11:00 – 13:00', label: 'Giờ Ngọ (11:00 – 13:00)' },
  { idx: 7, chi: 'Mùi', range: '13:00 – 15:00', label: 'Giờ Mùi (13:00 – 15:00)' },
  { idx: 8, chi: 'Thân', range: '15:00 – 17:00', label: 'Giờ Thân (15:00 – 17:00)' },
  { idx: 9, chi: 'Dậu', range: '17:00 – 19:00', label: 'Giờ Dậu (17:00 – 19:00)' },
  { idx: 10, chi: 'Tuất', range: '19:00 – 21:00', label: 'Giờ Tuất (19:00 – 21:00)' },
  { idx: 11, chi: 'Hợi', range: '21:00 – 23:00', label: 'Giờ Hợi (21:00 – 23:00)' },
];


// ===== Giờ mặt trời thật (hiệu chỉnh theo nơi sinh) =====
// Nguồn kinh độ tỉnh lỵ: Wikipedia tiếng Việt / tiếng Anh (tọa độ tỉnh lỵ),
// Wikidata (P625) và OpenStreetMap/Nominatim cho 3 tỉnh lỵ chưa có tọa độ trên
// Wikipedia (Bắc Kạn, Sóc Trăng, Tuy Hòa — điểm trong thành phố). Kinh tuyến chuẩn
// của giờ Việt Nam (UTC+7): 105°Đ.
// Công thức (theo các nguồn Tử Vi Việt — mimi.com.vn, tamlinhso.com, phantichtuvi.com;
// đối chiếu thiên văn NOAA): giờ mặt trời thật = giờ đồng hồ + 4×(kinh độ − 105)
// + phương trình thời gian (EoT, xấp xỉ Cooper, sai số ~±1 phút).
// Lưu ý trường phái: lịch vạn niên truyền thống (vd. Gwiraedang) chỉ hiệu chỉnh kinh độ,
// KHÔNG cộng EoT — Thiên Thư cộng cả hai và hiển thị tách riêng từng thành phần để minh bạch.
const VIETNAM_STD_MERIDIAN = 105; // kinh tuyến chuẩn UTC+7

// Bảng 63 tỉnh/thành (trước sáp nhập 2025 — tên nơi sinh người dùng vẫn dùng) → kinh độ tỉnh lỵ.
const BIRTHPLACE_TABLE = [
  { code: 'an-giang', province: 'An Giang', capital: 'Long Xuyên', lon: 105.40 },
  { code: 'ba-ria-vung-tau', province: 'Bà Rịa–Vũng Tàu', capital: 'Bà Rịa', lon: 107.18 },
  { code: 'bac-lieu', province: 'Bạc Liêu', capital: 'Bạc Liêu', lon: 105.75 },
  { code: 'bac-giang', province: 'Bắc Giang', capital: 'Bắc Giang', lon: 106.23 },
  { code: 'bac-kan', province: 'Bắc Kạn', capital: 'Bắc Kạn', lon: 105.84 },
  { code: 'bac-ninh', province: 'Bắc Ninh', capital: 'Bắc Ninh', lon: 106.17 },
  { code: 'ben-tre', province: 'Bến Tre', capital: 'Bến Tre', lon: 106.35 },
  { code: 'binh-dinh', province: 'Bình Định', capital: 'Quy Nhơn', lon: 109.23 },
  { code: 'binh-duong', province: 'Bình Dương', capital: 'Thủ Dầu Một', lon: 106.65 },
  { code: 'binh-phuoc', province: 'Bình Phước', capital: 'Đồng Xoài', lon: 106.86 },
  { code: 'binh-thuan', province: 'Bình Thuận', capital: 'Phan Thiết', lon: 108.10 },
  { code: 'ca-mau', province: 'Cà Mau', capital: 'Cà Mau', lon: 105.15 },
  { code: 'cao-bang', province: 'Cao Bằng', capital: 'Cao Bằng', lon: 106.26 },
  { code: 'can-tho', province: 'Cần Thơ', capital: 'Cần Thơ', lon: 105.78 },
  { code: 'da-nang', province: 'Đà Nẵng', capital: 'Đà Nẵng', lon: 108.21 },
  { code: 'dak-lak', province: 'Đắk Lắk', capital: 'Buôn Ma Thuột', lon: 108.05 },
  { code: 'dak-nong', province: 'Đắk Nông', capital: 'Gia Nghĩa', lon: 107.68 },
  { code: 'dien-bien', province: 'Điện Biên', capital: 'Điện Biên Phủ', lon: 103.02 },
  { code: 'dong-nai', province: 'Đồng Nai', capital: 'Biên Hòa', lon: 106.81 },
  { code: 'dong-thap', province: 'Đồng Tháp', capital: 'Cao Lãnh', lon: 105.64 },
  { code: 'gia-lai', province: 'Gia Lai', capital: 'Pleiku', lon: 108.00 },
  { code: 'ha-giang', province: 'Hà Giang', capital: 'Hà Giang', lon: 104.98 },
  { code: 'ha-nam', province: 'Hà Nam', capital: 'Phủ Lý', lon: 105.91 },
  { code: 'ha-noi', province: 'Hà Nội', capital: 'Hà Nội', lon: 105.85 },
  { code: 'ha-tinh', province: 'Hà Tĩnh', capital: 'Hà Tĩnh', lon: 105.90 },
  { code: 'hai-duong', province: 'Hải Dương', capital: 'Hải Dương', lon: 106.34 },
  { code: 'hai-phong', province: 'Hải Phòng', capital: 'Hải Phòng', lon: 106.68 },
  { code: 'hau-giang', province: 'Hậu Giang', capital: 'Vị Thanh', lon: 105.41 },
  { code: 'hoa-binh', province: 'Hòa Bình', capital: 'Hòa Bình', lon: 105.34 },
  { code: 'hung-yen', province: 'Hưng Yên', capital: 'Hưng Yên', lon: 106.02 },
  { code: 'khanh-hoa', province: 'Khánh Hòa', capital: 'Nha Trang', lon: 109.19 },
  { code: 'kien-giang', province: 'Kiên Giang', capital: 'Rạch Giá', lon: 105.09 },
  { code: 'kon-tum', province: 'Kon Tum', capital: 'Kon Tum', lon: 108.01 },
  { code: 'lai-chau', province: 'Lai Châu', capital: 'Lai Châu', lon: 103.27 },
  { code: 'lam-dong', province: 'Lâm Đồng', capital: 'Đà Lạt', lon: 108.44 },
  { code: 'lang-son', province: 'Lạng Sơn', capital: 'Lạng Sơn', lon: 106.76 },
  { code: 'lao-cai', province: 'Lào Cai', capital: 'Lào Cai', lon: 104.16 },
  { code: 'long-an', province: 'Long An', capital: 'Tân An', lon: 106.22 },
  { code: 'nam-dinh', province: 'Nam Định', capital: 'Nam Định', lon: 106.17 },
  { code: 'nghe-an', province: 'Nghệ An', capital: 'Vinh', lon: 105.67 },
  { code: 'ninh-binh', province: 'Ninh Bình', capital: 'Ninh Bình', lon: 105.97 },
  { code: 'ninh-thuan', province: 'Ninh Thuận', capital: 'Phan Rang–Tháp Chàm', lon: 108.99 },
  { code: 'phu-tho', province: 'Phú Thọ', capital: 'Việt Trì', lon: 105.43 },
  { code: 'phu-yen', province: 'Phú Yên', capital: 'Tuy Hòa', lon: 109.32 },
  { code: 'quang-binh', province: 'Quảng Bình', capital: 'Đồng Hới', lon: 106.61 },
  { code: 'quang-nam', province: 'Quảng Nam', capital: 'Tam Kỳ', lon: 108.48 },
  { code: 'quang-ngai', province: 'Quảng Ngãi', capital: 'Quảng Ngãi', lon: 108.80 },
  { code: 'quang-ninh', province: 'Quảng Ninh', capital: 'Hạ Long', lon: 107.11 },
  { code: 'quang-tri', province: 'Quảng Trị', capital: 'Đông Hà', lon: 107.09 },
  { code: 'soc-trang', province: 'Sóc Trăng', capital: 'Sóc Trăng', lon: 105.97 },
  { code: 'son-la', province: 'Sơn La', capital: 'Sơn La', lon: 103.91 },
  { code: 'tay-ninh', province: 'Tây Ninh', capital: 'Tây Ninh', lon: 106.12 },
  { code: 'thai-binh', province: 'Thái Bình', capital: 'Thái Bình', lon: 106.32 },
  { code: 'thai-nguyen', province: 'Thái Nguyên', capital: 'Thái Nguyên', lon: 105.88 },
  { code: 'thanh-hoa', province: 'Thanh Hóa', capital: 'Thanh Hóa', lon: 105.79 },
  { code: 'thua-thien-hue', province: 'Thừa Thiên Huế', capital: 'Huế', lon: 107.59 },
  { code: 'tien-giang', province: 'Tiền Giang', capital: 'Mỹ Tho', lon: 106.36 },
  { code: 'tp-ho-chi-minh', province: 'TP. Hồ Chí Minh', capital: 'TP. Hồ Chí Minh', lon: 106.70 },
  { code: 'tra-vinh', province: 'Trà Vinh', capital: 'Trà Vinh', lon: 106.34 },
  { code: 'tuyen-quang', province: 'Tuyên Quang', capital: 'Tuyên Quang', lon: 105.22 },
  { code: 'vinh-long', province: 'Vĩnh Long', capital: 'Vĩnh Long', lon: 105.96 },
  { code: 'vinh-phuc', province: 'Vĩnh Phúc', capital: 'Vĩnh Yên', lon: 105.60 },
  { code: 'yen-bai', province: 'Yên Bái', capital: 'Yên Bái', lon: 104.87 }
];

const BIRTHPLACE_BY_CODE = Object.fromEntries(BIRTHPLACE_TABLE.map((p) => [p.code, p]));

function dayOfYearUTC(y, m, d) {
  return Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 86400000) + 1;
}

// Phương trình thời gian, xấp xỉ Cooper: B = 360/365 × (N − 81);
// EoT(phút) = 9,87·sin(2B) − 7,53·cos(B) − 1,5·sin(B). Dao động khoảng −14…+16 phút/năm
// (cực tiểu giữa tháng 2, cực đại đầu tháng 11, ~0 giữa tháng 4 / giữa tháng 6).
function equationOfTimeMinutes(year, month, day) {
  const n = dayOfYearUTC(year, month, day);
  const b = ((360 / 365) * (n - 81) * Math.PI) / 180;
  return 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
}

// Chi giờ (0=Tý … 11=Hợi) từ số phút trong ngày. Tý = 23:00–01:00.
function chiIdxFromMinutes(min) {
  const m = (((min + 60) % 1440) + 1440) % 1440;
  return Math.floor(m / 120);
}

function parseClockTime(str) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(str || '').trim());
  if (!m) return null;
  const hh = Number(m[1]);
  const mm = Number(m[2]);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
  return hh * 60 + mm;
}

function formatClockMinutes(min) {
  const m = (((Math.round(min) % 1440) + 1440) % 1440);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

// Định dạng phút có dấu, 1 chữ số thập phân, vd. +16,8′ / −8′.
function fmtSignedMinutes(v) {
  const r = Math.round(v * 10) / 10;
  return `${r > 0 ? '+' : ''}${String(r).replace('.', ',')}′`;
}

// Tính giờ mặt trời thật. totalMinutes làm tròn phút nguyên TRƯỚC khi suy chi giờ
// để số phút hiển thị và chi giờ luôn khớp nhau.
function computeSolarCorrection({ clockMinutes, lon, solar }) {
  const lonMinutes = 4 * (lon - VIETNAM_STD_MERIDIAN);
  const eotMinutes = equationOfTimeMinutes(solar.year, solar.month, solar.day);
  const totalMinutes = Math.round(lonMinutes + eotMinutes);
  const solarMinutes = (((clockMinutes + totalMinutes) % 1440) + 1440) % 1440;
  const solarChiIdx = chiIdxFromMinutes(solarMinutes);
  return {
    lonMinutes,
    eotMinutes,
    totalMinutes,
    solarMinutes,
    solarChiIdx,
    solarChiLabel: CANH_GIO[solarChiIdx].label,
  };
}

const NGU_HANH_LIST = ['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ'];

const NGU_HANH_COLORS = {
  Kim: { label: 'Kim', colors: 'Trắng, Bạc, Xám ánh kim, Vàng nhạt', numbers: [6, 7, 16, 27] },
  Mộc: { label: 'Mộc', colors: 'Xanh lá, Xanh ngọc, Xanh rêu', numbers: [3, 4, 13, 24] },
  Thủy: { label: 'Thủy', colors: 'Đen, Xanh lam trầm, Xanh nước biển', numbers: [1, 6, 11, 26] },
  Hỏa: { label: 'Hỏa', colors: 'Đỏ son, Hồng đào, Cam đất, Tím trầm', numbers: [2, 7, 12, 29] },
  Thổ: { label: 'Thổ', colors: 'Vàng đất, Nâu ấm, Kem trầm', numbers: [5, 8, 15, 28] },
};

// 30 Nap Am pairs covering all 60 Hoa Giap (index = Math.floor(sexagenaryIndex / 2))
const NAP_AM_30 = [
  { name: 'Hải Trung Kim', hanh: 'Kim', meaning: 'Vàng trong biển — nội lực sâu sắc, kín đáo, bền bỉ.' },
  { name: 'Lư Trung Hỏa', hanh: 'Hỏa', meaning: 'Lửa trong lò — nhiệt huyết ổn định, rèn giũa càng sáng.' },
  { name: 'Đại Lâm Mộc', hanh: 'Mộc', meaning: 'Cây rừng lớn — bao dung, vươn cao, cần nền tảng vững.' },
  { name: 'Lộ Bàng Thổ', hanh: 'Thổ', meaning: 'Đất ven đường — thực tế, kết nối nhiều mối quan hệ.' },
  { name: 'Kiếm Phong Kim', hanh: 'Kim', meaning: 'Vàng mũi kiếm — sắc bén, quyết đoán, trọng công minh.' },
  { name: 'Sơn Đầu Hỏa', hanh: 'Hỏa', meaning: 'Lửa trên núi — nổi bật, sáng tạo, dễ truyền cảm hứng.' },
  { name: 'Giản Hạ Thủy', hanh: 'Thủy', meaning: 'Nước khe suối — tinh tế, linh hoạt, bền bỉ chảy xa.' },
  { name: 'Thành Đầu Thổ', hanh: 'Thổ', meaning: 'Đất đầu thành — kiên định, bảo vệ nguyên tắc và gia đình.' },
  { name: 'Bạch Lạp Kim', hanh: 'Kim', meaning: 'Vàng chân đèn — cần tôi luyện để tỏa sáng đúng lúc.' },
  { name: 'Dương Liễu Mộc', hanh: 'Mộc', meaning: 'Gỗ cây dương liễu — mềm dẻo, khéo léo, giàu cảm xúc.' },
  { name: 'Tuyền Trung Thủy', hanh: 'Thủy', meaning: 'Nước trong suối — trong trẻo, trí tuệ sâu, biết lắng nghe.' },
  { name: 'Ốc Thượng Thổ', hanh: 'Thổ', meaning: 'Đất nóc nhà — che chở, có trật tự, trọng chữ tín.' },
  { name: 'Tích Lịch Hỏa', hanh: 'Hỏa', meaning: 'Lửa sấm sét — năng lượng mạnh, hành động nhanh và rõ ràng.' },
  { name: 'Tùng Bách Mộc', hanh: 'Mộc', meaning: 'Gỗ tùng bách — ngay thẳng, bền chí vượt qua thử thách.' },
  { name: 'Trường Lưu Thủy', hanh: 'Thủy', meaning: 'Nước chảy dài — tầm nhìn xa, năng động, thích đổi mới.' },
  { name: 'Sa Trung Kim', hanh: 'Kim', meaning: 'Vàng trong cát — ẩn giấu giá trị, càng thử thách càng quý.' },
  { name: 'Sơn Hạ Hỏa', hanh: 'Hỏa', meaning: 'Lửa dưới chân núi — ấm áp, tinh tế, giàu tình nghĩa.' },
  { name: 'Bình Địa Mộc', hanh: 'Mộc', meaning: 'Cây đồng bằng — hài hòa, dễ gần, phát triển đều đặn.' },
  { name: 'Bích Thượng Thổ', hanh: 'Thổ', meaning: 'Đất trên vách — cẩn trọng, tỉ mỉ, có trách nhiệm cao.' },
  { name: 'Kim Bạch Kim', hanh: 'Kim', meaning: 'Vàng pha bạc — tinh gọn, thanh lịch, coi trọng danh dự.' },
  { name: 'Phúc Đăng Hỏa', hanh: 'Hỏa', meaning: 'Lửa đèn nhỏ — soi sáng âm thầm, giàu lòng trắc ẩn.' },
  { name: 'Thiên Hà Thủy', hanh: 'Thủy', meaning: 'Nước sông Ngân — rộng mở, giàu lý tưởng, tinh tế.' },
  { name: 'Đại Trạch Thổ', hanh: 'Thổ', meaning: 'Đất nền nhà lớn — điềm đạm, bao dung, tích lũy bền vững.' },
  { name: 'Thoa Xuyến Kim', hanh: 'Kim', meaning: 'Vàng trang sức — duyên dáng, thẩm mỹ cao, khéo ứng xử.' },
  { name: 'Tang Đố Mộc', hanh: 'Mộc', meaning: 'Gỗ cây dâu — cần mẫn, biết thích nghi và chuyển hóa.' },
  { name: 'Đại Khê Thủy', hanh: 'Thủy', meaning: 'Nước khe lớn — sôi nổi, giàu chí tiến thủ, phóng khoáng.' },
  { name: 'Sa Trung Thổ', hanh: 'Thổ', meaning: 'Đất pha cát — linh hoạt, hòa nhập nhanh, trọng tự do.' },
  { name: 'Thiên Thượng Hỏa', hanh: 'Hỏa', meaning: 'Lửa trên trời — quang minh, hào sảng, có khí chất dẫn dắt.' },
  { name: 'Thạch Lựu Mộc', hanh: 'Mộc', meaning: 'Gỗ thạch lựu — kiên cường, bền gốc, sức sống dẻo dai.' },
  { name: 'Đại Hải Thủy', hanh: 'Thủy', meaning: 'Nước biển lớn — rộng lượng, sâu sắc, tầm vóc bao quát.' },
];

const HOA_GIAP_60 = Array.from({ length: 60 }, (_, idx) => {
  const canIdx = idx % 10;
  const chiIdx = idx % 12;
  const napAm = NAP_AM_30[Math.floor(idx / 2)];
  return {
    index: idx,
    canIdx,
    chiIdx,
    can: THIEN_CAN[canIdx],
    chi: DIA_CHI[chiIdx],
    name: `${THIEN_CAN[canIdx]} ${DIA_CHI[chiIdx]}`,
    napAm: napAm.name,
    hanh: napAm.hanh,
    meaning: napAm.meaning,
  };
});

function getHoaGiap(canIdx, chiIdx) {
  const c = ((canIdx % 10) + 10) % 10;
  const z = ((chiIdx % 12) + 12) % 12;
  const found = HOA_GIAP_60.find((g) => g.canIdx === c && g.chiIdx === z);
  return found || HOA_GIAP_60[0];
}

// --- Astronomical functions (Ho Ngoc Duc) ---
const PI = Math.PI;
function INT(d) {
  return Math.floor(d);
}

function jdFromDate(dd, mm, yy) {
  const a = INT((14 - mm) / 12);
  const y = yy + 4800 - a;
  const m = mm + 12 * a - 3;
  let jd =
    dd +
    INT((153 * m + 2) / 5) +
    365 * y +
    INT(y / 4) -
    INT(y / 100) +
    INT(y / 400) -
    32045;
  if (jd < 2299161) {
    jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - 32083;
  }
  return jd;
}

function jdToDate(jd) {
  let a, b, c;
  if (jd > 2299160) {
    a = jd + 32044;
    b = INT((4 * a + 3) / 146097);
    c = a - INT((b * 146097) / 4);
  } else {
    b = 0;
    c = jd + 32082;
  }
  const d = INT((4 * c + 3) / 1461);
  const e = c - INT((1461 * d) / 4);
  const m = INT((5 * e + 2) / 153);
  const day = e - INT((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * INT(m / 10);
  const year = b * 100 + d - 4800 + INT(m / 10);
  return { day, month, year };
}

function getNewMoonDay(k, timeZone) {
  const T = k / 1236.85;
  const T2 = T * T;
  const T3 = T2 * T;
  const dr = PI / 180;
  let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  Jd1 = Jd1 + 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
  C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
  C1 = C1 - 0.0004 * Math.sin(dr * 3 * Mpr);
  C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
  C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
  C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
  C1 = C1 + 0.0010 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
  let deltat;
  if (T < -11) {
    deltat = 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3;
  } else {
    deltat = -0.000278 + 0.000265 * T + 0.000262 * T2;
  }
  const JdNew = Jd1 + C1 - deltat;
  return INT(JdNew + 0.5 + timeZone / 24);
}

function getSunLongitudeRaw(jdn, timeZone) {
  const T = (jdn - 2451545.5 - timeZone / 24) / 36525;
  const T2 = T * T;
  const dr = PI / 180;
  const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  let DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
  DL = DL + (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.00029 * Math.sin(dr * 3 * M);
  let L = (L0 + DL) * dr;
  L = L - PI * 2 * INT(L / (PI * 2));
  return L;
}

function getSunLongitude(jdn, timeZone) {
  return INT((getSunLongitudeRaw(jdn, timeZone) / PI) * 6);
}

function getLunarMonth11(yy, timeZone) {
  const off = jdFromDate(31, 12, yy) - 2415021;
  const k = INT(off / 29.530588853);
  let nm = getNewMoonDay(k, timeZone);
  const sunLong = getSunLongitude(nm, timeZone);
  if (sunLong >= 9) {
    nm = getNewMoonDay(k - 1, timeZone);
  }
  return nm;
}

function getLeapMonthOffset(a11, timeZone) {
  const k = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5);
  let last = 0;
  let i = 1;
  let arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
  do {
    last = arc;
    i++;
    arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
  } while (arc !== last && i < 14);
  return i - 1;
}

function convertSolar2Lunar(dd, mm, yy, timeZone = 7) {
  const dayNumber = jdFromDate(dd, mm, yy);
  const k = INT((dayNumber - 2415021.076998695) / 29.530588853);
  let monthStart = getNewMoonDay(k + 1, timeZone);
  if (monthStart > dayNumber) {
    monthStart = getNewMoonDay(k, timeZone);
  }
  let a11 = getLunarMonth11(yy, timeZone);
  let b11 = a11;
  let lunarYear;
  if (a11 >= monthStart) {
    lunarYear = yy;
    a11 = getLunarMonth11(yy - 1, timeZone);
  } else {
    lunarYear = yy + 1;
    b11 = getLunarMonth11(yy + 1, timeZone);
  }
  const lunarDay = dayNumber - monthStart + 1;
  const diff = INT((monthStart - a11) / 29);
  let lunarLeap = 0;
  let lunarMonth = diff + 11;
  if (b11 - a11 > 365) {
    const leapMonthDiff = getLeapMonthOffset(a11, timeZone);
    if (diff >= leapMonthDiff) {
      lunarMonth = diff + 10;
      if (diff === leapMonthDiff) {
        lunarLeap = 1;
      }
    }
  }
  if (lunarMonth > 12) lunarMonth -= 12;
  if (lunarMonth >= 11 && diff < 4) lunarYear -= 1;
  return {
    day: lunarDay,
    month: lunarMonth,
    year: lunarYear,
    leap: lunarLeap === 1,
    jd: dayNumber,
  };
}

function convertLunar2Solar(lunarDay, lunarMonth, lunarYear, lunarLeap = false, timeZone = 7) {
  let a11, b11;
  if (lunarMonth < 11) {
    a11 = getLunarMonth11(lunarYear - 1, timeZone);
    b11 = getLunarMonth11(lunarYear, timeZone);
  } else {
    a11 = getLunarMonth11(lunarYear, timeZone);
    b11 = getLunarMonth11(lunarYear + 1, timeZone);
  }
  const k = INT(0.5 + (a11 - 2415021.076998695) / 29.530588853);
  let off = lunarMonth - 11;
  if (off < 0) off += 12;
  if (b11 - a11 > 365) {
    const leapOff = getLeapMonthOffset(a11, timeZone);
    let leapMonth = leapOff - 2;
    if (leapMonth < 0) leapMonth += 12;
    if (lunarLeap && lunarMonth !== leapMonth) {
      return null;
    } else if (lunarLeap || off >= leapOff) {
      off += 1;
    }
  }
  const monthStart = getNewMoonDay(k + off, timeZone);
  return jdToDate(monthStart + lunarDay - 1);
}

// --- Can Chi Pillars ---
function getCanChiYear(lunarYear) {
  const canIdx = ((lunarYear + 6) % 10 + 10) % 10;
  const chiIdx = ((lunarYear + 8) % 12 + 12) % 12;
  const hg = getHoaGiap(canIdx, chiIdx);
  return { ...hg, text: hg.name };
}

function getCanChiMonth(lunarMonth, lunarYear) {
  const yearCan = ((lunarYear + 6) % 10 + 10) % 10;
  // Ngu Ho Don: Giap/Ky -> Binh Dan (2), At/Canh -> Mau Dan (4), Binh/Tan -> Canh Dan (6), Dinh/Nham -> Nham Dan (8), Mau/Quy -> Giap Dan (0)
  const danCan = ((yearCan % 5) * 2 + 2) % 10;
  const canIdx = (danCan + lunarMonth - 1) % 10;
  const chiIdx = (lunarMonth + 1) % 12; // Month 1 = Dan (2)
  const hg = getHoaGiap(canIdx, chiIdx);
  return { ...hg, text: hg.name };
}

function getCanChiDay(jd) {
  const canIdx = ((jd + 9) % 10 + 10) % 10;
  const chiIdx = ((jd + 1) % 12 + 12) % 12;
  const hg = getHoaGiap(canIdx, chiIdx);
  return { ...hg, text: hg.name };
}

function getCanChiHour(hourChiIdx, dayCanIdx) {
  // Ngu Thu Don: Giap/Ky -> Giap Ty (0), At/Canh -> Binh Ty (2), Binh/Tan -> Mau Ty (4), Dinh/Nham -> Canh Ty (6), Mau/Quy -> Nham Ty (8)
  const tyCan = ((dayCanIdx % 5) * 2) % 10;
  const canIdx = (tyCan + hourChiIdx) % 10;
  const hg = getHoaGiap(canIdx, hourChiIdx);
  return { ...hg, text: hg.name };
}

// --- 24 Solar Terms (Tiết Khí) ---
const TIET_KHI = [
  'Xuân Phân', 'Thanh Minh', 'Cốc Vũ', 'Lập Hạ', 'Tiểu Mãn', 'Mang Chủng',
  'Hạ Chí', 'Tiểu Thử', 'Đại Thử', 'Lập Thu', 'Xử Thử', 'Bạch Lộ',
  'Thu Phân', 'Hàn Lộ', 'Sương Giáng', 'Lập Đông', 'Tiểu Tuyết', 'Đại Tuyết',
  'Đông Chí', 'Tiểu Hàn', 'Đại Hàn', 'Lập Xuân', 'Vũ Thủy', 'Kinh Trập'
];

function getTietKhi(jd, timeZone = 7) {
  const lon = getSunLongitudeRaw(jd + 1, timeZone);
  const idx = Math.floor((lon / (2 * PI)) * 24) % 24;
  return TIET_KHI[idx];
}

// --- 12 Trực (Kiến Trừ Thập Nhị Khách) ---
const TRUC_12 = [
  { name: 'Kiến', rating: 'Trung bình', good: ['Xuất hành', 'Nhậm chức', 'Khai trương'], bad: ['Động thổ', 'Cưới hỏi'], desc: 'Khởi đầu mới, thuận việc nhỏ và mở hướng đi, tránh đào xới lớn.' },
  { name: 'Trừ', rating: 'Tốt', good: ['Chữa bệnh', 'Dọn dẹp', 'Giải trừ', 'Ký kết'], bad: ['Cưới hỏi lớn'], desc: 'Gỡ bỏ trở ngại cũ, làm sạch không gian và bắt đầu mạch lạc.' },
  { name: 'Mãn', rating: 'Tốt', good: ['Khai trương', 'Cưới hỏi', 'Nhập trạch', 'Giao dịch'], bad: ['Kiện tụng'], desc: 'Đầy đủ, viên mãn — thuận lợi cho lễ nghi, giao dịch và tích lũy.' },
  { name: 'Bình', rating: 'Trung bình', good: ['Sửa chữa', 'Học tập', 'Giao lưu'], bad: ['Khởi công lớn'], desc: 'Bình hòa, êm đềm — phù hợp việc thường nhật, cân bằng đôi bên.' },
  { name: 'Định', rating: 'Tốt', good: ['Cưới hỏi', 'Ký kết', 'Nhập trạch', 'Khởi công'], bad: ['Kiện tụng'], desc: 'Ổn định, bền vững — rất hợp việc lập cam kết, dựng nhà, kết duyên.' },
  { name: 'Chấp', rating: 'Trung bình', good: ['Xây dựng', 'Ký kết', 'Thu hoạch'], bad: ['Xuất hành xa', 'Chuyển nhà'], desc: 'Giữ gìn, củng cố nền móng — hợp nắm giữ hơn là xê dịch.' },
  { name: 'Phá', rating: 'Xấu', good: ['Phá dỡ cũ', 'Khám chữa bệnh'], bad: ['Cưới hỏi', 'Khai trương', 'Khởi công', 'Ký kết', 'Xuất hành'], desc: 'Xung phá cái cũ — dân gian thường tránh việc hỷ sự, mở mang.' },
  { name: 'Nguy', rating: 'Xấu', good: ['Tế lễ', 'Cầu an'], bad: ['Xuất hành', 'Khởi công', 'Cưới hỏi'], desc: 'Cần thận trọng cao độ, tránh mạo hiểm hay đi xa gấp gáp.' },
  { name: 'Thành', rating: 'Rất tốt', good: ['Khai trương', 'Cưới hỏi', 'Khởi công', 'Nhập trạch', 'Ký kết', 'Xuất hành', 'Mua xe'], bad: ['Kiện tụng'], desc: 'Thành tựu, trọn vẹn — một trong những Trực đẹp nhất cho việc trọng đại.' },
  { name: 'Thu', rating: 'Khá tốt', good: ['Thu hoạch', 'Giao dịch', 'Nhập kho', 'Mua xe'], bad: ['Khởi công mới'], desc: 'Thu gom thành quả, ký nhận lợi ích, thuận việc hoàn tất.' },
  { name: 'Khai', rating: 'Rất tốt', good: ['Khai trương', 'Xuất hành', 'Nhập trạch', 'Ký kết', 'Cưới hỏi', 'Khởi công', 'Mua xe'], bad: ['An táng'], desc: 'Mở thông bế tắc, khai mở vận hội — rất đẹp cho mở hàng, khởi sự.' },
  { name: 'Bế', rating: 'Xấu', good: ['Đắp đê', 'Lấp hố', 'Nghỉ ngơi'], bad: ['Khai trương', 'Cưới hỏi', 'Xuất hành', 'Ký kết'], desc: 'Đóng kín, thu mình — thích hợp nghỉ dưỡng, tránh khởi sự lớn.' },
];

function getTruc(lunarMonth, dayChiIdx) {
  // Month 1 (Dan = 2) -> Kien at Dan (2)
  const monthChi = (lunarMonth + 1) % 12;
  const idx = ((dayChiIdx - monthChi) % 12 + 12) % 12;
  return TRUC_12[idx];
}

// --- Ngày Hoàng Đạo / Hắc Đạo (12 Thần Sát) ---
const THAN_12 = [
  { name: 'Thanh Long', isHoangDao: true },
  { name: 'Minh Đường', isHoangDao: true },
  { name: 'Thiên Hình', isHoangDao: false },
  { name: 'Chu Tước', isHoangDao: false },
  { name: 'Kim Quỹ', isHoangDao: true },
  { name: 'Kim Đường', isHoangDao: true },
  { name: 'Bạch Hổ', isHoangDao: false },
  { name: 'Ngọc Đường', isHoangDao: true },
  { name: 'Thiên Lao', isHoangDao: false },
  { name: 'Nguyên Vũ', isHoangDao: false },
  { name: 'Tư Mệnh', isHoangDao: true },
  { name: 'Câu Trần', isHoangDao: false },
];

// Starting Chi of Thanh Long for lunar months 1..12:
// Month 1,7 -> Ty(0); 2,8 -> Dan(2); 3,9 -> Thin(4); 4,10 -> Ngo(6); 5,11 -> Than(8); 6,12 -> Tuat(10)
function getNgayHoangDao(lunarMonth, dayChiIdx) {
  const startChi = (((lunarMonth - 1) % 6) * 2) % 12;
  const offset = ((dayChiIdx - startChi) % 12 + 12) % 12;
  return THAN_12[offset];
}

// --- Giờ Hoàng Đạo (Thanh Long Khởi Lệ) ---
// By Day Chi mod 6:
// 0 (Tý, Ngọ): Tý(0), Sửu(1), Mão(3), Ngọ(6), Thân(8), Dậu(9)
// 1 (Sửu, Mùi): Dần(2), Mão(3), Tỵ(5), Thân(8), Tuất(10), Hợi(11)
// 2 (Dần, Thân): Tý(0), Sửu(1), Thìn(4), Tỵ(5), Mùi(7), Tuất(10)
// 3 (Mão, Dậu): Tý(0), Dần(2), Mão(3), Ngọ(6), Mùi(7), Dậu(9)
// 4 (Thìn, Tuất): Dần(2), Thìn(4), Tỵ(5), Thân(8), Dậu(9), Hợi(11)
// 5 (Tỵ, Hợi): Sửu(1), Thìn(4), Ngọ(6), Mùi(7), Tuất(10), Hợi(11)
const GIO_HD_TABLE = [
  [0, 1, 3, 6, 8, 9],
  [2, 3, 5, 8, 10, 11],
  [0, 1, 4, 5, 7, 10],
  [0, 2, 3, 6, 7, 9],
  [2, 4, 5, 8, 9, 11],
  [1, 4, 6, 7, 10, 11],
];

function getGioHoangDao(dayChiIdx) {
  const hdSet = new Set(GIO_HD_TABLE[((dayChiIdx % 6) + 6) % 6]);
  return CANH_GIO.map((g) => ({
    ...g,
    isHoangDao: hdSet.has(g.idx),
  }));
}

// --- 28 Nhị Thập Bát Tú ---
const TU_28 = [
  { name: 'Giác', rating: 'Tốt', hanh: 'Mộc', desc: 'Cát tú — thuận cưới hỏi, khởi sự, đi xa.' },
  { name: 'Cang', rating: 'Xấu', hanh: 'Kim', desc: 'Hung tú — tránh động thổ, cưới hỏi lớn.' },
  { name: 'Đê', rating: 'Xấu', hanh: 'Thổ', desc: 'Hung tú — nên thận trọng việc đại sự.' },
  { name: 'Phòng', rating: 'Tốt', hanh: 'Thái Dương', desc: 'Đại cát — thuận khai trương, nhập trạch, cưới hỏi.' },
  { name: 'Tâm', rating: 'Xấu', hanh: 'Thái Âm', desc: 'Hung tú — hợp tế lễ, tránh khởi công.' },
  { name: 'Vĩ', rating: 'Tốt', hanh: 'Hỏa', desc: 'Cát tú — tốt cho xây dựng, cưới hỏi, mở mang.' },
  { name: 'Cơ', rating: 'Tốt', hanh: 'Thủy', desc: 'Cát tú — thuận khai trương, xuất hành, ký kết.' },
  { name: 'Đẩu', rating: 'Tốt', hanh: 'Mộc', desc: 'Cát tú — tốt cho dựng nhà, giao dịch, mở rộng.' },
  { name: 'Ngưu', rating: 'Xấu', hanh: 'Kim', desc: 'Hung tú — tránh cưới hỏi, mở hàng.' },
  { name: 'Nữ', rating: 'Xấu', hanh: 'Thổ', desc: 'Hung tú — hợp việc thường nhật, tránh đại sự.' },
  { name: 'Hư', rating: 'Xấu', hanh: 'Thái Dương', desc: 'Hung tú — tránh động thổ, cưới gả.' },
  { name: 'Nguy', rating: 'Xấu', hanh: 'Thái Âm', desc: 'Hung tú — cẩn trọng khi di chuyển, xây dựng.' },
  { name: 'Thất', rating: 'Tốt', hanh: 'Hỏa', desc: 'Đại cát — rất thuận khởi công, cưới hỏi, nhập trạch.' },
  { name: 'Bích', rating: 'Tốt', hanh: 'Thủy', desc: 'Đại cát — thuận mọi việc hỷ sự, khai trương, học hành.' },
  { name: 'Khuê', rating: 'Trung bình', hanh: 'Mộc', desc: 'Bình tú — hợp học hành, văn thư, tránh động thổ.' },
  { name: 'Lâu', rating: 'Tốt', hanh: 'Kim', desc: 'Cát tú — thuận cưới hỏi, khởi công, giao dịch.' },
  { name: 'Vị', rating: 'Tốt', hanh: 'Thổ', desc: 'Cát tú — thuận khai trương, xây dựng, cưới gả.' },
  { name: 'Mão', rating: 'Xấu', hanh: 'Thái Dương', desc: 'Hung tú — tránh việc trọng đại, nên bình tâm.' },
  { name: 'Tất', rating: 'Tốt', hanh: 'Thái Âm', desc: 'Đại cát — thuận khởi công, cưới hỏi, khai trương.' },
  { name: 'Chủy', rating: 'Xấu', hanh: 'Hỏa', desc: 'Hung tú — nên hoãn việc khởi sự lớn.' },
  { name: 'Sâm', rating: 'Tốt', hanh: 'Thủy', desc: 'Cát tú — tốt cho khởi công, xuất hành, ký kết.' },
  { name: 'Tỉnh', rating: 'Tốt', hanh: 'Mộc', desc: 'Cát tú — thuận mở mang, xây dựng, học vấn.' },
  { name: 'Quỷ', rating: 'Xấu', hanh: 'Kim', desc: 'Hung tú — tránh cưới hỏi, khai trương.' },
  { name: 'Liễu', rating: 'Xấu', hanh: 'Thổ', desc: 'Hung tú — tránh khởi công, mở cửa hàng.' },
  { name: 'Tinh', rating: 'Trung bình', hanh: 'Thái Dương', desc: 'Bình tú — hợp sửa sang, tránh việc hỷ lớn.' },
  { name: 'Trương', rating: 'Tốt', hanh: 'Thái Âm', desc: 'Đại cát — thuận cưới hỏi, khai trương, xuất hành.' },
  { name: 'Dực', rating: 'Xấu', hanh: 'Hỏa', desc: 'Hung tú — tránh cưới gả, ký kết lớn.' },
  { name: 'Chẩn', rating: 'Tốt', hanh: 'Thủy', desc: 'Cát tú — thuận xuất hành, cưới hỏi, nhập trạch.' },
];

function getNhiThapBatTu(jd) {
  // Công thức đã kiểm chứng 10/12/2026 (menhly/lichvannien/thientue/santajsc):
  // (JDN + 11) % 28 với Giác = 0. VD: 10/12/2026 (JDN 2461385) -> Giác;
  // 01/01/2026 (JDN 2461042) -> Tỉnh; 01/01/2000 (JDN 2451545) -> Vị.
  // Công thức cũ (jd - 2451545 + 10) cho sai (10/12/2026 ra Quỷ thay vì Giác).
  const idx = (((jd + 11) % 28) + 28) % 28;
  return TU_28[idx];
}

// --- Ngũ Hành Relations ---
const SINH_MAP = { Kim: 'Thủy', Thủy: 'Mộc', Mộc: 'Hỏa', Hỏa: 'Thổ', Thổ: 'Kim' };
const KHAC_MAP = { Kim: 'Mộc', Mộc: 'Thổ', Thổ: 'Thủy', Thủy: 'Hỏa', Hỏa: 'Kim' };

function getNguHanhRelation(hanhA, hanhB) {
  if (hanhA === hanhB) return { type: 'hoa', label: 'Tương Hòa (Bình hòa)', score: 4 };
  if (SINH_MAP[hanhA] === hanhB) return { type: 'sinh_xuat', label: `${hanhA} sinh ${hanhB} (Tương sinh)`, score: 6 };
  if (SINH_MAP[hanhB] === hanhA) return { type: 'sinh_nhap', label: `${hanhB} sinh ${hanhA} (Được tương sinh)`, score: 8 };
  if (KHAC_MAP[hanhA] === hanhB) return { type: 'khac_xuat', label: `${hanhA} khắc ${hanhB} (Khắc nhẹ)`, score: -3 };
  return { type: 'khac_nhap', label: `${hanhB} khắc ${hanhA} (Tương khắc)`, score: -7 };
}

// --- Complete Day Summary ---
function getFullDayInfo(dd, mm, yy) {
  const lunar = convertSolar2Lunar(dd, mm, yy, 7);
  const yearCC = getCanChiYear(lunar.year);
  const monthCC = getCanChiMonth(lunar.month, lunar.year);
  const dayCC = getCanChiDay(lunar.jd);
  const truc = getTruc(lunar.month, dayCC.chiIdx);
  const hoangDao = getNgayHoangDao(lunar.month, dayCC.chiIdx);
  const gioHoangDao = getGioHoangDao(dayCC.chiIdx);
  const tu = getNhiThapBatTu(lunar.jd);
  const tietKhi = getTietKhi(lunar.jd, 7);
  const dateObj = new Date(yy, mm - 1, dd);

  // Folk taboo days
  const tamNuongDays = [3, 7, 13, 18, 22, 27];
  const nguyetKyDays = [5, 14, 23];
  // Sat Chu Chi by lunar month (1..12): Ty, Ty, Mui, Mao, Than, Tuat, Suu, Hoi, Ngo, Dau, Dan, Thin
  const satChuChiByMonth = [5, 0, 7, 3, 8, 10, 1, 11, 6, 9, 2, 4];
  const isTamNuong = tamNuongDays.includes(lunar.day);
  const isNguyetKy = nguyetKyDays.includes(lunar.day);
  const isSatChu = dayCC.chiIdx === satChuChiByMonth[(lunar.month - 1) % 12];

  return {
    solar: { day: dd, month: mm, year: yy, weekday: dateObj.getDay() },
    lunar,
    jd: lunar.jd,
    yearCC,
    monthCC,
    dayCC,
    truc,
    hoangDao,
    gioHoangDao,
    tu,
    tietKhi,
    taboos: {
      isTamNuong,
      isNguyetKy,
      isSatChu,
    },
  };
}

// ==========================================================================
// MÀU SẮC CHỦ ĐẠO & NGŨ HÀNH PALETTE ENGINE
// Editorial curated swatches grounded in traditional Ngũ Hành Tương Sinh / Tương Khắc
// ==========================================================================
const NGU_HANH_SWATCHES = {
  Kim: [
    { name: 'Trắng Ngà', hex: '#F3EFE6', textDark: true, tone: 'Thanh lịch · Tinh gọn' },
    { name: 'Vàng Champagne', hex: '#D8C194', textDark: true, tone: 'Sang trọng · Quý phái' },
    { name: 'Bạc Ngọc Trai', hex: '#C7CCD1', textDark: true, tone: 'Minh bạch · Sắc sảo' },
    { name: 'Ghi Xám Lụa', hex: '#888F96', textDark: false, tone: 'Điềm đạm · Chuẩn mực' },
  ],
  Mộc: [
    { name: 'Xanh Lục Bảo', hex: '#235B46', textDark: false, tone: 'Sinh sôi · Bền chí' },
    { name: 'Xanh Ngọc Bích', hex: '#4B7F6D', textDark: false, tone: 'Tươi mới · Hài hòa' },
    { name: 'Xanh Rêu Trầm', hex: '#5D6E52', textDark: false, tone: 'Điềm tĩnh · Tự nhiên' },
    { name: 'Xanh Lá Mạ', hex: '#86A37E', textDark: true, tone: 'Nhẹ nhàng · Phục hồi' },
  ],
  Thủy: [
    { name: 'Xanh Lam Đêm', hex: '#1F3A56', textDark: false, tone: 'Sâu sắc · Trí tuệ' },
    { name: 'Xanh Cổ Vịt', hex: '#2A5B68', textDark: false, tone: 'Linh hoạt · Tinh tế' },
    { name: 'Đen Tuyền', hex: '#26282C', textDark: false, tone: 'Bản lĩnh · Kín đáo' },
    { name: 'Xanh Khói Dịu', hex: '#6F869A', textDark: false, tone: 'Thư thái · Dịu nhẹ' },
  ],
  Hỏa: [
    { name: 'Đỏ Rượu Vang', hex: '#6B1D2A', textDark: false, tone: 'Quyết đoán · Nổi bật' },
    { name: 'Cam Đất Ấm', hex: '#B8613C', textDark: false, tone: 'Nhiệt huyết · Sáng tạo' },
    { name: 'Hồng San Hô Trầm', hex: '#B86264', textDark: false, tone: 'Ấm áp · Duyên dáng' },
    { name: 'Tím Mận Trầm', hex: '#6E3552', textDark: false, tone: 'Chiều sâu · Lôi cuốn' },
  ],
  Thổ: [
    { name: 'Vàng Đất Cổ', hex: '#C49D5A', textDark: true, tone: 'Vững chãi · Tích lũy' },
    { name: 'Kem Cát Ấm', hex: '#E1D2B8', textDark: true, tone: 'Bình an · Dễ phối' },
    { name: 'Nâu Hổ Phách', hex: '#8D5C38', textDark: false, tone: 'Đáng tin · Ấm cúng' },
    { name: 'Nâu Cacao', hex: '#5F4636', textDark: false, tone: 'Chín chắn · Kiên định' },
  ],
};

// Element that generates X (Sinh nhập — best nurturing support)
const GENERATED_BY = { Kim: 'Thổ', Thủy: 'Kim', Mộc: 'Thủy', Hỏa: 'Mộc', Thổ: 'Hỏa' };
// Element that X generates (Sinh xuất)
const GENERATES = { Kim: 'Thủy', Thủy: 'Mộc', Mộc: 'Hỏa', Hỏa: 'Thổ', Thổ: 'Kim' };
// Element that controls X (Khắc nhập — colors to tone down)
const CONTROLLED_BY = { Kim: 'Hỏa', Mộc: 'Kim', Thủy: 'Thổ', Hỏa: 'Thủy', Thổ: 'Mộc' };

function getMenhColorProfile(hanh, napAm = '') {
  const supportHanh = GENERATED_BY[hanh] || 'Thổ';
  const avoidHanh = CONTROLLED_BY[hanh] || 'Hỏa';
  return {
    hanh,
    napAm,
    supportHanh,
    avoidHanh,
    supportSwatches: NGU_HANH_SWATCHES[supportHanh].slice(0, 2),
    ownSwatches: NGU_HANH_SWATCHES[hanh].slice(0, 2),
    avoidSwatches: NGU_HANH_SWATCHES[avoidHanh].slice(0, 2),
  };
}

function computeDailyColorGuide(dayInfo, personHanh = null, personNapAm = null) {
  const dayHanh = dayInfo.dayCC.hanh;
  const anchorHanh = personHanh || dayHanh;
  const supportHanh = GENERATED_BY[anchorHanh]; // Tương sinh (nuôi dưỡng bản mệnh)
  const avoidHanh = CONTROLLED_BY[anchorHanh];  // Khắc nhập (nên tránh mặc chủ đạo)
  const gentleHanh = GENERATES[anchorHanh];     // Dịu hòa / thư giãn

  // Rotate swatch pick cleanly by Julian Day Number so daily colors refresh each day
  const rot = dayInfo.jd % 4;
  const pick = (h, offset = 0) => {
    const arr = NGU_HANH_SWATCHES[h];
    return { ...arr[(rot + offset) % arr.length], hanh: h };
  };

  // Primary daily lucky color + 4 practical everyday swatches (Career, Money, Love, Health)
  const careerSwatch = pick(supportHanh, 0);
  const moneySwatch = pick(anchorHanh, 1);
  const loveSwatch = pick(
    personHanh ? (dayHanh === avoidHanh ? supportHanh : dayHanh) : supportHanh,
    2
  );
  const healthSwatch = pick(
    gentleHanh === avoidHanh ? supportHanh : anchorHanh,
    3
  );

  // 2 Colors to Avoid wearing as main outfit today
  const avoidSwatches = [pick(avoidHanh, 0), pick(avoidHanh, 2)];

  // Everyday plain-Vietnamese outfit suggestion ("Hôm nay ra đường nên mặc màu gì?")
  const outfitIdea = `Ra đường hôm nay, người mệnh ${anchorHanh} nên ưu tiên mặc áo/váy màu ${careerSwatch.name} hoặc ${moneySwatch.name}; có thể phối thêm túi, khăn hoặc đồng hồ màu ${loveSwatch.name} để cả ngày gọn gàng và dễ gặp việc thuận.`;

  const mainLuckySummary = `Màu may mắn nhất hôm nay (${dayInfo.dayCC.text}) cho mệnh ${anchorHanh} là ${careerSwatch.name} (hành ${careerSwatch.hanh}) và ${moneySwatch.name} (hành ${moneySwatch.hanh}).`;

  const connectionNote = personHanh
    ? `Dựa theo Mệnh ${personHanh}${personNapAm && !personNapAm.startsWith('Mệnh ') ? ` (${personNapAm})` : ''} của bạn kết hợp năng lượng ngày ${dayInfo.dayCC.text} (hành ${dayHanh}).`
    : `Đang gợi ý theo năng lượng ngày ${dayInfo.dayCC.text} (hành ${dayHanh}). Nhập nhanh năm sinh hoặc chọn Mệnh (Kim · Mộc · Thủy · Hỏa · Thổ) để xem đúng màu hợp mệnh của bạn.`;

  return {
    dayHanh,
    anchorHanh,
    supportHanh,
    avoidHanh,
    isPersonalized: Boolean(personHanh),
    primarySwatch: careerSwatch,
    secondarySwatch: moneySwatch,
    outfitIdea,
    mainLuckySummary,
    connectionNote,
    luckyRoles: [
      {
        id: 'career',
        role: 'Đi làm · Gặp khách',
        icon: '❖',
        badge: `Hợp mệnh ${anchorHanh}`,
        swatch: careerSwatch,
        benefit: `Mặc màu này hôm nay để đi làm, họp hành hay gặp đối tác thấy tự tin và dễ được ủng hộ hơn.`,
      },
      {
        id: 'money',
        role: 'Tiền bạc · Chốt việc',
        icon: '◉',
        badge: `Bản mệnh ${moneySwatch.hanh}`,
        swatch: moneySwatch,
        benefit: `Mặc màu này hôm nay để giữ đầu óc tỉnh táo, chốt công việc và quản lý chi tiêu chắc tay hơn.`,
      },
      {
        id: 'love',
        role: 'Hẹn hò · Giao tiếp',
        icon: '✦',
        badge: `Hài hòa ngày ${dayInfo.dayCC.chi}`,
        swatch: loveSwatch,
        benefit: `Mặc màu này hôm nay để tạo thiện cảm nhẹ nhàng, trò chuyện với người thương hay gia đình thêm ấm áp.`,
      },
      {
        id: 'health',
        role: 'Thư thái · Giữ sức',
        icon: '✿',
        badge: `Dịu mắt · Cân bằng`,
        swatch: healthSwatch,
        benefit: `Mặc màu này hôm nay để tinh thần nhẹ nhàng, bớt áp lực và giữ nhịp sinh hoạt dễ chịu cả ngày.`,
      },
    ],
    avoidSwatches,
    avoidNote: `Tránh mặc nguyên cây màu ${avoidSwatches.map((s) => s.name).join(' hoặc ')} hôm nay (hành ${avoidHanh} khắc mệnh ${anchorHanh}); nếu thích chỉ nên dùng làm điểm nhấn nhỏ như dây đeo hay họa tiết phụ.`,
  };
}

// ===== profiles.js =====
// Thiên Thư v3.0 — Hồ Sơ Gia Đình (localStorage only, never sent to any server)

const STORAGE_KEY = 'thien_thu_v3_profiles';
const ACTIVE_KEY = 'thien_thu_v3_active_profile';

const RELATION_OPTIONS = [
  'Bản thân',
  'Vợ / Chồng',
  'Con cái',
  'Cha / Mẹ',
  'Anh / Chị / Em',
  'Người thân',
  'Bạn bè',
];

const SAMPLE_CHART_DATA = {
  name: 'Nguyễn Minh Quân (Lá số mẫu)',
  relation: 'Bản thân',
  birthDate: '1992-08-15',
  calendarType: 'solar',
  hourIdx: 4, // Giờ Thìn (07:00 - 09:00)
  gender: 'nam',
  notes: 'Lá số mẫu minh họa đầy đủ 109 sao, Tứ Hóa và chu kỳ Đại hạn.',
};

const SAMPLE_CHART_1995 = {
  name: '',
  relation: 'Bản thân',
  birthDate: '1995-03-15',
  calendarType: 'solar',
  hourIdx: 0, // Giờ Tý (23:00 - 01:00)
  gender: 'nam',
  viewYear: 2026,
  viewMonth: 1,
  notes: 'Lá số mẫu minh họa.',
};

function generateId() {
  return 'pf_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
}

function loadProfiles() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveProfilesList(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

function getActiveProfileId() {
  try {
    return localStorage.getItem(ACTIVE_KEY) || '';
  } catch {
    return '';
  }
}

function setActiveProfileId(id) {
  try {
    if (id) localStorage.setItem(ACTIVE_KEY, id);
    else localStorage.removeItem(ACTIVE_KEY);
  } catch {
    // ignore storage errors
  }
}

function getActiveProfile() {
  const list = loadProfiles();
  if (!list.length) return null;
  const activeId = getActiveProfileId();
  return list.find((p) => p.id === activeId) || list[0];
}

function upsertProfile(profileData) {
  const list = loadProfiles();
  let saved;
  if (profileData.id) {
    const idx = list.findIndex((p) => p.id === profileData.id);
    if (idx >= 0) {
      saved = { ...list[idx], ...profileData, updatedAt: new Date().toISOString() };
      list[idx] = saved;
    }
  }
  if (!saved) {
    saved = {
      id: generateId(),
      name: (profileData.name || 'Thành viên mới').trim(),
      relation: profileData.relation || 'Bản thân',
      birthDate: profileData.birthDate || '1992-08-15',
      calendarType: profileData.calendarType || 'solar',
      hourIdx: Number.isFinite(Number(profileData.hourIdx)) ? Number(profileData.hourIdx) : 4,
      gender: profileData.gender === 'nu' ? 'nu' : 'nam',
      notes: (profileData.notes || '').trim(),
      createdAt: new Date().toISOString(),
    };
    list.unshift(saved);
  }
  saveProfilesList(list);
  if (!getActiveProfileId() || list.length === 1) {
    setActiveProfileId(saved.id);
  }
  window.dispatchEvent(new CustomEvent('profiles-changed', { detail: { list, saved } }));
  return saved;
}

function deleteProfile(id) {
  const list = loadProfiles().filter((p) => p.id !== id);
  saveProfilesList(list);
  if (getActiveProfileId() === id) {
    setActiveProfileId(list[0]?.id || '');
  }
  window.dispatchEvent(new CustomEvent('profiles-changed', { detail: { list } }));
  return list;
}

function getProfileById(id) {
  return loadProfiles().find((p) => p.id === id) || null;
}

// ===== vip-code.js =====
// Thiên Thư v3.10.1 — Mã khôi phục VIP / Sao lưu 1 chạm (localStorage only, không máy chủ).
// Mã VIP là chuỗi ngắn tự chứa dữ liệu lá số + trạng thái VIP, kèm mã kiểm tra 4 ký tự
// để phát hiện gõ sai. Định dạng: TT1-YYYYMMDD-S|L-HH-M|F-YYYY-XXXX
// (vd. TT1-19950315-S-00-M-2026-7K2Q). Tên đương số KHÔNG nằm trong mã (chỉ là nhãn hiển
// thị) — khi khôi phục, người dùng nhập/xác nhận lại tên; bản .txt tải về có ghi đầy đủ tên.
// Mã KHÔNG phải mật khẩu thanh toán: ứng dụng chạy tĩnh, không có máy chủ xác minh;
// mã chỉ dùng để sao lưu/khôi phục lá số + trạng thái VIP trên thiết bị của chính người dùng.

const VIP_CODE_KEY = 'thien_thu_v3_vip';
const VIP_CODE_SALT = 'thien-thu-vip-v1';

function vipChecksum(payload) {
  let h = 0x811c9dc5;
  const s = `${payload}|${VIP_CODE_SALT}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  const ALPH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // bỏ 0/O/1/I/L để tránh gõ nhầm
  let out = '';
  let v = h;
  for (let i = 0; i < 4; i++) {
    out += ALPH[v & 31];
    v >>>= 5;
  }
  return out;
}

function encodeVipCode({ birthDate, calendarType, hourIdx, gender, viewYear }) {
  const d = String(birthDate || '').replaceAll('-', '');
  if (!/^\d{8}$/.test(d)) return '';
  const y = Number(viewYear) || new Date().getFullYear();
  const payload = `${d}-${calendarType === 'lunar' ? 'L' : 'S'}-${String(Number(hourIdx) || 0).padStart(2, '0')}-${gender === 'nu' ? 'F' : 'M'}-${y}`;
  return `TT1-${payload}-${vipChecksum(payload)}`;
}

function decodeVipCode(raw) {
  const code = String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
  const m = code.match(/^TT1-(\d{8})-([SL])-(\d{2})-([MF])-(\d{4})-([A-Z2-9]{4})$/);
  if (!m) {
    return { ok: false, error: 'Mã VIP không đúng định dạng. Mã có dạng TT1-19950315-S-00-M-2026-XXXX.' };
  }
  const [, d, cal, hh, g, y, cks] = m;
  const payload = `${d}-${cal}-${hh}-${g}-${y}`;
  if (vipChecksum(payload) !== cks) {
    return { ok: false, error: 'Mã VIP không hợp lệ (sai mã kiểm tra) — bạn kiểm tra lại từng ký tự nhé.' };
  }
  return {
    ok: true,
    data: {
      birthDate: `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`,
      calendarType: cal === 'L' ? 'lunar' : 'solar',
      hourIdx: Number(hh),
      gender: g === 'F' ? 'nu' : 'nam',
      viewYear: Number(y),
    },
  };
}

function loadVipState() {
  try {
    const raw = localStorage.getItem(VIP_CODE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveVipState(state) {
  try {
    localStorage.setItem(VIP_CODE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

function clearVipState() {
  try {
    localStorage.removeItem(VIP_CODE_KEY);
  } catch {
    // ignore storage errors
  }
}

// Gói VIP "Tổng Quan 1 Năm" có hiệu lực trong năm xem hạn đã mua.
function isVipStateActive(st) {
  if (!st || !Number.isFinite(Number(st.viewYear))) return false;
  return Number(st.viewYear) >= new Date().getFullYear();
}

// Khôi phục lá số + VIP từ mã. Trả về { ok, error?, profile?, vipActive?, viewYear?, data? }.
function restoreFromVipCode(rawCode, displayName) {
  const r = decodeVipCode(rawCode);
  if (!r.ok) return r;
  const d = r.data;
  const name = String(displayName || '').trim() || 'Đương số (khôi phục từ mã VIP)';
  // Dùng lại hồ sơ đã có cùng dữ liệu sinh (tránh tạo trùng khi khôi phục nhiều lần).
  const existing = loadProfiles().find(
    (p) =>
      p.birthDate === d.birthDate &&
      (p.calendarType || 'solar') === d.calendarType &&
      Number(p.hourIdx) === d.hourIdx &&
      p.gender === d.gender,
  );
  let profile = existing;
  if (!existing) {
    profile = upsertProfile({
      name,
      relation: 'Bản thân',
      birthDate: d.birthDate,
      calendarType: d.calendarType,
      hourIdx: d.hourIdx,
      gender: d.gender,
      notes: 'Khôi phục từ Mã VIP Thiên Thư.',
    });
  } else if (name !== 'Đương số (khôi phục từ mã VIP)' && existing.name !== name) {
    // Giữ tên người dùng vừa nhập khi khôi phục (tên không nằm trong mã, chỉ là nhãn).
    const list = loadProfiles();
    const idx = list.findIndex((p) => p.id === existing.id);
    if (idx >= 0) {
      list[idx] = { ...list[idx], name };
      saveProfilesList(list);
      profile = { ...existing, name };
    }
  }
  setActiveProfileId(profile.id);
  const vipActive = isVipStateActive({ viewYear: d.viewYear });
  if (vipActive) {
    saveVipState({
      code: String(rawCode).trim().toUpperCase().replace(/\s+/g, ''),
      viewYear: d.viewYear,
      birthDate: d.birthDate,
      calendarType: d.calendarType,
      hourIdx: d.hourIdx,
      gender: d.gender,
      name: profile.name,
      unlockedAt: new Date().toISOString(),
    });
  }
  return { ok: true, profile, vipActive, viewYear: d.viewYear, data: d };
}

// Nội dung file .txt "Thẻ Mã VIP" (tải về khi mở khóa VIP).
function buildVipCodeCardText(code, chartName, formState) {
  const st = loadVipState();
  const viewYear = (st && st.viewYear) || formState.viewYear || new Date().getFullYear();
  const lines = [
    'THIÊN THƯ — THẺ MÃ VIP (Sao lưu lá số)',
    '========================================',
    `Mã VIP: ${code}`,
    `Đương số: ${chartName || 'Đương số'}`,
    `Ngày sinh: ${formState.birthDate || ''} (${formState.calendarType === 'lunar' ? 'Âm lịch' : 'Dương lịch'}) · ${CANH_GIO[Number(formState.hourIdx) || 0]?.label || ''} · ${formState.gender === 'nu' ? 'Nữ' : 'Nam'}`,
    `Gói VIP: Tổng Quan Tử Vi 1 Năm ${viewYear} — 50.000đ`,
    `Hiệu lực VIP: tới 31/12/${viewYear}`,
    '',
    'Đổi máy hoặc xóa trình duyệt? Chỉ cần nhập lại Mã VIP để khôi phục trọn bộ lá số trong 1 năm.',
    'Cách khôi phục: Mở Thiên Thư → tab Tử Vi hoặc Hồ sơ → nhập Mã VIP ở ô "Khôi phục bằng Mã VIP".',
    'Lưu ý: Mã VIP chỉ lưu trên thiết bị của bạn, Thiên Thư không gửi dữ liệu lên máy chủ.',
  ];
  return lines.join('\n');
}

function downloadVipCodeCard() {
  const st = loadVipState();
  const code = (st && st.code) || (currentChart ? encodeVipCode({ ...currentFormState, viewYear: currentFormState.viewYear }) : '');
  if (!code) {
    showToast('Chưa có mã VIP — hãy mở khóa VIP trước.');
    return;
  }
  const fs = st
    ? { birthDate: st.birthDate, calendarType: st.calendarType, hourIdx: st.hourIdx, gender: st.gender, viewYear: st.viewYear }
    : currentFormState;
  const text = buildVipCodeCardText(code, (st && st.name) || (currentChart ? currentChart.name : currentFormState.name), fs);
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'thien-thu-ma-vip.txt';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast('Đã tải Thẻ Mã VIP (.txt) — giữ kỹ mã để khôi phục khi đổi máy.');
}

async function copyTextToClipboard(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to legacy method
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    return true;
  } catch {
    return false;
  }
}

// ===== tuvi-data.js =====
// Thiên Thư v3.0 — Complete 109-Star Tử Vi Đẩu Số Metadata (Nam Phái)

const PALACE_NAMES = [
  'Mệnh',
  'Phụ Mẫu',
  'Phúc Đức',
  'Điền Trạch',
  'Quan Lộc',
  'Nô Bộc',
  'Thiên Di',
  'Tật Ách',
  'Tài Bạch',
  'Tử Tức',
  'Phu Thê',
  'Huynh Đệ',
];

const PALACE_META = {
  'Mệnh': {
    domain: 'Bản tính, khí chất, xu hướng sống và nền tảng tư duy',
    focus: 'phản ánh cốt cách tự nhiên, cách bạn nhìn nhận thế giới và chủ động kiến tạo đường đời',
  },
  'Phụ Mẫu': {
    domain: 'Cha mẹ, người lớn tuổi, cấp trên và nền nếp gia đình',
    focus: 'cho thấy tương tác với đấng sinh thành, môi trường trưởng thành và duyên với bậc tiền bối',
  },
  'Phúc Đức': {
    domain: 'Đời sống tinh thần, tâm an, dòng họ và giá trị nội tại',
    focus: 'phản ánh độ an yên trong tâm hồn, truyền thống gia tộc và nguồn năng lượng nuôi dưỡng tinh thần',
  },
  'Điền Trạch': {
    domain: 'Nhà cửa, đất đai, không gian sống và tài sản tích lũy bền vững',
    focus: 'cho thấy duyên với nơi an cư, cách bạn chăm chút tổ ấm và tích tụ tài sản lâu dài',
  },
  'Quan Lộc': {
    domain: 'Sự nghiệp, chuyên môn, phong cách làm việc và vị thế xã hội',
    focus: 'nêu bật phong cách hành động, môi trường nghề nghiệp phù hợp và nhịp độ phát triển công danh',
  },
  'Nô Bộc': {
    domain: 'Bạn bè, đồng nghiệp, cộng sự và mạng lưới giao tiếp',
    focus: 'phản ánh mối quan hệ xã giao, sự đồng hành của đội ngũ và cách bạn hợp tác với người xung quanh',
  },
  'Thiên Di': {
    domain: 'Xuất hành, giao tiếp xã hội, thích nghi môi trường mới',
    focus: 'cho thấy hình ảnh của bạn khi bước ra ngoài xã hội, cơ hội khi đi xa và khả năng thích ứng',
  },
  'Tật Ách': {
    domain: 'Thể trạng, thói quen sinh hoạt và điểm cần chăm sóc sức khỏe',
    focus: 'nhắc nhở những khía cạnh thân tâm cần chú ý điều độ, nghỉ ngơi và phòng ngừa áp lực',
  },
  'Tài Bạch': {
    domain: 'Cách tạo lập thu nhập, quản lý tài chính và quan niệm tiền bạc',
    focus: 'phản ánh phương thức kiếm tiền, thói quen chi tiêu và khả năng cân bằng tài chính cá nhân',
  },
  'Tử Tức': {
    domain: 'Con cái, thế hệ kế tiếp, sáng tạo và học trò',
    focus: 'cho thấy mối duyên với con cháu, phong cách nuôi dưỡng và khả năng truyền đạt kinh nghiệm',
  },
  'Phu Thê': {
    domain: 'Hôn nhân, tình cảm gắn bó và cách đồng hành cùng bạn đời',
    focus: 'phản ánh kỳ vọng trong tình yêu, nhịp điệu hòa hợp và điều giúp mối quan hệ bền chặt',
  },
  'Huynh Đệ': {
    domain: 'Anh chị em, người thân ngang hàng và bạn hữu thân thiết',
    focus: 'cho thấy tình cảm anh em trong nhà, sự tương trợ lẫn nhau và cách chia sẻ trách nhiệm',
  },
};

// Brightness codes per Chi (0=Tý .. 11=Hợi): M=Miếu, V=Vượng, Đ=Đắc, B=Bình, H=Hãm
const CHINH_TINH_META = {
  'Tử Vi': {
    hanh: 'Thổ',
    type: 'chinh',
    polarity: 'cat',
    brightness: ['B', 'M', 'M', 'V', 'Đ', 'V', 'M', 'M', 'V', 'B', 'Đ', 'V'],
    short: 'Đế tinh chủ tôn quý, lãnh đạo, trầm ổn và biết quy tụ.',
    trait: 'có khí chất điềm đạm, trọng danh dự, có thiên hướng dẫn dắt và tổ chức hệ thống',
    career: 'phù hợp vai trò quản lý, điều phối, hoạch định chiến lược hoặc chuyên gia đầu ngành',
    wealth: 'có xu hướng tích lũy vững chắc theo uy tín và vị thế chuyên môn',
    love: 'đề cao sự tôn trọng, chín chắn và gắn bó có nguyên tắc',
    health: 'nên chú ý cân bằng tỳ vị, giấc ngủ và giảm áp lực ôm đồm trách nhiệm',
  },
  'Thiên Cơ': {
    hanh: 'Mộc',
    type: 'chinh',
    polarity: 'cat',
    brightness: ['M', 'H', 'Đ', 'V', 'Đ', 'B', 'M', 'H', 'Đ', 'V', 'Đ', 'B'],
    short: 'Thiện tinh chủ trí tuệ, mưu lược, linh hoạt và nhân hậu.',
    trait: 'nhanh nhạy, giàu ý tưởng, khéo phân tích và dễ thích nghi với đổi mới',
    career: 'hợp lĩnh vực tư vấn, công nghệ, nghiên cứu, giáo dục, thiết kế hoặc hoạch định',
    wealth: 'tạo thu nhập nhờ trí tuệ, kỹ năng chuyên sâu và sự nhạy bén thời cuộc',
    love: 'tinh tế, coi trọng sự đồng điệu trong trò chuyện và tư duy',
    health: 'nên chăm sóc hệ thần kinh, gan mật và tránh suy nghĩ quá độ vào ban đêm',
  },
  'Thái Dương': {
    hanh: 'Hỏa',
    type: 'chinh',
    polarity: 'cat',
    brightness: ['H', 'H', 'V', 'M', 'V', 'M', 'M', 'Đ', 'B', 'B', 'H', 'H'],
    short: 'Quý tinh chủ quang minh, nhiệt huyết, cống hiến và uy tín.',
    trait: 'rộng rãi, thẳng thắn, giàu nhiệt tâm và sẵn lòng nâng đỡ người khác',
    career: 'tỏa sáng trong lĩnh vực cộng đồng, truyền thông, quản trị, giáo dục hoặc đối ngoại',
    wealth: 'thiên về tạo giá trị rộng lớn, danh tiếng đi trước giúp tài lộc thuận dòng',
    love: 'chân thành, nồng ấm, cần chú ý lắng nghe thay vì quá vội vàng quyết định',
    health: 'cần giữ điều độ tim mạch, thị lực và tránh làm việc quá sức kéo dài',
  },
  'Vũ Khúc': {
    hanh: 'Kim',
    type: 'chinh',
    polarity: 'cat',
    brightness: ['V', 'M', 'Đ', 'B', 'M', 'B', 'V', 'M', 'Đ', 'B', 'M', 'B'],
    short: 'Tài tinh chủ quyết đoán, thực tế, kỷ luật và hành động.',
    trait: 'cứng cỏi, rõ ràng, trọng hiệu quả thực tiễn và bền bỉ với mục tiêu',
    career: 'mạnh về tài chính, kỹ thuật, kinh doanh, vận hành hoặc quản trị dự án',
    wealth: 'có tư duy thực tế trong hoạch định ngân sách và tạo nguồn thu chủ động',
    love: 'thủy chung qua hành động hơn là lời hoa mỹ, nên thêm sự mềm mỏng khi sẻ chia',
    health: 'chú ý hệ hô hấp, xương khớp và dành thời gian thư giãn để giảm căng cứng',
  },
  'Thiên Đồng': {
    hanh: 'Thủy',
    type: 'chinh',
    polarity: 'cat',
    brightness: ['V', 'H', 'Đ', 'M', 'B', 'M', 'H', 'H', 'V', 'B', 'B', 'M'],
    short: 'Phúc tinh chủ hiền hòa, lạc quan, nghệ thuật và hưởng phúc.',
    trait: 'dễ mến, giàu lòng cảm thông, yêu sự bình yên và có tâm hồn trẻ trung',
    career: 'hợp công việc sáng tạo, dịch vụ, chăm sóc con người, văn hóa hoặc giáo dục',
    wealth: 'thu nhập ổn định hơn khi biết kết hợp sự linh hoạt với kế hoạch kỷ luật',
    love: 'ấm áp, lãng mạn, coi trọng cảm giác an toàn và niềm vui đời thường',
    health: 'nên giữ thói quen vận động đều đặn, cân bằng dinh dưỡng và hệ tiêu hóa',
  },
  'Liêm Trinh': {
    hanh: 'Hỏa',
    type: 'chinh',
    polarity: 'trung',
    brightness: ['B', 'Đ', 'M', 'B', 'V', 'H', 'B', 'Đ', 'M', 'B', 'V', 'H'],
    short: 'Thứ đào hoa chủ cá tính, nguyên tắc, sáng tạo và bản lĩnh.',
    trait: 'sắc sảo, giàu cảm xúc, có gu thẩm mỹ rõ ràng và tinh thần tự trọng cao',
    career: 'hợp lĩnh vực luật pháp, quản trị rủi ro, nghệ thuật ứng dụng, kinh doanh sáng tạo',
    wealth: 'cần cân bằng giữa sự táo bạo và kiểm soát chi tiết để tích lũy bền vững',
    love: 'sâu sắc và mãnh liệt, cần đối thoại minh bạch để tránh hiểu lầm vì tự ái',
    health: 'chú ý huyết áp, nóng trong người và điều tiết cảm xúc khi chịu áp lực',
  },
  'Thiên Phủ': {
    hanh: 'Thổ',
    type: 'chinh',
    polarity: 'cat',
    brightness: ['M', 'M', 'M', 'B', 'V', 'Đ', 'V', 'M', 'Đ', 'B', 'M', 'Đ'],
    short: 'Lệnh tinh chủ kho tàng, khoan hòa, chu toàn và bảo tồn.',
    trait: 'chín chắn, điềm tĩnh, chu đáo và có khả năng giữ gìn thành quả tốt',
    career: 'hợp quản trị nguồn lực, tài chính, bất động sản, hành chính hoặc lãnh đạo hậu phương',
    wealth: 'thiên về tích sản thận trọng, quản lý dòng tiền chặt chẽ và chuộng sự chắc chắn',
    love: 'chu đáo, coi trọng nền nếp gia đình và sự ổn định lâu dài',
    health: 'nên duy trì chế độ ăn uống thanh đạm, chú ý dạ dày và nhịp sinh học',
  },
  'Thái Âm': {
    hanh: 'Thủy',
    type: 'chinh',
    polarity: 'cat',
    brightness: ['M', 'M', 'H', 'H', 'H', 'H', 'H', 'B', 'Đ', 'V', 'M', 'M'],
    short: 'Phú tinh chủ dịu dàng, tinh tế, điền sản và chiều sâu nội tâm.',
    trait: 'ôn hòa, giàu trực giác, yêu cái đẹp và khéo chăm lo cho người thân',
    career: 'hợp tài chính, nghệ thuật, thiết kế, nhân sự, bất động sản hoặc chăm sóc sức khỏe',
    wealth: 'có duyên tích lũy chậm mà chắc, chú trọng tài sản bền vững hơn rủi ro ngắn hạn',
    love: 'nhẹ nhàng, lãng mạn và sâu nặng, cần sự thấu hiểu tinh tế từ người đồng hành',
    health: 'nên giữ giấc ngủ sâu, chăm sóc thị lực, nội tiết và giữ tâm trạng thư thái',
  },
  'Tham Lang': {
    hanh: 'Thủy',
    type: 'chinh',
    polarity: 'trung',
    brightness: ['V', 'M', 'B', 'Đ', 'M', 'H', 'V', 'M', 'B', 'Đ', 'M', 'H'],
    short: 'Đào hoa tinh chủ đa tài, giao tiếp, khát vọng và biến hóa.',
    trait: 'năng động, giàu sức hút, ham học hỏi nhiều lĩnh vực và thích trải nghiệm mới',
    career: 'mạnh về kinh doanh, đối ngoại, giải trí, sáng tạo, marketing hoặc kết nối cộng đồng',
    wealth: 'nhạy bén cơ hội đa nguồn, càng tập trung vào mục tiêu lõi càng dễ tích lũy tốt',
    love: 'phong phú cảm xúc và duyên dáng, hạnh phúc bền khi biết chọn lọc và giữ cam kết',
    health: 'nên điều độ sinh hoạt, tránh thức khuya và cân bằng thận khí, tiêu hóa',
  },
  'Cự Môn': {
    hanh: 'Thủy',
    type: 'chinh',
    polarity: 'trung',
    brightness: ['V', 'H', 'M', 'M', 'H', 'H', 'V', 'H', 'Đ', 'Đ', 'H', 'V'],
    short: 'Ám tinh chủ ngôn từ, phân tích, phản biện và chiều sâu học thuật.',
    trait: 'sắc bén trong lập luận, tỉ mỉ, có tinh thần tìm đến gốc rễ vấn đề',
    career: 'rất hợp giảng dạy, luật, báo chí, nghiên cứu, tư vấn chuyên môn hoặc đàm phán',
    wealth: 'kiếm tiền bằng uy tín lời nói, tri thức chuyên sâu và phân tích chuẩn xác',
    love: 'cần đặt sự tin tưởng lên trước nghi ngại, giao tiếp nhẹ nhàng giúp tăng gắn kết',
    health: 'chú ý cổ họng, tiêu hóa và tránh giữ căng thẳng âm ỉ trong lòng',
  },
  'Thiên Tướng': {
    hanh: 'Thủy',
    type: 'chinh',
    polarity: 'cat',
    brightness: ['M', 'M', 'M', 'H', 'Đ', 'Đ', 'V', 'Đ', 'M', 'H', 'Đ', 'Đ'],
    short: 'Ấn tinh chủ công minh, trung hậu, trọng nghĩa và trợ lực.',
    trait: 'lịch thiệp, ngay thẳng, có tinh thần trách nhiệm và hay giúp đỡ mọi người',
    career: 'phù hợp quản lý cấp trung/cao, cố vấn, nhân sự, dịch vụ chuyên nghiệp hoặc đối ngoại',
    wealth: 'ổn định nhờ chữ tín và sự hợp tác minh bạch với đối tác tin cậy',
    love: 'trọng tình nghĩa, chu toàn và thích cùng nhau xây dựng tổ ấm êm đẹp',
    health: 'chú ý da liễu, hệ bài tiết và duy trì thói quen uống đủ nước, tập luyện nhẹ',
  },
  'Thiên Lương': {
    hanh: 'Mộc',
    type: 'chinh',
    polarity: 'cat',
    brightness: ['V', 'V', 'M', 'M', 'V', 'H', 'M', 'V', 'Đ', 'H', 'Đ', 'H'],
    short: 'Ấm tinh chủ che chở, đạo đức, giải ách và học thức.',
    trait: 'điềm đạm, giàu lòng trắc ẩn, sống có nguyên tắc và thích hướng dẫn người khác',
    career: 'hợp giáo dục, y dược, cố vấn, giám sát chất lượng, công tác xã hội hoặc nghiên cứu',
    wealth: 'chuộng đồng tiền minh bạch, chú trọng giá trị lâu dài và sự an tâm',
    love: 'ân cần, có thiên hướng chăm sóc và bảo bọc người thương',
    health: 'có sức đề kháng tinh thần tốt, nên tránh lo nghĩ thay cho quá nhiều người',
  },
  'Thất Sát': {
    hanh: 'Kim',
    type: 'chinh',
    polarity: 'trung',
    brightness: ['V', 'M', 'M', 'H', 'Đ', 'B', 'V', 'M', 'M', 'H', 'Đ', 'B'],
    short: 'Tướng tinh chủ độc lập, dũng mãnh, tiên phong và đột phá.',
    trait: 'mạnh mẽ, dám nghĩ dám làm, giàu nghị lực và không ngại thử thách khó',
    career: 'tỏa sáng ở vai trò tiên phong, khởi nghiệp, kỹ thuật, điều hành biến chuyển nhanh',
    wealth: 'thường tạo bước ngoặt nhờ quyết tâm cao, nên có quỹ dự phòng cho giai đoạn biến động',
    love: 'thẳng thắn và sâu sắc, hài hòa nhất khi đôi bên tôn trọng không gian độc lập của nhau',
    health: 'chú ý hô hấp, va chạm khi vận động mạnh và tập thả lỏng sau giai đoạn áp lực',
  },
  'Phá Quân': {
    hanh: 'Thủy',
    type: 'chinh',
    polarity: 'trung',
    brightness: ['M', 'V', 'H', 'H', 'Đ', 'H', 'M', 'V', 'H', 'H', 'Đ', 'H'],
    short: 'Hao tinh chủ khai phá, đổi mới, sáng tạo lại từ đầu.',
    trait: 'cá tính mạnh, không ngại thay đổi lối mòn, giàu năng lượng tiên phong',
    career: 'hợp cải tổ, sáng tạo sản phẩm mới, xây dựng, kỹ thuật hoặc kinh doanh năng động',
    wealth: 'dòng tiền hay gắn với đầu tư đổi mới, nên quản trị kỷ luật để giữ thành quả',
    love: 'chân thành và giàu năng lượng, bền vững hơn khi cả hai cùng lớn lên qua đổi thay',
    health: 'nên cân bằng nhịp sống, tránh kiệt sức vì lao vào quá nhiều dự án cùng lúc',
  },
};

// All 95 Phụ Tinh metadata (making 14 + 95 = 109 total stars)
const PHU_TINH_META = {
  // Vòng Thái Tuế (12)
  'Thái Tuế': { group: 'Thái Tuế', hanh: 'Hỏa', polarity: 'trung', short: 'Chủ chính trực, nguyên tắc, ngôn luận và dấu mốc quan trọng.' },
  'Thiếu Dương': { group: 'Thái Tuế', hanh: 'Hỏa', polarity: 'cat', short: 'Thông minh, sáng sủa, dễ gặp cơ hội mở mang.' },
  'Tang Môn': { group: 'Thái Tuế', hanh: 'Mộc', polarity: 'hung', short: 'Hay lo nghĩ sâu, dễ nhạy cảm với biến động tình cảm.' },
  'Thiếu Âm': { group: 'Thái Tuế', hanh: 'Thủy', polarity: 'cat', short: 'Nhân hậu, ôn hòa, hay được quý nhân âm thầm hỗ trợ.' },
  'Quan Phù': { group: 'Thái Tuế', hanh: 'Hỏa', polarity: 'hung', short: 'Cần cẩn trọng giấy tờ, quy định và tránh tranh luận không cần thiết.' },
  'Tử Phù': { group: 'Thái Tuế', hanh: 'Hỏa', polarity: 'hung', short: 'Dễ phát sinh trở ngại nhỏ, nhắc nhở sự điềm tĩnh xử lý.' },
  'Tuế Phá': { group: 'Thái Tuế', hanh: 'Hỏa', polarity: 'hung', short: 'Chủ phản biện, không thích khuôn sáo, dễ đổi ý giữa chừng.' },
  'Long Đức': { group: 'Thái Tuế', hanh: 'Thủy', polarity: 'cat', short: 'Cát tinh hóa giải, chủ hiền lành, thiện tâm và thuận hòa.' },
  'Bạch Hổ': { group: 'Thái Tuế', hanh: 'Kim', polarity: 'hung', short: 'Chủ nghị lực mạnh mẽ nhưng cũng nhắc giữ gìn sức khỏe, tránh nóng nảy.' },
  'Phúc Đức': { group: 'Thái Tuế', hanh: 'Thổ', polarity: 'cat', short: 'Chủ phúc hậu, hướng thiện, đem lại sự bình an trong gia đạo.' },
  'Điếu Khách': { group: 'Thái Tuế', hanh: 'Hỏa', polarity: 'hung', short: 'Thích giao du, phóng khoáng, cần kiểm soát chi tiêu và lời hứa.' },
  'Trực Phù': { group: 'Thái Tuế', hanh: 'Hỏa', polarity: 'trung', short: 'Thẳng thắn, dễ gặp việc ngoài dự kiến, nên chuẩn bị kế hoạch dự phòng.' },

  // Vòng Lộc Tồn & Bác Sĩ (13)
  'Lộc Tồn': { group: 'Lộc Tồn', hanh: 'Thổ', polarity: 'cat', short: 'Đại cát tinh chủ tài lộc tích lũy, cẩn trọng và nguồn lực vững.' },
  'Bác Sĩ': { group: 'Bác Sĩ', hanh: 'Thủy', polarity: 'cat', short: 'Thông tuệ, ham học hỏi, giải trừ nhiều rắc rối nhờ tri thức.' },
  'Lực Sĩ': { group: 'Bác Sĩ', hanh: 'Hỏa', polarity: 'cat', short: 'Giàu sức bền, quyết tâm và hỗ trợ thực thi mục tiêu.' },
  'Thanh Long': { group: 'Bác Sĩ', hanh: 'Thủy', polarity: 'cat', short: 'Cát tinh chủ tin vui, văn nhã, hanh thông trong giao tiếp.' },
  'Tiểu Hao': { group: 'Bác Sĩ', hanh: 'Hỏa', polarity: 'hung', short: 'Dễ chi tiêu lặt vặt hoặc thay đổi sở thích, cần lập ngân sách.' },
  'Tướng Quân': { group: 'Bác Sĩ', hanh: 'Mộc', polarity: 'cat', short: 'Bản lĩnh, uy tín, có tinh thần xông xáo và bảo vệ tập thể.' },
  'Tấu Thư': { group: 'Bác Sĩ', hanh: 'Kim', polarity: 'cat', short: 'Khéo ăn nói, tinh tế về văn chương, hồ sơ và cảm thụ nghệ thuật.' },
  'Phi Liêm': { group: 'Bác Sĩ', hanh: 'Hỏa', polarity: 'trung', short: 'Nhanh nhẹn, hành động gọn, cần tránh vội vàng nghe tin đồn.' },
  'Hỷ Thần': { group: 'Bác Sĩ', hanh: 'Hỏa', polarity: 'cat', short: 'Chủ niềm vui, tin mừng, tăng nét duyên và không khí ấm áp.' },
  'Bệnh Phù': { group: 'Bác Sĩ', hanh: 'Thổ', polarity: 'hung', short: 'Nhắc nhở chăm sóc thể lực, ngủ đủ giấc và tránh làm việc quá sức.' },
  'Đại Hao': { group: 'Bác Sĩ', hanh: 'Hỏa', polarity: 'hung', short: 'Chủ chi tiêu lớn hoặc luân chuyển mạnh, hợp đầu tư có kế hoạch rõ.' },
  'Phục Binh': { group: 'Bác Sĩ', hanh: 'Hỏa', polarity: 'hung', short: 'Nhắc nhở thận trọng trước chi tiết ẩn khuất trong giao kèo.' },
  'Quan Phủ': { group: 'Bác Sĩ', hanh: 'Hỏa', polarity: 'hung', short: 'Cần minh bạch hồ sơ, sổ sách và giữ thái độ hòa nhã.' },

  // Vòng Tràng Sinh (12)
  'Tràng Sinh': { group: 'Tràng Sinh', hanh: 'Thủy', polarity: 'cat', short: 'Khởi đầu sinh sôi, giàu sức sống, bền bỉ và nhân ái.' },
  'Mộc Dục': { group: 'Tràng Sinh', hanh: 'Thủy', polarity: 'trung', short: 'Ưa cái đẹp, dễ rung động, thích làm mới bản thân.' },
  'Quan Đới': { group: 'Tràng Sinh', hanh: 'Kim', polarity: 'cat', short: 'Trưởng thành, trọng danh dự và có chí tiến thân.' },
  'Lâm Quan': { group: 'Tràng Sinh', hanh: 'Kim', polarity: 'cat', short: 'Chín muồi năng lực, tự tin và dễ đảm nhận trọng trách.' },
  'Đế Vượng': { group: 'Tràng Sinh', hanh: 'Kim', polarity: 'cat', short: 'Khí vượng mạnh mẽ, hào sảng, năng lượng dồi dào.' },
  'Suy': { group: 'Tràng Sinh', hanh: 'Thủy', polarity: 'trung', short: 'Chậm rãi, thận trọng, hợp giữ gìn hơn là mở rộng quá nhanh.' },
  'Bệnh': { group: 'Tràng Sinh', hanh: 'Hỏa', polarity: 'hung', short: 'Cần lắng nghe cơ thể và giữ nhịp sinh hoạt điều độ.' },
  'Tử': { group: 'Tràng Sinh', hanh: 'Hỏa', polarity: 'trung', short: 'Trầm tĩnh, sâu sắc, hợp chiêm nghiệm và gạn lọc điều cốt lõi.' },
  'Mộ': { group: 'Tràng Sinh', hanh: 'Thổ', polarity: 'cat', short: 'Kho tích trữ, kín đáo, biết giữ gìn tài sản và kinh nghiệm.' },
  'Tuyệt': { group: 'Tràng Sinh', hanh: 'Thổ', polarity: 'trung', short: 'Khép lại chu kỳ cũ để chuyển sang hướng mới tinh gọn hơn.' },
  'Thai': { group: 'Tràng Sinh', hanh: 'Thổ', polarity: 'trung', short: 'Ươm mầm ý tưởng mới, giàu trí tưởng tượng và hy vọng.' },
  'Dưỡng': { group: 'Tràng Sinh', hanh: 'Mộc', polarity: 'cat', short: 'Nuôi dưỡng, chăm chút, bền tâm tích lũy từng bước.' },

  // Lục Cát (6)
  'Tả Phù': { group: 'Lục Cát', hanh: 'Thổ', polarity: 'cat', short: 'Quý nhân trợ lực trực tiếp, tăng sự đồng hành và nâng đỡ.' },
  'Hữu Bật': { group: 'Lục Cát', hanh: 'Thủy', polarity: 'cat', short: 'Trợ tinh khéo léo, đa tài, hỗ trợ tinh tế trong công việc.' },
  'Văn Xương': { group: 'Lục Cát', hanh: 'Kim', polarity: 'cat', short: 'Văn tinh chủ học vấn chính quy, tư duy mạch lạc và thi cử.' },
  'Văn Khúc': { group: 'Lục Cát', hanh: 'Thủy', polarity: 'cat', short: 'Tài hoa nghệ thuật, hùng biện, tinh tế trong giao tiếp.' },
  'Thiên Khôi': { group: 'Lục Cát', hanh: 'Hỏa', polarity: 'cat', short: 'Dương quý nhân — hay gặp cơ hội nổi bật và người nâng đỡ rõ rệt.' },
  'Thiên Việt': { group: 'Lục Cát', hanh: 'Hỏa', polarity: 'cat', short: 'Âm quý nhân — dễ gặp duyên lành và hỗ trợ đúng lúc cần.' },

  // Lục Sát (6)
  'Kình Dương': { group: 'Lục Sát', hanh: 'Kim', polarity: 'hung', short: 'Quyết liệt, nhanh nhạy nhưng cần tiết chế nóng nảy và va chạm.' },
  'Đà La': { group: 'Lục Sát', hanh: 'Kim', polarity: 'hung', short: 'Bền bỉ nghiên cứu sâu nhưng dễ chậm trễ nếu do dự quá lâu.' },
  'Địa Không': { group: 'Lục Sát', hanh: 'Hỏa', polarity: 'hung', short: 'Tư duy khác biệt, sáng tạo táo bạo nhưng dễ gặp biến động bất ngờ.' },
  'Địa Kiếp': { group: 'Lục Sát', hanh: 'Hỏa', polarity: 'hung', short: 'Dám thử thách giới hạn, nhắc nhở quản trị rủi ro thật chặt.' },
  'Hỏa Tinh': { group: 'Lục Sát', hanh: 'Hỏa', polarity: 'hung', short: 'Bùng nổ nhanh, nhiệt huyết cao, cần giữ bình tĩnh khi áp lực.' },
  'Linh Tinh': { group: 'Lục Sát', hanh: 'Hỏa', polarity: 'hung', short: 'Sâu sắc, bền bỉ ngầm, tránh dồn nén cảm xúc quá lâu.' },

  // Tứ Hóa (4)
  'Hóa Lộc': { group: 'Tứ Hóa', hanh: 'Mộc', polarity: 'cat', short: 'Tứ Hóa chủ duyên tài lộc, sự hanh thông và cảm giác trọn vẹn.' },
  'Hóa Quyền': { group: 'Tứ Hóa', hanh: 'Mộc', polarity: 'cat', short: 'Tứ Hóa chủ chủ động, năng lực điều hành và vị thế vững vàng.' },
  'Hóa Khoa': { group: 'Tứ Hóa', hanh: 'Mộc', polarity: 'cat', short: 'Tứ Hóa chủ học thức, uy tín, thanh danh và khả năng hóa giải.' },
  'Hóa Kỵ': { group: 'Tứ Hóa', hanh: 'Thủy', polarity: 'hung', short: 'Tứ Hóa chủ sự lưu tâm sâu, thử thách cần tháo gỡ bằng tỉnh táo.' },

  // Sao theo Địa Chi năm sinh & Cố định (18)
  'Thiên Mã': { group: 'Chi Năm', hanh: 'Hỏa', polarity: 'cat', short: 'Năng động, xê dịch, mở rộng cơ hội qua hành động và đi xa.' },
  'Đào Hoa': { group: 'Chi Năm', hanh: 'Mộc', polarity: 'cat', short: 'Duyên dáng, giàu thẩm mỹ, dễ tạo thiện cảm trong giao tiếp.' },
  'Hồng Loan': { group: 'Chi Năm', hanh: 'Thủy', polarity: 'cat', short: 'Chủ nhân duyên đẹp, tin hỷ, khéo léo và có gu nghệ thuật.' },
  'Thiên Hỷ': { group: 'Chi Năm', hanh: 'Thủy', polarity: 'cat', short: 'Lạc quan, vui vẻ, hay mang lại không khí hòa thuận cho gia đình.' },
  'Hoa Cái': { group: 'Chi Năm', hanh: 'Kim', polarity: 'cat', short: 'Thanh tao, yêu văn hóa nghệ thuật, có phong thái riêng biệt.' },
  'Kiếp Sát': { group: 'Chi Năm', hanh: 'Hỏa', polarity: 'hung', short: 'Nhắc nhở cẩn trọng trong di chuyển và quyết định vội vàng.' },
  'Long Trì': { group: 'Chi Năm', hanh: 'Thủy', polarity: 'cat', short: 'Thanh lịch, có duyên với nhà cửa đẹp và đời sống tinh tế.' },
  'Phượng Các': { group: 'Chi Năm', hanh: 'Thổ', polarity: 'cat', short: 'Sang nhã, am hiểu nghệ thuật, tăng cát khí cho công danh.' },
  'Giải Thần': { group: 'Chi Năm', hanh: 'Mộc', polarity: 'cat', short: 'Cát tinh hóa giải hiểu lầm, giảm nhẹ trắc trở trong cung vị.' },
  'Thiên Khốc': { group: 'Chi Năm', hanh: 'Kim', polarity: 'hung', short: 'Giàu cảm xúc, dễ xúc động, khi đắc cách lại có giọng nói truyền cảm.' },
  'Thiên Hư': { group: 'Chi Năm', hanh: 'Thủy', polarity: 'hung', short: 'Dễ lo âu vô cớ, cần giữ nền tảng thực tế để tăng sự vững tâm.' },
  'Thiên Đức': { group: 'Chi Năm', hanh: 'Hỏa', polarity: 'cat', short: 'Phúc tinh chủ nhân hậu, hóa giải điều bất lợi nhờ đức độ.' },
  'Nguyệt Đức': { group: 'Chi Năm', hanh: 'Hỏa', polarity: 'cat', short: 'Hiền hòa, từ ái, đem lại sự thuận lợi mềm mại trong ứng xử.' },
  'Cô Thần': { group: 'Chi Năm', hanh: 'Thổ', polarity: 'trung', short: 'Ưa độc lập, sâu sắc, đôi khi thích không gian riêng để suy ngẫm.' },
  'Quả Tú': { group: 'Chi Năm', hanh: 'Thổ', polarity: 'trung', short: 'Kín đáo, tiết kiệm, nên chủ động mở lòng chia sẻ với người thân.' },
  'Phá Toái': { group: 'Chi Năm', hanh: 'Hỏa', polarity: 'hung', short: 'Dễ gặp lặt vặt làm gián đoạn, cần kiên nhẫn hoàn tất việc nhỏ.' },
  'Thiên Không': { group: 'Chi Năm', hanh: 'Hỏa', polarity: 'trung', short: 'Thông minh sắc sảo, hướng tới tư duy triết lý và buông bỏ chấp niệm.' },
  'Lưu Hà': { group: 'Can Năm', hanh: 'Thủy', polarity: 'trung', short: 'Hoạt ngôn, lưu loát, nhắc nhở cẩn trọng khi di chuyển vùng sông nước.' },

  // Sao theo Thiên Can năm sinh (6)
  'Thiên Quan': { group: 'Can Năm', hanh: 'Hỏa', polarity: 'cat', short: 'Quý nhân trợ giúp trong công việc, đề cao đức hạnh và công tâm.' },
  'Thiên Phúc': { group: 'Can Năm', hanh: 'Thổ', polarity: 'cat', short: 'Phúc tinh chủ thiện lương, hay gặp may mắn bất ngờ khi sống chân thành.' },
  'Văn Tinh': { group: 'Can Năm', hanh: 'Hỏa', polarity: 'cat', short: 'Lưu Niên Văn Tinh — tăng duyên học hành, sáng tạo và thi cử.' },
  'Quốc Ấn': { group: 'Can Năm', hanh: 'Thổ', polarity: 'cat', short: 'Chủ ấn tín, uy tín nghề nghiệp, thuận lợi trong tổ chức và giấy tờ.' },
  'Đường Phù': { group: 'Can Năm', hanh: 'Mộc', polarity: 'cat', short: 'Chủ nơi ở khang trang, công đường chỉnh tề và phong thái đĩnh đạc.' },
  'Thiên Trù': { group: 'Can Năm', hanh: 'Thổ', polarity: 'cat', short: 'Lộc ẩm thực, hiếu khách, khéo chăm lo đời sống vật chất ấm cúng.' },

  // Sao theo Tháng sinh (8)
  'Thiên Hình': { group: 'Tháng Sinh', hanh: 'Hỏa', polarity: 'trung', short: 'Nghiêm minh, kỷ luật cao, hợp luật pháp, y kỹ thuật; tránh quá khắt khe.' },
  'Thiên Riêu': { group: 'Tháng Sinh', hanh: 'Thủy', polarity: 'trung', short: 'Đa cảm, có khiếu nghệ thuật và trực giác mạnh, cần giữ lý trí tỉnh táo.' },
  'Thiên Y': { group: 'Tháng Sinh', hanh: 'Thủy', polarity: 'cat', short: 'Có duyên chăm sóc sức khỏe, y dược và hồi phục thể chất tốt.' },
  'Thiên Giải': { group: 'Tháng Sinh', hanh: 'Hỏa', polarity: 'cat', short: 'Cát tinh giải hạn, giúp tìm ra lối thoát sáng suốt khi gặp khó.' },
  'Địa Giải': { group: 'Tháng Sinh', hanh: 'Thổ', polarity: 'cat', short: 'Hóa giải trở ngại thực tế, nâng đỡ bình an trong đời sống.' },
  'Âm Sát': { group: 'Tháng Sinh', hanh: 'Thủy', polarity: 'hung', short: 'Nhắc nhở sống ngay thẳng, tránh nghi kỵ hoặc suy diễn quá đà.' },
  'Thiên Nguyệt': { group: 'Tháng Sinh', hanh: 'Thổ', polarity: 'hung', short: 'Nhắc giữ ấm cơ thể, điều độ sinh hoạt khi thời tiết thay đổi.' },
  'Thiên Vu': { group: 'Tháng Sinh', hanh: 'Thổ', polarity: 'cat', short: 'Chủ sự kế thừa, thăng tiến hoặc tiếp nhận trách nhiệm đáng quý.' },

  // Sao theo Giờ sinh & Ngày sinh (6)
  'Thai Phụ': { group: 'Giờ & Ngày', hanh: 'Kim', polarity: 'cat', short: 'Hỗ trợ học vị, bằng cấp và sự công nhận chuyên môn.' },
  'Phong Cáo': { group: 'Giờ & Ngày', hanh: 'Thổ', polarity: 'cat', short: 'Chủ khen thưởng, uy tín và ghi nhận đóng góp.' },
  'Tam Thai': { group: 'Giờ & Ngày', hanh: 'Thủy', polarity: 'cat', short: 'Quang minh, thanh nhã, tăng sự thuận lợi trong giao tế.' },
  'Bát Tọa': { group: 'Giờ & Ngày', hanh: 'Mộc', polarity: 'cat', short: 'Ổn định, điềm tĩnh, tạo phong thái đáng tin cậy.' },
  'Ân Quang': { group: 'Giờ & Ngày', hanh: 'Mộc', polarity: 'cat', short: 'Ân đức, quý nhân che chở, hay nhận được sự tử tế từ đời.' },
  'Thiên Quý': { group: 'Giờ & Ngày', hanh: 'Thổ', polarity: 'cat', short: 'Trọng nghĩa, gặp dịp thuận lợi nhờ uy tín và lòng chân thành.' },

  // Sao theo Mệnh/Thân/Cung cố định (4)
  'Thiên Tài': { group: 'Mệnh Thân', hanh: 'Thổ', polarity: 'cat', short: 'Chủ tài năng tự nhiên, khéo ứng biến và ham học hỏi.' },
  'Thiên Thọ': { group: 'Mệnh Thân', hanh: 'Thổ', polarity: 'cat', short: 'Chủ điềm đạm, bền bỉ, sống chừng mực và trường thọ.' },
  'Thiên Thương': { group: 'Mệnh Thân', hanh: 'Thổ', polarity: 'hung', short: 'An tại Nô Bộc — nhắc nhở chọn bạn kỹ và rạch ròi trong hợp tác.' },
  'Thiên Sứ': { group: 'Mệnh Thân', hanh: 'Thủy', polarity: 'hung', short: 'An tại Tật Ách — nhắc nhở lắng nghe tín hiệu sức khỏe sớm.' },
};

// Tứ Hóa lookup by birth year Can index (0=Giáp .. 9=Quý)
const TU_HOA_BY_CAN = [
  { loc: 'Liêm Trinh', quyen: 'Phá Quân', khoa: 'Vũ Khúc', ky: 'Thái Dương' }, // Giáp
  { loc: 'Thiên Cơ', quyen: 'Thiên Lương', khoa: 'Tử Vi', ky: 'Thái Âm' }, // Ất
  { loc: 'Thiên Đồng', quyen: 'Thiên Cơ', khoa: 'Văn Xương', ky: 'Liêm Trinh' }, // Bính
  { loc: 'Thái Âm', quyen: 'Thiên Đồng', khoa: 'Thiên Cơ', ky: 'Cự Môn' }, // Đinh
  { loc: 'Tham Lang', quyen: 'Thái Âm', khoa: 'Hữu Bật', ky: 'Thiên Cơ' }, // Mậu
  { loc: 'Vũ Khúc', quyen: 'Tham Lang', khoa: 'Thiên Lương', ky: 'Văn Khúc' }, // Kỷ
  { loc: 'Thái Dương', quyen: 'Vũ Khúc', khoa: 'Thái Âm', ky: 'Thiên Đồng' }, // Canh
  { loc: 'Cự Môn', quyen: 'Thái Dương', khoa: 'Văn Khúc', ky: 'Văn Xương' }, // Tân
  { loc: 'Thiên Lương', quyen: 'Tử Vi', khoa: 'Tả Phù', ky: 'Vũ Khúc' }, // Nhâm
  { loc: 'Phá Quân', quyen: 'Cự Môn', khoa: 'Thái Âm', ky: 'Tham Lang' }, // Quý
];

const BRIGHTNESS_LABEL = {
  M: 'Miếu địa',
  V: 'Vượng địa',
  Đ: 'Đắc địa',
  B: 'Bình hòa',
  H: 'Hãm địa',
};

const CUC_META = {
  2: { name: 'Thủy Nhị Cục', hanh: 'Thủy' },
  3: { name: 'Mộc Tam Cục', hanh: 'Mộc' },
  4: { name: 'Kim Tứ Cục', hanh: 'Kim' },
  5: { name: 'Thổ Ngũ Cục', hanh: 'Thổ' },
  6: { name: 'Hỏa Lục Cục', hanh: 'Hỏa' },
};

// ===== tuvi-engine.js =====
// Thiên Thư v3.0 — Full 109-Star Tử Vi Đẩu Số Calculation Engine
// Includes 14 Chính Tinh + 95 Phụ Tinh (109 stars total), Tứ Hóa, Tuần/Triệt,
// Đại Vận (10-year), Tiểu Vận (yearly), Lưu Niên & Lưu Nguyệt + Transiting Lưu Tinh.


function getTamHopGroup(chiIdx) {
  // 0: Dan-Ngo-Tuat (2,6,10), 1: Than-Ty-Thin (8,0,4), 2: Ty-Dau-Suu (5,9,1), 3: Hoi-Mao-Mui (11,3,7)
  if ([2, 6, 10].includes(chiIdx)) return 0;
  if ([8, 0, 4].includes(chiIdx)) return 1;
  if ([5, 9, 1].includes(chiIdx)) return 2;
  return 3;
}

function computeTuViIndex(lunarDay, cucNum) {
  let x = 0;
  while ((lunarDay + x) % cucNum !== 0) x++;
  const q = (lunarDay + x) / cucNum;
  if (x === 0) return mod12(2 + q - 1);
  if (x % 2 === 1) return mod12(2 + q - 1 - x);
  return mod12(2 + q - 1 + x);
}

// Compute Tuần Không (2 adjacent branches) from birth year Can & Chi
function computeTuanKhong(yearCan, yearChi) {
  const start = mod12(yearChi - yearCan - 2);
  return [start, mod12(start + 1)];
}

// Compute Triệt Lộ (2 adjacent branches) from birth year Can
function computeTrietLo(yearCan) {
  // Giap/Ky: Than-Dau (8,9); At/Canh: Ngo-Mui (6,7); Binh/Tan: Thin-Ty (4,5); Dinh/Nham: Dan-Mao (2,3); Mau/Quy: Ty-Suu (0,1)
  const map = [
    [8, 9],
    [6, 7],
    [4, 5],
    [2, 3],
    [0, 1],
  ];
  return map[yearCan % 5];
}

// Compute transiting stars (Lưu Niên) for a viewing year
function computeLuuNien(chart, viewYear, viewMonth = 1) {
  const targetCC = getCanChiYear(viewYear);
  const tCan = targetCC.canIdx;
  const tChi = targetCC.chiIdx;
  const lunarAge = viewYear - chart.lunar.year + 1;

  // 1. Active Đại Vận
  let activeDaiVan = chart.daiVanList.find(
    (dv) => lunarAge >= dv.startAge && lunarAge <= dv.endAge
  );
  if (!activeDaiVan) {
    activeDaiVan = lunarAge < chart.cuc.number ? chart.daiVanList[0] : chart.daiVanList[chart.daiVanList.length - 1];
  }

  // 2. Tiểu Vận (Yearly cycle by birth year Tam Hợp & gender)
  // Dan-Ngo-Tuat -> Thin(4); Than-Ty-Thin -> Tuat(10); Ty-Dau-Suu -> Mui(7); Hoi-Mao-Mui -> Suu(1)
  const tvStartMap = [4, 10, 7, 1];
  const birthGroup = getTamHopGroup(chart.pillars.year.chiIdx);
  const tvStart = tvStartMap[birthGroup];
  const tvDir = chart.gender === 'nam' ? 1 : -1;
  const ageStep = Math.max(0, lunarAge - 1);
  const tieuVanChi = mod12(tvStart + tvDir * ageStep);

  // 3. Lưu Thái Tuế at viewing year's Chi
  const luuThaiTueChi = tChi;

  // 4. Lưu Nguyệt (Monthly palace 1..12 via Đẩu Quân rule)
  // From Lưu Thái Tuế, count back to birth lunar month, forward to birth hour -> Month 1, then clockwise
  const thang1Chi = mod12(luuThaiTueChi - (chart.lunar.month - 1) + chart.hourIdx);
  const luuNguyetChi = mod12(thang1Chi + (viewMonth - 1));

  // 5. Transiting Lưu Tinh (13 key transiting stars including Lưu Tứ Hóa)
  const locTonMap = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0];
  const luuLocTon = locTonMap[tCan];
  const luuKinh = mod12(luuLocTon + 1);
  const luuDa = mod12(luuLocTon - 1);
  const maMap = [8, 2, 11, 5]; // Dan-Ngo-Tuat->Than(8), Than-Ty-Thin->Dan(2), Ty-Dau-Suu->Hoi(11), Hoi-Mao-Mui->Ty(5)
  const luuMa = maMap[getTamHopGroup(tChi)];
  const luuTangMon = mod12(tChi + 2);
  const luuBachHo = mod12(tChi + 8);
  const luuThienKhoc = mod12(6 - tChi);
  const luuThienHu = mod12(6 + tChi);

  const byChi = Array.from({ length: 12 }, () => []);
  const addLuu = (chi, name, polarity = 'trung') => {
    byChi[mod12(chi)].push({ name, polarity, isLuu: true });
  };

  addLuu(luuThaiTueChi, 'L.Thái Tuế', 'trung');
  addLuu(luuLocTon, 'L.Lộc Tồn', 'cat');
  addLuu(luuMa, 'L.Thiên Mã', 'cat');
  addLuu(luuKinh, 'L.Kình Dương', 'hung');
  addLuu(luuDa, 'L.Đà La', 'hung');
  addLuu(luuTangMon, 'L.Tang Môn', 'hung');
  addLuu(luuBachHo, 'L.Bạch Hổ', 'hung');
  addLuu(luuThienKhoc, 'L.Thiên Khốc', 'hung');
  addLuu(luuThienHu, 'L.Thiên Hư', 'hung');

  // Lưu Tứ Hóa by viewing year's Thiên Can
  const luuTuHoaDef = TU_HOA_BY_CAN[tCan];
  const findStarChi = (starName) => chart.starPositions[starName];
  const lLocChi = findStarChi(luuTuHoaDef.loc);
  const lQuyenChi = findStarChi(luuTuHoaDef.quyen);
  const lKhoaChi = findStarChi(luuTuHoaDef.khoa);
  const lKyChi = findStarChi(luuTuHoaDef.ky);
  if (lLocChi !== undefined) addLuu(lLocChi, 'L.Hóa Lộc', 'cat');
  if (lQuyenChi !== undefined) addLuu(lQuyenChi, 'L.Hóa Quyền', 'cat');
  if (lKhoaChi !== undefined) addLuu(lKhoaChi, 'L.Hóa Khoa', 'cat');
  if (lKyChi !== undefined) addLuu(lKyChi, 'L.Hóa Kỵ', 'hung');

  return {
    viewYear,
    viewMonth,
    yearCC: targetCC,
    lunarAge,
    activeDaiVan,
    tieuVanChi,
    tieuVanPalace: chart.palaces[tieuVanChi].name,
    luuThaiTueChi,
    luuThaiTuePalace: chart.palaces[luuThaiTueChi].name,
    luuNguyetChi,
    luuNguyetPalace: chart.palaces[luuNguyetChi].name,
    thang1Chi,
    luuTuHoa: {
      loc: { target: luuTuHoaDef.loc, chi: lLocChi, palace: chart.palaces[lLocChi]?.name },
      quyen: { target: luuTuHoaDef.quyen, chi: lQuyenChi, palace: chart.palaces[lQuyenChi]?.name },
      khoa: { target: luuTuHoaDef.khoa, chi: lKhoaChi, palace: chart.palaces[lKhoaChi]?.name },
      ky: { target: luuTuHoaDef.ky, chi: lKyChi, palace: chart.palaces[lKyChi]?.name },
    },
    starsByChi: byChi,
  };
}

function generateTuViChart({
  name = 'Đương số',
  day,
  month,
  year,
  calendarType = 'solar',
  lunarLeap = false,
  hourIdx = 0,
  gender = 'nam',
  viewYear = new Date().getFullYear(),
  viewMonth = new Date().getMonth() + 1,
}) {
  let solar, lunar;
  if (calendarType === 'lunar') {
    const s = convertLunar2Solar(day, month, year, lunarLeap, 7) || { day, month, year };
    solar = s;
    lunar = { day, month, year, leap: lunarLeap, jd: jdFromDate(s.day, s.month, s.year) };
  } else {
    solar = { day, month, year };
    lunar = convertSolar2Lunar(day, month, year, 7);
  }

  const yearCC = getCanChiYear(lunar.year);
  const monthCC = getCanChiMonth(lunar.month, lunar.year);
  const dayCC = getCanChiDay(lunar.jd);
  const hourCC = getCanChiHour(hourIdx, dayCC.canIdx);

  const yearCan = yearCC.canIdx;
  const yearChi = yearCC.chiIdx;
  const lMonth = lunar.month;
  const lDay = lunar.day;

  // Âm/Dương Nam/Nữ
  const isYangYear = yearCan % 2 === 0;
  const isMale = gender === 'nam';
  const amDuongLabel = `${isYangYear ? 'Dương' : 'Âm'} ${isMale ? 'Nam' : 'Nữ'}`;
  const isThuan = (isYangYear && isMale) || (!isYangYear && !isMale);
  const dir = isThuan ? 1 : -1;

  // Cung Mệnh & Cung Thân
  const menhIdx = mod12(2 + (lMonth - 1) - hourIdx);
  const thanIdx = mod12(2 + (lMonth - 1) + hourIdx);

  // Ngũ Hành Cục (Ngũ Hổ Độn on Mệnh)
  const danCan = ((yearCan % 5) * 2 + 2) % 10;
  const menhCan = (danCan + mod12(menhIdx - 2)) % 10;
  const menhPillar = getHoaGiap(menhCan, menhIdx);
  const hanhToCuc = { Thủy: 2, Mộc: 3, Kim: 4, Thổ: 5, Hỏa: 6 };
  const cucNum = hanhToCuc[menhPillar.hanh];
  const cuc = { number: cucNum, ...CUC_META[cucNum] };

  // Build 12 palace shells indexed by Chi (0=Tý .. 11=Hợi)
  const palaces = Array.from({ length: 12 }, (_, chiIdx) => {
    const offset = mod12(chiIdx - menhIdx);
    const palaceCan = (danCan + mod12(chiIdx - 2)) % 10;
    return {
      chiIdx,
      chiName: DIA_CHI[chiIdx],
      canName: THIEN_CAN[palaceCan],
      canChi: `${THIEN_CAN[palaceCan]} ${DIA_CHI[chiIdx]}`,
      name: PALACE_NAMES[offset],
      palaceOrder: offset,
      isMenh: chiIdx === menhIdx,
      isThan: chiIdx === thanIdx,
      daiVan: null,
      tuan: false,
      triet: false,
      chinhTinh: [],
      phuTinh: [],
    };
  });

  // Đại Vận (10-year cycles starting from Mệnh)
  const daiVanList = [];
  for (let i = 0; i < 12; i++) {
    const chiIdx = mod12(menhIdx + dir * i);
    const startAge = cucNum + i * 10;
    const endAge = startAge + 9;
    const startYear = lunar.year + startAge - 1;
    const endYear = lunar.year + endAge - 1;
    const dv = {
      index: i,
      chiIdx,
      chiName: DIA_CHI[chiIdx],
      palaceName: palaces[chiIdx].name,
      startAge,
      endAge,
      startYear,
      endYear,
    };
    palaces[chiIdx].daiVan = dv;
    daiVanList.push(dv);
  }

  // Tuần Không & Triệt Lộ
  const tuanPair = computeTuanKhong(yearCan, yearChi);
  const trietPair = computeTrietLo(yearCan);
  tuanPair.forEach((c) => { palaces[c].tuan = true; });
  trietPair.forEach((c) => { palaces[c].triet = true; });

  // Helper to place stars and track positions
  const starPositions = {};
  let totalStarsPlaced = 0;

  function placeChinh(starName, chi) {
    const c = mod12(chi);
    const meta = CHINH_TINH_META[starName];
    const brightness = meta.brightness[c];
    palaces[c].chinhTinh.push({
      name: starName,
      brightness,
      hanh: meta.hanh,
      polarity: meta.polarity,
      short: meta.short,
    });
    starPositions[starName] = c;
    totalStarsPlaced++;
  }

  function placePhu(starName, chi) {
    const c = mod12(chi);
    const meta = PHU_TINH_META[starName];
    if (!meta) throw new Error(`Missing metadata for star: ${starName}`);
    palaces[c].phuTinh.push({
      name: starName,
      group: meta.group,
      hanh: meta.hanh,
      polarity: meta.polarity,
      short: meta.short,
    });
    starPositions[starName] = c;
    totalStarsPlaced++;
  }

  // === 1. 14 CHÍNH TINH ===
  const tuViIdx = computeTuViIndex(lDay, cucNum);
  placeChinh('Tử Vi', tuViIdx);
  placeChinh('Thiên Cơ', tuViIdx - 1);
  placeChinh('Thái Dương', tuViIdx - 3);
  placeChinh('Vũ Khúc', tuViIdx - 4);
  placeChinh('Thiên Đồng', tuViIdx - 5);
  placeChinh('Liêm Trinh', tuViIdx - 8);

  const thienPhuIdx = mod12(4 - tuViIdx);
  placeChinh('Thiên Phủ', thienPhuIdx);
  placeChinh('Thái Âm', thienPhuIdx + 1);
  placeChinh('Tham Lang', thienPhuIdx + 2);
  placeChinh('Cự Môn', thienPhuIdx + 3);
  placeChinh('Thiên Tướng', thienPhuIdx + 4);
  placeChinh('Thiên Lương', thienPhuIdx + 5);
  placeChinh('Thất Sát', thienPhuIdx + 6);
  placeChinh('Phá Quân', thienPhuIdx + 10);

  // === 2. VÒNG THÁI TUẾ (12) ===
  const thaiTueSeq = [
    'Thái Tuế', 'Thiếu Dương', 'Tang Môn', 'Thiếu Âm', 'Quan Phù', 'Tử Phù',
    'Tuế Phá', 'Long Đức', 'Bạch Hổ', 'Phúc Đức', 'Điếu Khách', 'Trực Phù',
  ];
  thaiTueSeq.forEach((s, i) => placePhu(s, yearChi + i));

  // === 3. LỘC TỒN & VÒNG BÁC SĨ (13) ===
  const locTonMap = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0];
  const locTonIdx = locTonMap[yearCan];
  placePhu('Lộc Tồn', locTonIdx);
  const bacSiSeq = [
    'Bác Sĩ', 'Lực Sĩ', 'Thanh Long', 'Tiểu Hao', 'Tướng Quân', 'Tấu Thư',
    'Phi Liêm', 'Hỷ Thần', 'Bệnh Phù', 'Đại Hao', 'Phục Binh', 'Quan Phủ',
  ];
  bacSiSeq.forEach((s, i) => placePhu(s, locTonIdx + dir * i));

  // === 4. VÒNG TRÀNG SINH (12) ===
  const trangSinhStartMap = { 2: 8, 3: 11, 4: 5, 5: 8, 6: 2 };
  const tsStart = trangSinhStartMap[cucNum];
  const trangSinhSeq = [
    'Tràng Sinh', 'Mộc Dục', 'Quan Đới', 'Lâm Quan', 'Đế Vượng', 'Suy',
    'Bệnh', 'Tử', 'Mộ', 'Tuyệt', 'Thai', 'Dưỡng',
  ];
  trangSinhSeq.forEach((s, i) => placePhu(s, tsStart + dir * i));

  // === 5. LỤC CÁT (6) ===
  const taPhuIdx = mod12(4 + (lMonth - 1));
  const huuBatIdx = mod12(10 - (lMonth - 1));
  const vanXuongIdx = mod12(10 - hourIdx);
  const vanKhucIdx = mod12(4 + hourIdx);
  const khoiMap = [1, 0, 11, 11, 1, 0, 6, 6, 3, 3];
  const vietMap = [7, 8, 9, 9, 7, 8, 2, 2, 5, 5];
  placePhu('Tả Phù', taPhuIdx);
  placePhu('Hữu Bật', huuBatIdx);
  placePhu('Văn Xương', vanXuongIdx);
  placePhu('Văn Khúc', vanKhucIdx);
  placePhu('Thiên Khôi', khoiMap[yearCan]);
  placePhu('Thiên Việt', vietMap[yearCan]);

  // === 6. LỤC SÁT (6) ===
  placePhu('Kình Dương', locTonIdx + 1);
  placePhu('Đà La', locTonIdx - 1);
  placePhu('Địa Không', 11 - hourIdx);
  placePhu('Địa Kiếp', 11 + hourIdx);
  const yGroup = getTamHopGroup(yearChi);
  const hoaStartMap = [1, 2, 3, 9]; // Dan-Ngo-Tuat:Suu, Than-Ty-Thin:Dan, Ty-Dau-Suu:Mao, Hoi-Mao-Mui:Dau
  const linhStartMap = [3, 10, 10, 10]; // Dan-Ngo-Tuat:Mao, others:Tuat
  placePhu('Hỏa Tinh', hoaStartMap[yGroup] + dir * hourIdx);
  placePhu('Linh Tinh', linhStartMap[yGroup] - dir * hourIdx);

  // === 7. TỨ HÓA (4) ===
  const tuHoaDef = TU_HOA_BY_CAN[yearCan];
  const tuHoa = {
    loc: { target: tuHoaDef.loc, chi: starPositions[tuHoaDef.loc] },
    quyen: { target: tuHoaDef.quyen, chi: starPositions[tuHoaDef.quyen] },
    khoa: { target: tuHoaDef.khoa, chi: starPositions[tuHoaDef.khoa] },
    ky: { target: tuHoaDef.ky, chi: starPositions[tuHoaDef.ky] },
  };
  placePhu('Hóa Lộc', tuHoa.loc.chi);
  placePhu('Hóa Quyền', tuHoa.quyen.chi);
  placePhu('Hóa Khoa', tuHoa.khoa.chi);
  placePhu('Hóa Kỵ', tuHoa.ky.chi);

  // === 8. SAO THEO ĐỊA CHI NĂM SINH & LƯU HÀ (18) ===
  const maMap = [8, 2, 11, 5];
  const daoHoaMap = [3, 9, 6, 0]; // Dan-Ngo-Tuat->Mao, Than-Ty-Thin->Dau, Ty-Dau-Suu->Ngo, Hoi-Mao-Mui->Ty
  const hoaCaiMap = [10, 4, 1, 7];
  const kiepSatMap = [11, 5, 2, 8];
  const coThanMap = [2, 2, 5, 5, 5, 8, 8, 8, 11, 11, 11, 2]; // Hoi-Ty-Suu:Dan, Dan-Mao-Thin:Ty, Ty-Ngo-Mui:Than, Than-Dau-Tuat:Hoi
  const quaTuMap = [10, 10, 1, 1, 1, 4, 4, 4, 7, 7, 7, 10];
  const phaToaiMap = [5, 1, 9]; // Ty-Ngo-Mao-Dau->Ty(5), Thin-Tuat-Suu-Mui->Suu(1), Dan-Than-Ty-Hoi->Dau(9)
  const luuHaMap = [9, 10, 7, 4, 5, 6, 8, 3, 11, 2]; // by yearCan

  placePhu('Thiên Mã', maMap[yGroup]);
  placePhu('Đào Hoa', daoHoaMap[yGroup]);
  placePhu('Hồng Loan', 3 - yearChi);
  placePhu('Thiên Hỷ', 9 - yearChi);
  placePhu('Hoa Cái', hoaCaiMap[yGroup]);
  placePhu('Kiếp Sát', kiepSatMap[yGroup]);
  placePhu('Long Trì', 4 + yearChi);
  const phuongCacIdx = mod12(10 - yearChi);
  placePhu('Phượng Các', phuongCacIdx);
  placePhu('Giải Thần', phuongCacIdx);
  placePhu('Thiên Khốc', 6 - yearChi);
  placePhu('Thiên Hư', 6 + yearChi);
  placePhu('Thiên Đức', 9 + yearChi);
  placePhu('Nguyệt Đức', 5 + yearChi);
  placePhu('Cô Thần', coThanMap[yearChi]);
  placePhu('Quả Tú', quaTuMap[yearChi]);
  placePhu('Phá Toái', phaToaiMap[yearChi % 3]);
  placePhu('Thiên Không', yearChi + 1);
  placePhu('Lưu Hà', luuHaMap[yearCan]);

  // === 9. SAO THEO THIÊN CAN NĂM SINH (6) ===
  const thienQuanMap = [7, 4, 5, 2, 3, 9, 11, 9, 10, 6];
  const thienPhucMap = [9, 8, 0, 11, 3, 2, 6, 5, 6, 5];
  const vanTinhMap = [5, 6, 8, 9, 8, 9, 11, 0, 2, 3];
  const thienTruMap = [5, 6, 0, 5, 6, 8, 2, 6, 9, 10];
  placePhu('Thiên Quan', thienQuanMap[yearCan]);
  placePhu('Thiên Phúc', thienPhucMap[yearCan]);
  placePhu('Văn Tinh', vanTinhMap[yearCan]);
  placePhu('Quốc Ấn', locTonIdx + 8);
  placePhu('Đường Phù', locTonIdx - 7);
  placePhu('Thiên Trù', thienTruMap[yearCan]);

  // === 10. SAO THEO THÁNG SINH (8) ===
  const thienHinhIdx = mod12(9 + (lMonth - 1));
  const thienRieuIdx = mod12(1 + (lMonth - 1));
  const amSatMap = [2, 0, 10, 8, 6, 4, 2, 0, 10, 8, 6, 4];
  const thienNguyetMap = [10, 5, 4, 2, 7, 3, 11, 7, 2, 6, 10, 2];
  const thienVuMap = [5, 8, 2, 11]; // Tỵ, Thân, Dần, Hợi repeating
  placePhu('Thiên Hình', thienHinhIdx);
  placePhu('Thiên Riêu', thienRieuIdx);
  placePhu('Thiên Y', thienRieuIdx);
  placePhu('Thiên Giải', 8 + (lMonth - 1));
  placePhu('Địa Giải', 7 + (lMonth - 1));
  placePhu('Âm Sát', amSatMap[(lMonth - 1) % 12]);
  placePhu('Thiên Nguyệt', thienNguyetMap[(lMonth - 1) % 12]);
  placePhu('Thiên Vu', thienVuMap[(lMonth - 1) % 4]);

  // === 11. SAO THEO GIỜ SINH & NGÀY SINH (6) ===
  placePhu('Thai Phụ', 6 + hourIdx);
  placePhu('Phong Cáo', 2 + hourIdx);
  placePhu('Tam Thai', taPhuIdx + (lDay - 1));
  placePhu('Bát Tọa', huuBatIdx - (lDay - 1));
  placePhu('Ân Quang', vanXuongIdx + (lDay - 2));
  placePhu('Thiên Quý', vanKhucIdx - (lDay - 2));

  // === 12. SAO THEO MỆNH - THÂN - CUNG CỐ ĐỊNH (4) ===
  const noBocIdx = mod12(menhIdx + 5);
  const tatAchIdx = mod12(menhIdx + 7);
  placePhu('Thiên Tài', menhIdx + yearChi);
  placePhu('Thiên Thọ', thanIdx + yearChi);
  placePhu('Thiên Thương', noBocIdx);
  placePhu('Thiên Sứ', tatAchIdx);

  // Sort phụ tinh inside each palace so Tứ Hóa & Lục Cát / Lục Sát appear prominently first
  const groupPriority = {
    'Tứ Hóa': 1,
    'Lộc Tồn': 2,
    'Lục Cát': 3,
    'Lục Sát': 4,
    'Chi Năm': 5,
    'Can Năm': 6,
    'Tháng Sinh': 7,
    'Giờ & Ngày': 8,
    'Mệnh Thân': 9,
    'Thái Tuế': 10,
    'Bác Sĩ': 11,
    'Tràng Sinh': 12,
  };
  palaces.forEach((p) => {
    p.phuTinh.sort((a, b) => (groupPriority[a.group] || 99) - (groupPriority[b.group] || 99));
  });

  // Add palace names to Tứ Hóa summary
  Object.values(tuHoa).forEach((item) => {
    item.palace = palaces[item.chi].name;
    item.chiName = DIA_CHI[item.chi];
  });

  const chart = {
    name,
    gender,
    genderLabel: isMale ? 'Nam' : 'Nữ',
    amDuongLabel,
    isThuan,
    solar,
    lunar,
    hourIdx,
    hourInfo: CANH_GIO[hourIdx],
    pillars: {
      year: yearCC,
      month: monthCC,
      day: dayCC,
      hour: hourCC,
    },
    banMenh: {
      napAm: yearCC.napAm,
      hanh: yearCC.hanh,
      meaning: yearCC.meaning,
    },
    cuc,
    menhIdx,
    thanIdx,
    menhChi: DIA_CHI[menhIdx],
    thanChi: DIA_CHI[thanIdx],
    thanPalaceName: palaces[thanIdx].name,
    tuanPair: tuanPair.map((c) => DIA_CHI[c]),
    trietPair: trietPair.map((c) => DIA_CHI[c]),
    tuHoa,
    totalStars: totalStarsPlaced,
    palaces,
    daiVanList,
    starPositions,
  };

  chart.luuNien = computeLuuNien(chart, viewYear, viewMonth);
  return chart;
}

// Traditional 4x4 grid coordinates (row 0..3, col 0..3)
// Top: Ty(5), Ngo(6), Mui(7), Than(8)
// Mid-1: Thin(4), [center], Dau(9)
// Mid-2: Mao(3), [center], Tuat(10)
// Bot: Dan(2), Suu(1), Ty(0), Hoi(11)
const GRID_4X4_POSITIONS = [
  { chi: 5, area: 'ty5' },
  { chi: 6, area: 'ngo' },
  { chi: 7, area: 'mui' },
  { chi: 8, area: 'than' },
  { chi: 4, area: 'thin' },
  { chi: 9, area: 'dau' },
  { chi: 3, area: 'mao' },
  { chi: 10, area: 'tuat' },
  { chi: 2, area: 'dan' },
  { chi: 1, area: 'suu' },
  { chi: 0, area: 'ty0' },
  { chi: 11, area: 'hoi' },
];

// ===== tuvi-readings.js =====
// Thiên Thư v3.0 — Deep Readings Synthesizer
// 5 Core Chapters + 12 Dynamic Per-Palace Essays + Đại Vận / Lưu Niên Interpretation
// Responsible framing: reflective, culturally grounded, no fatalistic destiny scores,
// no definitive health or financial predictions.



function getPalaceByName(chart, name) {
  return chart.palaces.find((p) => p.name === name) || chart.palaces[0];
}

function getTamHopPalaces(chart, chiIdx) {
  return [
    chart.palaces[chiIdx],
    chart.palaces[mod12(chiIdx + 4)],
    chart.palaces[mod12(chiIdx + 8)],
  ];
}

function getXungChieuPalace(chart, chiIdx) {
  return chart.palaces[mod12(chiIdx + 6)];
}

function summarizeStarsInPalace(chart, palace) {
  const chinh = palace.chinhTinh;
  const xung = getXungChieuPalace(chart, palace.chiIdx);
  const isVCD = chinh.length === 0;
  const effectiveChinh = isVCD ? xung.chinhTinh : chinh;

  const tuHoa = palace.phuTinh.filter((s) => s.group === 'Tứ Hóa');
  const lucCat = palace.phuTinh.filter((s) => s.group === 'Lục Cát' || s.name === 'Lộc Tồn' || s.name === 'Thiên Mã');
  const lucSat = palace.phuTinh.filter((s) => s.group === 'Lục Sát');
  const notableCat = palace.phuTinh.filter(
    (s) =>
      s.polarity === 'cat' &&
      !['Lục Cát', 'Tứ Hóa', 'Lộc Tồn'].includes(s.group) &&
      ['Đào Hoa', 'Hồng Loan', 'Thiên Hỷ', 'Long Trì', 'Phượng Các', 'Thiên Quan', 'Thiên Phúc', 'Quốc Ấn', 'Thiên Giải', 'Địa Giải', 'Thiên Y', 'Ân Quang', 'Thiên Quý', 'Thanh Long', 'Tấu Thư'].includes(s.name)
  );
  const notableAlert = palace.phuTinh.filter(
    (s) =>
      s.polarity === 'hung' &&
      !['Lục Sát', 'Tứ Hóa'].includes(s.group) &&
      ['Tang Môn', 'Bạch Hổ', 'Đại Hao', 'Tiểu Hao', 'Bệnh Phù', 'Thiên Khốc', 'Thiên Hư', 'Cô Thần', 'Quả Tú', 'Thiên Hình'].includes(s.name)
  );

  return { chinh, xung, isVCD, effectiveChinh, tuHoa, lucCat, lucSat, notableCat, notableAlert };
}

// Công thức chấm điểm cung minh bạch (công bố công khai trên giao diện):
// +1 mỗi cát tinh phụ tinh & Hóa Lộc / Hóa Quyền / Hóa Khoa;
// −1 mỗi hung/sát tinh phụ tinh & Hóa Kỵ (không tính vòng Tràng Sinh ở chân ô).
// Điểm ≥ 2: Thuận lợi · 0..1: Trung bình · ≤ −1: Cần lưu ý.
function computePalaceVerdict(palace) {
  let catCount = 0;
  let hungCount = 0;
  palace.phuTinh.forEach((s) => {
    if (s.group === 'Tràng Sinh') return;
    if (s.polarity === 'cat') catCount++;
    else if (s.polarity === 'hung') hungCount++;
  });
  const score = catCount - hungCount;
  let level = 'mid';
  let label = 'Trung bình';
  if (score >= 2) {
    level = 'good';
    label = 'Thuận lợi';
  } else if (score <= -1) {
    level = 'bad';
    label = 'Cần lưu ý';
  }
  return { score, catCount, hungCount, level, label };
}

function computeTamPhuongTuChinh(chart, chiIdx) {
  const indices = [chiIdx, mod12(chiIdx + 4), mod12(chiIdx + 8), mod12(chiIdx + 6)];
  const items = indices.map((c, idx) => {
    const p = chart.palaces[c];
    const v = computePalaceVerdict(p);
    const role = idx === 0 ? 'Bản cung' : idx === 3 ? 'Xung chiếu' : 'Tam hợp';
    return { palace: p, verdict: v, role };
  });
  const totalScore = items.reduce((sum, it) => sum + it.verdict.score, 0);
  const avgScore = Math.round((totalScore / 4) * 10) / 10;
  let level = 'mid';
  let label = 'Trung bình';
  if (totalScore >= 6) {
    level = 'good';
    label = 'Thuận lợi';
  } else if (totalScore <= -2) {
    level = 'bad';
    label = 'Cần lưu ý';
  }
  return { items, totalScore, avgScore, level, label };
}

function getPalaceTrangSinh(palace) {
  return palace.phuTinh.find((s) => s.group === 'Tràng Sinh') || null;
}

function generateVanNamSentences(chart) {
  const ln = chart.luuNien;
  const tvPalace = chart.palaces[ln.tieuVanChi];
  const ttPalace = chart.palaces[ln.luuThaiTueChi];
  const tvStars = tvPalace.chinhTinh.length
    ? describeBrightness(tvPalace.chinhTinh)
    : `Vô Chính Diệu (chiếu từ ${getXungChieuPalace(chart, tvPalace.chiIdx).name})`;
  const ttStars = ttPalace.chinhTinh.length
    ? describeBrightness(ttPalace.chinhTinh)
    : `Vô Chính Diệu (chiếu từ ${getXungChieuPalace(chart, ttPalace.chiIdx).name})`;

  const tieuHan = `Tiểu hạn năm ${ln.viewYear} (${ln.lunarAge} tuổi âm) đáo cung ${tvPalace.name} (${tvPalace.canChi}) với ${tvStars}, đưa trọng tâm hành động của năm xoay quanh ${PALACE_META[tvPalace.name].domain.toLowerCase()}.`;
  const luuThaiTue = `Lưu Thái Tuế nhập cung ${ttPalace.name} (${ttPalace.canChi}) có ${ttStars}, làm nổi bật các sự kiện và mối quan tâm về ${PALACE_META[ttPalace.name].domain.toLowerCase()} trong năm ${ln.yearCC.text}.`;
  const luuTuHoa = `Lưu Tứ Hóa can ${ln.yearCC.can} mở duyên thuận tại ${ln.luuTuHoa.loc.palace || '—'} (L.Hóa Lộc), tăng chủ động ở ${ln.luuTuHoa.quyen.palace || '—'} (L.Hóa Quyền), trợ trí tại ${ln.luuTuHoa.khoa.palace || '—'} (L.Hóa Khoa) và nhắc thận trọng ở ${ln.luuTuHoa.ky.palace || '—'} (L.Hóa Kỵ).`;
  return { tieuHan, luuThaiTue, luuTuHoa };
}

function buildLuuNienAgeTable(chart, startAge = 13, endAge = 60) {
  const rows = [];
  const birthYear = chart.lunar.year;
  const currentAge = chart.luuNien.lunarAge;
  for (let age = startAge; age <= endAge; age++) {
    const yr = birthYear + age - 1;
    const ln = computeLuuNien(chart, yr, 1);
    rows.push({
      age,
      year: yr,
      yearCC: ln.yearCC.text,
      daiVan: `${ln.activeDaiVan.palaceName} (${ln.activeDaiVan.startAge}–${ln.activeDaiVan.endAge})`,
      tieuVan: `${ln.tieuVanPalace} (${DIA_CHI[ln.tieuVanChi]})`,
      luuThaiTue: `${ln.luuThaiTuePalace} (${DIA_CHI[ln.luuThaiTueChi]})`,
      luuLoc: ln.luuTuHoa.loc.palace || '—',
      luuKy: ln.luuTuHoa.ky.palace || '—',
      isCurrent: age === currentAge,
    });
  }
  return rows;
}

function describeBrightness(chinhList) {
  if (!chinhList.length) return '';
  return chinhList
    .map((s) => `${s.name} (${BRIGHTNESS_LABEL[s.brightness] || s.brightness})`)
    .join(' và ');
}

// Generate 12 rich per-palace essays based on the actual stars in each palace
function generatePalaceEssays(chart) {
  // Ordered cleanly starting from Mệnh -> Phụ Mẫu -> ... -> Huynh Đệ
  const orderedPalaces = [...chart.palaces].sort((a, b) => a.palaceOrder - b.palaceOrder);

  return orderedPalaces.map((palace) => {
    const meta = PALACE_META[palace.name];
    const info = summarizeStarsInPalace(chart, palace);
    const sentences = [];

    // 1. Opening with Palace position, Chính Tinh (or Vô Chính Diệu + Xung Chiếu)
    if (!info.isVCD) {
      const chinhDesc = describeBrightness(info.chinh);
      const traits = info.chinh.map((s) => CHINH_TINH_META[s.name].short.replace(/\.$/, '')).join('; ');
      sentences.push(
        `Cung ${palace.name} tọa tại ${palace.canChi} có Chính tinh ${chinhDesc} thủ chiếu — ${traits}.`
      );
      const hasStrong = info.chinh.some((s) => ['M', 'V', 'Đ'].includes(s.brightness));
      const hasHam = info.chinh.some((s) => s.brightness === 'H');
      if (hasStrong && !hasHam) {
        sentences.push(
          `Chính tinh ở vị trí sáng sủa giúp khía cạnh ${meta.domain.toLowerCase()} thể hiện khá rõ nét, dễ phát huy điểm mạnh tự nhiên khi giữ được sự nhất quán.`
        );
      } else if (hasHam) {
        sentences.push(
          `Do có sao ở thế Hãm địa, phương diện ${meta.domain.toLowerCase()} thường đòi hỏi sự kiên nhẫn rèn luyện, tránh vội vàng và nên lắng nghe góc nhìn đa chiều trước quyết định lớn.`
        );
      } else {
        sentences.push(
          `Khí tượng Chính tinh ở mức bình hòa, cho thấy phương diện ${meta.domain.toLowerCase()} phát triển theo nhịp bền bỉ, phụ thuộc nhiều vào lựa chọn chủ động của đương số.`
        );
      }
    } else {
      const xungStars = info.xung.chinhTinh.length
        ? describeBrightness(info.xung.chinhTinh)
        : 'các sao tam hợp chiếu về';
      sentences.push(
        `Cung ${palace.name} tại ${palace.canChi} thuộc thế Vô Chính Diệu (không có Chính tinh tọa thủ), mượn năng lượng từ cung xung chiếu ${info.xung.name} (${info.xung.chiName}) với ${xungStars}.`
      );
      sentences.push(
        `Theo cổ thư, cung Vô Chính Diệu thường linh hoạt, dễ thích nghi với hoàn cảnh xung quanh; phương diện ${meta.domain.toLowerCase()} sẽ rõ nét hơn khi bạn chủ động đặt mục tiêu và chọn môi trường phù hợp.`
      );
    }

    // 2. Tứ Hóa impact
    if (info.tuHoa.length) {
      const thNotes = info.tuHoa.map((s) => {
        if (s.name === 'Hóa Lộc') return 'Hóa Lộc đem lại duyên thuận lợi và cảm giác hanh thông';
        if (s.name === 'Hóa Quyền') return 'Hóa Quyền tăng tinh thần chủ động và sức ảnh hưởng';
        if (s.name === 'Hóa Khoa') return 'Hóa Khoa bổ trợ uy tín, tri thức và khả năng tháo gỡ khó khăn';
        return 'Hóa Kỵ khiến bạn đặc biệt để tâm vào lĩnh vực này, dễ sinh trăn trở nhưng cũng là động lực đào sâu và hoàn thiện';
      });
      sentences.push(`Điểm nhấn Tứ Hóa tại cung: ${thNotes.join('; ')}.`);
    }

    // 3. Cát tinh & Sát tinh balance
    const catNames = [...info.lucCat, ...info.notableCat].slice(0, 5).map((s) => s.name);
    const satNames = [...info.lucSat, ...info.notableAlert].slice(0, 4).map((s) => s.name);

    if (catNames.length) {
      sentences.push(
        `Các cát tinh hội tụ như ${catNames.join(', ')} đóng vai trò trợ lực, giúp quá trình vun đắp ${meta.domain.toLowerCase()} có thêm sự nâng đỡ và thiện duyên.`
      );
    }
    if (satNames.length) {
      sentences.push(
        `Bên cạnh đó, sự hiện diện của ${satNames.join(', ')} là lời nhắc giữ sự điềm tĩnh, rà soát kỹ chi tiết và cân bằng cảm xúc khi phát sinh biến động.`
      );
    }

    // 4. Thân / Tuần / Triệt special markers
    const markers = [];
    if (palace.isThan && !palace.isMenh) {
      markers.push(`Đây đồng thời là cung An Thân, nên từ trung vận trở đi phương diện ${palace.name} càng có ảnh hưởng sâu sắc đến định hướng sống.`);
    }
    if (palace.tuan || palace.triet) {
      const tt = [palace.tuan ? 'Tuần Không' : '', palace.triet ? 'Triệt Lộ' : ''].filter(Boolean).join(' và ');
      markers.push(
        `Cung gặp ${tt} — trong Tử Vi dân gian, yếu tố này tạo nhịp chậm lại ở giai đoạn đầu để thử thách bản lĩnh, đồng thời giúp giảm bớt độ gắt của sát tinh nếu có.`
      );
    }
    if (markers.length) sentences.push(markers.join(' '));

    return {
      chiIdx: palace.chiIdx,
      chiName: palace.chiName,
      canChi: palace.canChi,
      palaceName: palace.name,
      domain: meta.domain,
      isMenh: palace.isMenh,
      isThan: palace.isThan,
      isVCD: info.isVCD,
      keyStars: [
        ...palace.chinhTinh.map((s) => `${s.name} (${s.brightness})`),
        ...info.tuHoa.map((s) => s.name),
        ...info.lucCat.slice(0, 3).map((s) => s.name),
        ...info.lucSat.slice(0, 2).map((s) => s.name),
      ],
      essay: sentences.join(' '),
    };
  });
}

// Generate 5 Core Reading Chapters
function generateFiveChapters(chart) {
  const menh = getPalaceByName(chart, 'Mệnh');
  const than = chart.palaces[chart.thanIdx];
  const quan = getPalaceByName(chart, 'Quan Lộc');
  const tai = getPalaceByName(chart, 'Tài Bạch');
  const dien = getPalaceByName(chart, 'Điền Trạch');
  const phuThe = getPalaceByName(chart, 'Phu Thê');
  const phuc = getPalaceByName(chart, 'Phúc Đức');
  const tat = getPalaceByName(chart, 'Tật Ách');

  const menhInfo = summarizeStarsInPalace(chart, menh);
  const quanInfo = summarizeStarsInPalace(chart, quan);
  const taiInfo = summarizeStarsInPalace(chart, tai);
  const phuInfo = summarizeStarsInPalace(chart, phuThe);
  const tatInfo = summarizeStarsInPalace(chart, tat);

  const cucMenhRel = getNguHanhRelation(chart.banMenh.hanh, chart.cuc.hanh);

  // Chapter 1: Tổng Quan Mệnh Cục
  const menhPrimary = menhInfo.effectiveChinh[0];
  const menhPrimaryMeta = menhPrimary ? CHINH_TINH_META[menhPrimary.name] : null;
  const tamHopMenh = getTamHopPalaces(chart, menh.chiIdx);
  const tamHopStars = tamHopMenh.flatMap((p) => p.chinhTinh.map((s) => s.name));

  const ch1Paragraphs = [
    `Đương số tuổi ${chart.pillars.year.text} (${chart.amDuongLabel}), Bản mệnh nạp âm ${chart.banMenh.napAm} (hành ${chart.banMenh.hanh}) kết hợp với ${chart.cuc.name} (hành ${chart.cuc.hanh}). Quan hệ Mệnh – Cục ở thế ${cucMenhRel.label.toLowerCase()}, ${cucMenhRel.score >= 4 ? 'cho thấy môi trường sống và khí chất bản thân có nhiều điểm tương hỗ, dễ hòa nhịp với hoàn cảnh' : 'cho thấy đương số thường trưởng thành mạnh mẽ qua việc chủ động thích nghi và rèn luyện nghị lực trước môi trường'}.`,
    menhInfo.isVCD
      ? `Cung Mệnh tại ${menh.canChi} thuộc cách Vô Chính Diệu, tiếp nhận năng lượng chính từ cung Thiên Di xung chiếu (${describeBrightness(menhInfo.effectiveChinh)}). Người có cách cục này thường linh hoạt, biết quan sát bối cảnh và phát huy rõ tài năng khi chọn được môi trường đồng điệu.`
      : `Cung Mệnh tại ${menh.canChi} có ${describeBrightness(menh.chinhTinh)} tọa thủ. ${menhPrimaryMeta ? `Nổi bật là khí chất ${menhPrimaryMeta.trait}.` : ''} Bộ tam hợp Mệnh – Tài – Quan quy tụ các Chính tinh ${tamHopStars.length ? tamHopStars.join(', ') : 'linh hoạt theo chiếu hợp'}, tạo nên phong cách sống đặc trưng xuyên suốt lá số.`,
    `Cung Thân an tại ${than.name} (${than.chiName}), cho thấy càng về giai đoạn trưởng thành và trung vận, các giá trị thuộc cung ${than.name} sẽ càng định hình rõ lựa chọn của bạn. Bốn dấu mốc Tứ Hóa của năm ${chart.pillars.year.can} gồm: Hóa Lộc tại ${chart.tuHoa.loc.palace} (${chart.tuHoa.loc.target}), Hóa Quyền tại ${chart.tuHoa.quyen.palace} (${chart.tuHoa.quyen.target}), Hóa Khoa tại ${chart.tuHoa.khoa.palace} (${chart.tuHoa.khoa.target}) và Hóa Kỵ tại ${chart.tuHoa.ky.palace} (${chart.tuHoa.ky.target}).`,
  ];

  // Chapter 2: Sự Nghiệp & Công Danh
  const quanPrimary = quanInfo.effectiveChinh[0];
  const quanMeta = quanPrimary ? CHINH_TINH_META[quanPrimary.name] : null;
  const quanCat = [...quanInfo.lucCat, ...quanInfo.tuHoa.filter((s) => s.name !== 'Hóa Kỵ')].map((s) => s.name);
  const ch2Paragraphs = [
    quanInfo.isVCD
      ? `Cung Quan Lộc tại ${quan.canChi} là cung Vô Chính Diệu, mượn chiếu từ cung Phu Thê (${describeBrightness(quanInfo.effectiveChinh)}). Xu hướng nghề nghiệp linh hoạt, có thể đảm nhiệm nhiều vai trò khác nhau hoặc kết hợp đa kỹ năng thay vì bó hẹp trong một khuôn mẫu cứng nhắc.`
      : `Cung Quan Lộc tại ${quan.canChi} có ${describeBrightness(quan.chinhTinh)} tọa thủ. ${quanMeta ? `Trong công việc, đương số ${quanMeta.career}.` : ''}`,
    quanCat.length
      ? `Các sao trợ lực tại cung như ${quanCat.join(', ')} củng cố thêm năng lực chuyên môn, khả năng phối hợp tập thể và cơ hội khẳng định uy tín nghề nghiệp.`
      : `Sự phát triển sự nghiệp đi theo hướng thực lực tích lũy từng bước; việc trau dồi kỹ năng nền tảng và giữ chữ tín với đồng nghiệp sẽ là đòn bẩy bền vững nhất.`,
    `Xét cùng vị trí Hóa Quyền tại cung ${chart.tuHoa.quyen.palace} và Hóa Khoa tại cung ${chart.tuHoa.khoa.palace}, đương số nên tận dụng thế mạnh học hỏi liên tục và chủ động nhận trách nhiệm ở đúng lĩnh vực sở trường để xây dựng con đường công danh dài hạn.`,
  ];

  // Chapter 3: Tài Chính & Tích Lũy (no definitive money predictions!)
  const taiPrimary = taiInfo.effectiveChinh[0];
  const taiMeta = taiPrimary ? CHINH_TINH_META[taiPrimary.name] : null;
  const hasLocTai = tai.phuTinh.some((s) => ['Lộc Tồn', 'Hóa Lộc', 'Thiên Mã'].includes(s.name));
  const hasHaoTai = tai.phuTinh.some((s) => ['Đại Hao', 'Tiểu Hao', 'Địa Không', 'Địa Kiếp'].includes(s.name));
  const ch3Paragraphs = [
    taiInfo.isVCD
      ? `Cung Tài Bạch tại ${tai.canChi} Vô Chính Diệu, mượn năng lượng từ cung Phúc Đức (${describeBrightness(taiInfo.effectiveChinh)}). Quan niệm tài chính thường gắn chặt với sự an tâm tinh thần và giá trị lâu dài hơn là chạy theo lợi ích ngắn hạn.`
      : `Cung Tài Bạch tại ${tai.canChi} có ${describeBrightness(tai.chinhTinh)}. ${taiMeta ? `Về phong cách quản lý tài chính, lá số gợi ý xu hướng ${taiMeta.wealth}.` : ''}`,
    hasLocTai
      ? `Sự hiện diện của sao tài khí (như Lộc Tồn, Hóa Lộc hoặc Thiên Mã) tại cung Tài Bạch là tín hiệu tích cực về khả năng xoay xở và tìm kiếm cơ hội thu nhập khi chủ động hành động.`
      : `Cung Tài Bạch phối chiếu với Điền Trạch tại ${dien.chiName} (${dien.chinhTinh.map((s) => s.name).join(', ') || 'Vô Chính Diệu'}) cho thấy nền tảng tài chính bền vững đến từ thói quen tiết kiệm kỷ luật và đầu tư vào giá trị thực.`,
    hasHaoTai
      ? `Do có sao chủ biến động chi tiêu (như Hao tinh hoặc Không Kiếp), lời khuyên tham khảo là luôn duy trì quỹ dự phòng rõ ràng, tránh quyết định tài chính theo cảm tính và kiểm tra kỹ rủi ro trước mọi cam kết lớn.`
      : `Nhìn chung, việc phân bổ ngân sách cân đối giữa tích lũy an toàn và phát triển năng lực bản thân sẽ giúp dòng tài chính duy trì sự ổn định lâu dài. (Lưu ý: Nội dung mang tính chiêm nghiệm văn hóa, không phải lời khuyên đầu tư tài chính.)`,
  ];

  // Chapter 4: Tình Duyên & Gia Đạo
  const phuPrimary = phuInfo.effectiveChinh[0];
  const phuMeta = phuPrimary ? CHINH_TINH_META[phuPrimary.name] : null;
  const loveStars = phuThe.phuTinh
    .filter((s) => ['Đào Hoa', 'Hồng Loan', 'Thiên Hỷ', 'Hóa Lộc', 'Hóa Kỵ', 'Cô Thần', 'Quả Tú', 'Tả Phù', 'Hữu Bật'].includes(s.name))
    .map((s) => s.name);
  const ch4Paragraphs = [
    phuInfo.isVCD
      ? `Cung Phu Thê tại ${phuThe.canChi} Vô Chính Diệu, chịu ảnh hưởng chiếu hợp từ cung Quan Lộc (${describeBrightness(phuInfo.effectiveChinh)}). Chuyện tình cảm thường có sự gắn kết chặt chẽ với nhịp sống công việc và mục tiêu chung của hai người.`
      : `Cung Phu Thê tại ${phuThe.canChi} có ${describeBrightness(phuThe.chinhTinh)}. ${phuMeta ? `Trong chuyện tình cảm, lá số phản ánh xu hướng ${phuMeta.love}.` : ''}`,
    loveStars.length
      ? `Các phụ tinh đáng chú ý tại cung gồm ${loveStars.join(', ')}, tạo thêm sắc thái cảm xúc đặc trưng và nhắc nhở cách cân bằng giữa sự lãng mạn, không gian cá nhân và trách nhiệm gia đình.`
      : `Cấu trúc phụ tinh tại cung Phu Thê tương đối bình hòa, cho thấy sự bền chặt của hôn nhân phụ thuộc lớn vào thói quen lắng nghe, chia sẻ việc nhà và tôn trọng nhịp điệu riêng của bạn đời.`,
    `Kết hợp với cung Phúc Đức tại ${phuc.chiName} (${phuc.chinhTinh.map((s) => s.name).join(', ') || 'Vô Chính Diệu'}), việc nuôi dưỡng không khí ấm áp, bao dung với hai bên gia đình sẽ giúp đời sống tình cảm ngày càng sâu sắc.`,
  ];

  // Chapter 5: Sức Khỏe & Cân Bằng Thân Tâm (explicitly non-medical)
  const tatPrimary = tatInfo.effectiveChinh[0];
  const tatMeta = tatPrimary ? CHINH_TINH_META[tatPrimary.name] : null;
  const hasGiai = tat.phuTinh.some((s) => ['Thiên Giải', 'Địa Giải', 'Giải Thần', 'Thiên Y', 'Hóa Khoa', 'Thiên Đức', 'Nguyệt Đức'].includes(s.name));
  const ch5Paragraphs = [
    `Theo quan niệm Ngũ hành phương Đông, Bản mệnh hành ${chart.banMenh.hanh} kết hợp với cung Tật Ách tại ${tat.canChi} (${tat.chinhTinh.length ? describeBrightness(tat.chinhTinh) : 'Vô Chính Diệu, chiếu từ Phụ Mẫu'}). ${tatMeta ? `Về lối sống điều độ, đương số ${tatMeta.health}.` : 'Đương số nên chú trọng duy trì giờ giấc sinh hoạt đều đặn và vận động phù hợp thể trạng.'}`,
    hasGiai
      ? `Cung Tật Ách có cát tinh trợ giải (như Thiên Y, Giải Thần, Hóa Khoa hoặc Đức tinh), là biểu tượng văn hóa tốt cho khả năng hồi phục khi biết lắng nghe cơ thể và chăm sóc kịp thời.`
      : `Các sao tại cung Tật Ách nhắc nhở không nên chủ quan với những dấu hiệu mệt mỏi kéo dài hay căng thẳng tinh thần tích tụ từ công việc.`,
    `Thói quen khám sức khỏe định kỳ, ngủ đủ giấc, ăn uống cân bằng và dành thời gian thư giãn tinh thần luôn là nền tảng thiết thực nhất. (Lưu ý: Thông tin chỉ mang tính tham khảo văn hóa dân gian, tuyệt đối không thay thế chẩn đoán hay chỉ định y khoa.)`,
  ];

  return [
    { id: 'overview', title: '1. Tổng Quan Mệnh Cục', icon: '◈', paragraphs: ch1Paragraphs },
    { id: 'career', title: '2. Sự Nghiệp & Công Danh', icon: '❖', paragraphs: ch2Paragraphs },
    { id: 'wealth', title: '3. Tài Chính & Tích Lũy', icon: '◉', paragraphs: ch3Paragraphs },
    { id: 'love', title: '4. Tình Duyên & Gia Đạo', icon: '✦', paragraphs: ch4Paragraphs },
    { id: 'health', title: '5. Sức Khỏe & Cân Bằng Thân Tâm', icon: '✿', paragraphs: ch5Paragraphs },
  ];
}

// Generate Đại Vận / Tiểu Vận / Lưu Niên reading for the currently selected year & month
function generateTransitReading(chart) {
  const ln = chart.luuNien;
  const dvPalace = chart.palaces[ln.activeDaiVan.chiIdx];
  const tvPalace = chart.palaces[ln.tieuVanChi];
  const ttPalace = chart.palaces[ln.luuThaiTueChi];
  const lmPalace = chart.palaces[ln.luuNguyetChi];

  const dvStars = dvPalace.chinhTinh.length
    ? describeBrightness(dvPalace.chinhTinh)
    : `Vô Chính Diệu (chiếu từ ${getXungChieuPalace(chart, dvPalace.chiIdx).name})`;

  const tvStars = tvPalace.chinhTinh.length
    ? describeBrightness(tvPalace.chinhTinh)
    : 'Vô Chính Diệu';

  const dvText = `Giai đoạn Đại vận ${ln.activeDaiVan.startAge}–${ln.activeDaiVan.endAge} tuổi (${ln.activeDaiVan.startYear}–${ln.activeDaiVan.endYear}) đi qua cung ${dvPalace.name} (${dvPalace.canChi}) với ${dvStars}. Trọng tâm 10 năm này hướng nhiều về chủ đề ${PALACE_META[dvPalace.name].domain.toLowerCase()}, khuyến khích đương số đầu tư thời gian xây dựng nền tảng vững chắc ở phương diện này.`;

  const yearText = `Năm ${ln.viewYear} (${ln.yearCC.text}, ${ln.lunarAge} tuổi âm lịch): Tiểu vận lưu tại cung ${tvPalace.name} (${DIA_CHI[ln.tieuVanChi]} · ${tvStars}), trong khi Lưu Thái Tuế đáo cung ${ttPalace.name} (${DIA_CHI[ln.luuThaiTueChi]}). Bộ Lưu Tứ Hóa năm ${ln.yearCC.can} kích hoạt: Lưu Hóa Lộc tại ${ln.luuTuHoa.loc.palace || '—'} (theo ${ln.luuTuHoa.loc.target}), Lưu Hóa Quyền tại ${ln.luuTuHoa.quyen.palace || '—'} (${ln.luuTuHoa.quyen.target}), Lưu Hóa Khoa tại ${ln.luuTuHoa.khoa.palace || '—'} (${ln.luuTuHoa.khoa.target}), và Lưu Hóa Kỵ tại ${ln.luuTuHoa.ky.palace || '—'} (${ln.luuTuHoa.ky.target}) — gợi ý điểm thuận lợi để nắm bắt và điểm cần lưu tâm thận trọng trong năm.`;

  const monthText = `Tháng ${ln.viewMonth} âm lịch (Lưu Nguyệt) tọa tại cung ${lmPalace.name} (${DIA_CHI[ln.luuNguyetChi]}). Trong tháng này, các vấn đề liên quan đến ${PALACE_META[lmPalace.name].domain.toLowerCase()} dễ trở thành điểm nhấn cần ưu tiên sắp xếp hợp lý.`;

  return { dvText, yearText, monthText };
}

// ==========================================================================
// VIP PAID REPORT ENGINE — "Tổng Quan Tử Vi 1 Năm" (50.000đ · Ủng hộ nhà phát triển)
// Full year story, 4 deep yearly themes, lucky periods, and all 12 lunar months
// computed directly from the chart's actual Lưu Nguyệt palaces & transiting stars.
// ==========================================================================
function generateYearlyVipReport(chart) {
  const ln = chart.luuNien;
  const viewYear = ln.viewYear;
  const yearText = ln.yearCC.text;
  const dvPalace = chart.palaces[ln.activeDaiVan.chiIdx];
  const tvPalace = chart.palaces[ln.tieuVanChi];
  const ttPalace = chart.palaces[ln.luuThaiTueChi];
  const yearNhRel = getNguHanhRelation(chart.banMenh.hanh, ln.yearCC.hanh);

  // Build all 12 lunar months (1..12) from thang1Chi
  const months = [];
  for (let m = 1; m <= 12; m++) {
    const chiIdx = mod12(ln.thang1Chi + (m - 1));
    const palace = chart.palaces[chiIdx];
    const info = summarizeStarsInPalace(chart, palace);
    const luuStars = ln.starsByChi[chiIdx] || [];

    // Compute relative monthly momentum from actual stars (strictly for monthly highlight ranking)
    let momentum = 50;
    palace.chinhTinh.forEach((s) => {
      if (s.brightness === 'M') momentum += 11;
      else if (s.brightness === 'V') momentum += 8;
      else if (s.brightness === 'Đ') momentum += 5;
      else if (s.brightness === 'H') momentum -= 6;
    });
    if (info.isVCD) momentum += 2;
    info.tuHoa.forEach((s) => {
      if (s.name === 'Hóa Kỵ') momentum -= 10;
      else momentum += 9;
    });
    momentum += Math.min(12, info.lucCat.length * 4);
    momentum -= Math.min(14, info.lucSat.length * 4);
    luuStars.forEach((ls) => {
      if (['L.Hóa Lộc', 'L.Hóa Quyền', 'L.Hóa Khoa', 'L.Lộc Tồn', 'L.Thiên Mã'].includes(ls.name)) momentum += 9;
      else if (['L.Hóa Kỵ', 'L.Kình Dương', 'L.Đà La', 'L.Tang Môn', 'L.Bạch Hổ'].includes(ls.name)) momentum -= 8;
    });
    if (palace.tuan || palace.triet) momentum -= 3;
    momentum = Math.max(20, Math.min(96, momentum));

    let tierKey, tierLabel;
    if (momentum >= 72) {
      tierKey = 'peak';
      tierLabel = 'Vượng khí · Thuận khởi sự';
    } else if (momentum >= 56) {
      tierKey = 'good';
      tierLabel = 'Hanh thông · Tích cực';
    } else if (momentum >= 42) {
      tierKey = 'steady';
      tierLabel = 'Bình hòa · Giữ nhịp';
    } else {
      tierKey = 'careful';
      tierLabel = 'Cần thận trọng · Chậm chắc';
    }

    const chinhText = palace.chinhTinh.length
      ? describeBrightness(palace.chinhTinh)
      : `Vô Chính Diệu (chiếu từ ${info.xung.name})`;
    const luuNames = luuStars.map((s) => s.name);
    const catHighlight = [
      ...info.tuHoa.filter((s) => s.name !== 'Hóa Kỵ').map((s) => s.name),
      ...info.lucCat.slice(0, 2).map((s) => s.name),
      ...luuStars.filter((s) => s.polarity === 'cat').map((s) => s.name),
    ];
    const alertHighlight = [
      ...info.tuHoa.filter((s) => s.name === 'Hóa Kỵ').map((s) => s.name),
      ...info.lucSat.slice(0, 2).map((s) => s.name),
      ...luuStars.filter((s) => s.polarity === 'hung').map((s) => s.name),
    ];

    const domainLower = PALACE_META[palace.name].domain.toLowerCase();
    const parts = [
      `Lưu Nguyệt tháng ${m} âm lịch đáo cung ${palace.name} (${palace.canChi}) với ${chinhText}, đưa trọng tâm của tháng hướng về ${domainLower}.`,
    ];
    if (catHighlight.length) {
      parts.push(
        `Các cát tinh & sao lưu hỗ trợ (${catHighlight.slice(0, 4).join(', ')}) tạo đà thuận lợi cho việc triển khai kế hoạch, kết nối đối tác hoặc đón tin vui trong giai đoạn này.`
      );
    }
    if (alertHighlight.length) {
      parts.push(
        `Sự hiện diện của ${alertHighlight.slice(0, 3).join(', ')} nhắc bạn giữ nhịp bình tĩnh, đọc kỹ chi tiết trước khi cam kết và tránh quyết định theo cảm tính.`
      );
    } else {
      parts.push(
        `Áp lực sát tinh ở mức thấp giúp bạn dễ duy trì sự chủ động, sắp xếp công việc gọn gàng và cân bằng giữa mục tiêu cá nhân với gia đình.`
      );
    }

    let actionTip;
    if (tierKey === 'peak') {
      actionTip = `Tận dụng đà thuận lợi để chốt mục tiêu quan trọng liên quan đến ${palace.name.toLowerCase()}, chủ động đề xuất ý tưởng hoặc mở rộng hợp tác.`;
    } else if (tierKey === 'good') {
      actionTip = `Tiến hành đều đặn các kế hoạch đã chuẩn bị; ưu tiên làm việc nhóm và củng cố uy tín cá nhân.`;
    } else if (tierKey === 'steady') {
      actionTip = `Tập trung hoàn thiện việc đang dang dở, giữ kỷ luật sinh hoạt và tích lũy thêm kiến thức chuyên môn.`;
    } else {
      actionTip = `Ưu tiên phòng thủ an toàn, hạn chế thay đổi đột ngột, dành thêm thời gian nghỉ ngơi và kiểm tra kỹ giấy tờ/chi tiêu.`;
    }

    months.push({
      month: m,
      chiIdx,
      chiName: palace.chiName,
      canChi: palace.canChi,
      palaceName: palace.name,
      domain: PALACE_META[palace.name].domain,
      momentum,
      tierKey,
      tierLabel,
      chinhText,
      luuNames,
      summary: parts.join(' '),
      actionTip,
    });
  }

  // Rank strongest 3 and most careful 2 months
  const ranked = [...months].sort((a, b) => b.momentum - a.momentum);
  const strongestMonths = ranked.slice(0, 3).sort((a, b) => a.month - b.month);
  const carefulMonths = ranked.slice(-2).sort((a, b) => a.month - b.month);
  const peakMonthIds = new Set(strongestMonths.map((m) => m.month));
  const carefulMonthIds = new Set(carefulMonths.map((m) => m.month));
  months.forEach((m) => {
    m.isPeakCallout = peakMonthIds.has(m.month);
    m.isCarefulCallout = carefulMonthIds.has(m.month);
  });

  // Headline & Full Year Story
  const yearHeadline = `Năm ${viewYear} (${yearText}) — Nhịp ${dvPalace.name} & ${tvPalace.name}: Chủ động nắm bắt vận hội, giữ vững nền tảng`;

  const yearStory = [
    `Bước vào năm ${viewYear} (${yearText}, ${ln.lunarAge} tuổi âm lịch), ngũ hành nạp âm của năm (${ln.yearCC.napAm} · hành ${ln.yearCC.hanh}) tương tác với bản mệnh ${chart.banMenh.napAm} (${chart.banMenh.hanh}) theo thế ${yearNhRel.label.toLowerCase()}. Đây là bối cảnh nền giúp định hình sắc thái tổng thể của cả 12 tháng: ${yearNhRel.score >= 4 ? 'khá thuận nhịp để bạn phát huy năng lực sẵn có và mở rộng ảnh hưởng một cách tự nhiên' : 'khuyến khích sự chủ động rèn luyện bản lĩnh, chọn lọc mục tiêu ưu tiên thay vì dàn trải sức lực'}.`,
    `Trên bàn đồ vận hạn, Đại hạn 10 năm (${ln.activeDaiVan.startAge}–${ln.activeDaiVan.endAge} tuổi) đang đi qua cung ${dvPalace.name} (${dvPalace.canChi}), trong khi Tiểu hạn năm ${viewYear} tọa tại cung ${tvPalace.name} (${tvPalace.canChi}) và Lưu Thái Tuế đáo cung ${ttPalace.name} (${ttPalace.canChi}). Sự giao thoa giữa ba trục cung này cho thấy các chuyển động nổi bật nhất trong năm sẽ xoay quanh chủ đề ${PALACE_META[tvPalace.name].domain.toLowerCase()} kết hợp cùng ${PALACE_META[ttPalace.name].domain.toLowerCase()}.`,
    `Tâm điểm kích hoạt của năm nằm ở bộ Lưu Tứ Hóa thiên can ${ln.yearCC.can}: Lưu Hóa Lộc rót sinh khí vào cung ${ln.luuTuHoa.loc.palace || '—'} (theo sao ${ln.luuTuHoa.loc.target}), Lưu Hóa Quyền tăng sức chủ động tại ${ln.luuTuHoa.quyen.palace || '—'} (${ln.luuTuHoa.quyen.target}), Lưu Hóa Khoa đem lại sáng suốt & quý nhân tại ${ln.luuTuHoa.khoa.palace || '—'} (${ln.luuTuHoa.khoa.target}), còn Lưu Hóa Kỵ tại ${ln.luuTuHoa.ky.palace || '—'} (${ln.luuTuHoa.ky.target}) chỉ rõ khu vực bạn cần đặc biệt thận trọng, làm chậm và minh bạch để biến thử thách thành bước trưởng thành.`,
  ];

  // 4 Deep Yearly Themes (Career, Money, Love, Health)
  const quanPalace = getPalaceByName(chart, 'Quan Lộc');
  const taiPalace = getPalaceByName(chart, 'Tài Bạch');
  const phuPalace = getPalaceByName(chart, 'Phu Thê');
  const tatPalace = getPalaceByName(chart, 'Tật Ách');

  const themes = [
    {
      id: 'career',
      icon: '❖',
      title: `Sự Nghiệp & Công Danh Năm ${viewYear}`,
      body: `Cung Quan Lộc gốc tại ${quanPalace.canChi} (${quanPalace.chinhTinh.map((s) => s.name).join(', ') || 'Vô Chính Diệu'}) phối hợp với Lưu Hóa Quyền tại ${ln.luuTuHoa.quyen.palace || '—'} và Lưu Hóa Khoa tại ${ln.luuTuHoa.khoa.palace || '—'} gợi ý một năm thuận lợi để củng cố uy tín chuyên môn. Những bước tiến rõ nét nhất thường đến vào các tháng vượng khí (Tháng ${strongestMonths.map((m) => m.month).join(', ')} âm lịch) khi bạn chủ động nhận trách nhiệm rõ ràng, trau dồi kỹ năng mới và giữ giao tiếp minh bạch với cấp trên lẫn cộng sự.`,
    },
    {
      id: 'money',
      icon: '◉',
      title: `Tài Chính & Quản Trị Nguồn Lực`,
      body: `Dòng tài khí năm ${viewYear} chịu tác động trực tiếp từ vị trí Lưu Hóa Lộc tại cung ${ln.luuTuHoa.loc.palace || '—'} cùng cấu trúc cung Tài Bạch gốc tại ${taiPalace.canChi}. Chiến lược phù hợp nhất trong năm là ưu tiên nguồn thu bền vững gắn với năng lực cốt lõi, đồng thời rà soát kỹ chi tiêu vào các tháng cần thận trọng (Tháng ${carefulMonths.map((m) => m.month).join(', ')} âm lịch) để bảo toàn thành quả. (Tham khảo văn hóa, không phải khuyến nghị đầu tư tài chính.)`,
    },
    {
      id: 'love',
      icon: '✦',
      title: `Tình Cảm, Gia Đạo & Các Mối Quan Hệ`,
      body: `Cung Phu Thê tại ${phuPalace.canChi} đặt trong nhịp Tiểu hạn ${tvPalace.name} nhấn mạnh vai trò của sự lắng nghe chân thành và nhịp điệu sẻ chia đều đặn. Nếu Lưu Hóa Kỵ (${ln.luuTuHoa.ky.palace || '—'}) chạm vào trục tình cảm hoặc giao tiếp, hãy chọn đối thoại nhẹ nhàng thay vì giữ suy đoán trong lòng; các tháng vượng khí là thời điểm rất đẹp để hâm nóng tình cảm, tổ chức dịp sum họp gia đình hoặc mở rộng vòng bạn bè thiện duyên.`,
    },
    {
      id: 'health',
      icon: '✿',
      title: `Sức Khỏe & Cân Bằng Thân Tâm`,
      body: `Với bản mệnh hành ${chart.banMenh.hanh} đi qua năm hành ${ln.yearCC.hanh} và cung Tật Ách tại ${tatPalace.canChi}, điểm quan trọng nhất trong năm ${viewYear} là duy trì nhịp sinh học ổn định, ngủ đủ giấc và tránh dồn việc quá tải vào Tháng ${carefulMonths.map((m) => m.month).join(' & ')} âm lịch. Việc kết hợp vận động đều đặn, khám sức khỏe định kỳ và dành thời gian nghỉ ngơi tinh thần sẽ giúp bạn giữ trọn năng lượng cho cả năm. (Chỉ mang tính tham khảo lối sống, không thay thế tư vấn y tế.)`,
    },
  ];

  // Lucky Periods & Careful Windows
  const luckyPeriods = [
    {
      label: 'Cửa sổ vàng để khởi sự & tăng tốc',
      monthsText: strongestMonths.map((m) => `Tháng ${m.month} ÂL (cung ${m.palaceName})`).join(' · '),
      note: 'Hội tụ nhiều cát tinh & sao lưu thuận lực — thích hợp triển khai dự án mới, gặp gỡ đối tác, học tập nâng cao hoặc hoàn tất mục tiêu trọng tâm.',
    },
    {
      label: 'Giai đoạn cần đi chậm & kiểm soát rủi ro',
      monthsText: carefulMonths.map((m) => `Tháng ${m.month} ÂL (cung ${m.palaceName})`).join(' · '),
      note: 'Nên ưu tiên củng cố nội lực, kiểm tra kỹ giấy tờ/ngân sách, tránh quyết định nóng vội và chăm sóc sức khỏe kỹ hơn.',
    },
  ];

  return {
    viewYear,
    yearCC: ln.yearCC,
    lunarAge: ln.lunarAge,
    priceVnd: '50.000đ',
    yearHeadline,
    yearStory,
    themes,
    luckyPeriods,
    strongestMonths,
    carefulMonths,
    months,
  };
}

// ===== export-chart.js =====
// Thiên Thư v3.0 — High-DPI PNG Chart Export (Canvas) & Share Link Encoder/Decoder


// Render complete 4x4 Tử Vi chart onto a high-DPI HTML5 Canvas and return dataURL
function renderChartToCanvas(chart, options = {}) {
  const showLuuNien = options.showLuuNien !== false;
  const W = 1600;
  const H = 1860;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Paper cream background (#F7F4ED)
  ctx.fillStyle = '#F7F4ED';
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative outer double border (navy #142238 + champagne gold #C6A66B)
  ctx.strokeStyle = '#142238';
  ctx.lineWidth = 8;
  ctx.strokeRect(24, 24, W - 48, H - 48);

  ctx.strokeStyle = '#C6A66B';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  // Header band
  ctx.fillStyle = '#142238';
  ctx.fillRect(48, 48, W - 96, 108);
  ctx.strokeStyle = '#C6A66B';
  ctx.lineWidth = 2;
  ctx.strokeRect(54, 54, W - 108, 96);

  ctx.fillStyle = '#F7F4ED';
  ctx.font = 'bold 40px "Playfair Display", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('THIÊN THƯ · LÁ SỐ TỬ VI ĐẨU SỐ', W / 2, 102);

  ctx.fillStyle = '#E6D1A3';
  ctx.font = '600 20px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillText(
    `109 Sao Đầy Đủ · Tứ Hóa · Đại Hạn · Tiểu Hạn · Lưu Niên (${chart.luuNien.viewYear})`,
    W / 2,
    136
  );

  // 4x4 Grid geometry
  const gridX = 56;
  const gridY = 176;
  const gridW = W - 112;
  const gridH = H - 270;
  const cellW = gridW / 4;
  const cellH = gridH / 4;

  // Map grid cell coords (col, row) for each Chi
  const coordMap = {
    5: [0, 0], 6: [1, 0], 7: [2, 0], 8: [3, 0],
    4: [0, 1],                       9: [3, 1],
    3: [0, 2],                       10: [3, 2],
    2: [0, 3], 1: [1, 3], 0: [2, 3], 11: [3, 3],
  };

  // Draw outer grid border
  ctx.fillStyle = '#FBF8F2';
  ctx.fillRect(gridX, gridY, gridW, gridH);
  ctx.strokeStyle = '#142238';
  ctx.lineWidth = 3;
  ctx.strokeRect(gridX, gridY, gridW, gridH);

  // Draw each of the 12 palaces
  const ln = chart.luuNien;
  GRID_4X4_POSITIONS.forEach(({ chi }) => {
    const [col, row] = coordMap[chi];
    const x = gridX + col * cellW;
    const y = gridY + row * cellH;
    const palace = chart.palaces[chi];

    // Cell background highlight for Mệnh / active Đại Hạn
    ctx.fillStyle = palace.isMenh
      ? '#F4EAD8'
      : showLuuNien && ln.activeDaiVan.chiIdx === chi
      ? '#F8F2E6'
      : '#FBF8F2';
    ctx.fillRect(x, y, cellW, cellH);

    // Cell border
    ctx.strokeStyle = '#9E7B56';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, cellW, cellH);

    // Palace top bar
    ctx.fillStyle = palace.isMenh ? '#142238' : '#EFE6D8';
    ctx.fillRect(x + 1, y + 1, cellW - 2, 42);

    // Can Chi (left)
    ctx.textAlign = 'left';
    ctx.fillStyle = palace.isMenh ? '#E6D1A3' : '#5E4F44';
    ctx.font = '600 16px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText(palace.canChi, x + 10, y + 27);

    // Palace Name (center)
    ctx.textAlign = 'center';
    ctx.fillStyle = palace.isMenh ? '#F7F4ED' : '#142238';
    ctx.font = 'bold 20px "Playfair Display", Georgia, serif';
    const titleStr = palace.isThan && !palace.isMenh ? `${palace.name} (Thân)` : palace.isMenh && palace.isThan ? `${palace.name} · Thân` : palace.name;
    ctx.fillText(titleStr, x + cellW / 2, y + 28);

    // Đại Hạn age (right)
    ctx.textAlign = 'right';
    ctx.fillStyle = palace.isMenh ? '#F7F4ED' : '#8E6B2E';
    ctx.font = 'bold 16px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText(`${palace.daiVan.startAge}–${palace.daiVan.endAge}`, x + cellW - 10, y + 27);

    // Chính Tinh (centered bold navy)
    let curY = y + 66;
    ctx.textAlign = 'center';
    if (palace.chinhTinh.length === 0) {
      ctx.fillStyle = '#8A7A6A';
      ctx.font = 'italic 16px "Be Vietnam Pro", system-ui, sans-serif';
      ctx.fillText('Vô Chính Diệu', x + cellW / 2, curY);
      curY += 24;
    } else {
      palace.chinhTinh.forEach((s) => {
        ctx.fillStyle = '#142238';
        ctx.font = 'bold 20px "Be Vietnam Pro", system-ui, sans-serif';
        ctx.fillText(`${s.name} (${s.brightness})`, x + cellW / 2, curY);
        curY += 25;
      });
    }

    // Divider line
    ctx.strokeStyle = 'rgba(201,168,106,0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 12, curY - 10);
    ctx.lineTo(x + cellW - 12, curY - 10);
    ctx.stroke();

    // Phụ Tinh in 2 columns
    const leftCol = [];
    const rightCol = [];
    palace.phuTinh.forEach((s) => {
      if (s.polarity === 'hung') rightCol.push(s);
      else leftCol.push(s);
    });
    while (leftCol.length > rightCol.length + 2) {
      rightCol.push(leftCol.pop());
    }

    const starStartY = curY + 8;
    const lineH = 19;
    const maxRows = 13;

    ctx.textAlign = 'left';
    leftCol.slice(0, maxRows).forEach((s, idx) => {
      const sy = starStartY + idx * lineH;
      if (s.group === 'Tứ Hóa') {
        ctx.fillStyle = '#8E6B2E';
        ctx.font = 'bold 14.5px "Be Vietnam Pro", system-ui, sans-serif';
      } else if (s.group === 'Lục Cát' || s.name === 'Lộc Tồn' || s.name === 'Thiên Mã') {
        ctx.fillStyle = '#1E5B3A';
        ctx.font = '600 14.5px "Be Vietnam Pro", system-ui, sans-serif';
      } else {
        ctx.fillStyle = '#2D241E';
        ctx.font = '14px "Be Vietnam Pro", system-ui, sans-serif';
      }
      ctx.fillText(s.name, x + 10, sy);
    });

    ctx.textAlign = 'right';
    rightCol.slice(0, maxRows).forEach((s, idx) => {
      const sy = starStartY + idx * lineH;
      if (s.group === 'Tứ Hóa') {
        ctx.fillStyle = '#9B1C1C';
        ctx.font = 'bold 14.5px "Be Vietnam Pro", system-ui, sans-serif';
      } else if (s.group === 'Lục Sát') {
        ctx.fillStyle = '#9B1C1C';
        ctx.font = '600 14.5px "Be Vietnam Pro", system-ui, sans-serif';
      } else if (s.polarity === 'hung') {
        ctx.fillStyle = '#7C2D2D';
        ctx.font = '14px "Be Vietnam Pro", system-ui, sans-serif';
      } else {
        ctx.fillStyle = '#3A3028';
        ctx.font = '14px "Be Vietnam Pro", system-ui, sans-serif';
      }
      ctx.fillText(s.name, x + cellW - 10, sy);
    });

    // Bottom badges: Tuần / Triệt & Active Lưu Niên / Transiting stars
    const badges = [];
    if (palace.tuan) badges.push({ text: 'TUẦN', bg: '#2C3E50', fg: '#FFF' });
    if (palace.triet) badges.push({ text: 'TRIỆT', bg: '#142238', fg: '#FFF' });
    if (showLuuNien) {
      if (ln.activeDaiVan.chiIdx === chi) badges.push({ text: 'ĐẠI HẠN', bg: '#C6A66B', fg: '#231A16' });
      if (ln.tieuVanChi === chi) badges.push({ text: 'TIỂU HẠN', bg: '#7B5421', fg: '#FFF' });
      if (ln.luuThaiTueChi === chi) badges.push({ text: 'L.TUẾ', bg: '#4A5568', fg: '#FFF' });
      if (ln.luuNguyetChi === chi) badges.push({ text: `TH.${ln.viewMonth}`, bg: '#1F5C3A', fg: '#FFF' });
    }

    if (showLuuNien && ln.starsByChi[chi]?.length) {
      const luuNames = ln.starsByChi[chi].map((s) => s.name).join(' · ');
      ctx.textAlign = 'left';
      ctx.fillStyle = '#8E6B2E';
      ctx.font = '600 12.5px "Be Vietnam Pro", system-ui, sans-serif';
      ctx.fillText(luuNames.slice(0, 42), x + 10, y + cellH - 32);
    }

    let bx = x + 10;
    const by = y + cellH - 22;
    ctx.font = 'bold 12px "Be Vietnam Pro", system-ui, sans-serif';
    badges.forEach((b) => {
      const tw = ctx.measureText(b.text).width + 12;
      ctx.fillStyle = b.bg;
      ctx.fillRect(bx, by, tw, 17);
      ctx.fillStyle = b.fg;
      ctx.textAlign = 'left';
      ctx.fillText(b.text, bx + 6, by + 13);
      bx += tw + 5;
    });
  });

  // Draw Center Thiên Bàn (2x2 center block)
  const cx = gridX + cellW;
  const cy = gridY + cellH;
  const cw = cellW * 2;
  const ch = cellH * 2;

  ctx.fillStyle = '#F7F1E5';
  ctx.fillRect(cx + 2, cy + 2, cw - 4, ch - 4);
  ctx.strokeStyle = '#C6A66B';
  ctx.lineWidth = 3;
  ctx.strokeRect(cx + 12, cy + 12, cw - 24, ch - 24);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#142238';
  ctx.font = 'bold 34px "Playfair Display", Georgia, serif';
  ctx.fillText(chart.name, cx + cw / 2, cy + 68);

  ctx.fillStyle = '#8E6B2E';
  ctx.font = '600 18.5px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillText(`${chart.amDuongLabel} · ${chart.cuc.name} · ${chart.banMenh.napAm}`, cx + cw / 2, cy + 102);

  // Thin gold divider
  ctx.strokeStyle = '#C6A66B';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx + 60, cy + 122);
  ctx.lineTo(cx + cw - 60, cy + 122);
  ctx.stroke();

  // Structured Facts Table inside Thiên Bàn
  const infoLines = [
    ['Dương lịch:', `${formatDateVN(chart.solar.day, chart.solar.month, chart.solar.year)} · ${chart.hourInfo.label}`],
    ...(chart.solarCorrection
      ? [
          [
            'Giờ MT thật:',
            `${formatClockMinutes(chart.solarCorrection.solarMinutes)} · hiệu chỉnh ${chart.solarCorrection.totalMinutes >= 0 ? '+' : ''}${chart.solarCorrection.totalMinutes}′ so với ${chart.solarCorrection.clockTime} (${chart.solarCorrection.province})`,
          ],
        ]
      : []),
    ['Âm lịch:', `${formatDateVN(chart.lunar.day, chart.lunar.month, chart.lunar.year)}${chart.lunar.leap ? ' (Nhuận)' : ''} · Năm ${chart.pillars.year.text}`],
    ['Tứ Trụ:', `Tháng ${chart.pillars.month.text} · Ngày ${chart.pillars.day.text} · Giờ ${chart.pillars.hour.text}`],
    ['Mệnh / Thân:', `Mệnh tại ${chart.menhChi} · Thân cư ${chart.thanPalaceName} (${chart.thanChi})`],
    ['Khởi Đại hạn:', `Từ ${chart.cuc.number} tuổi (${chart.isThuan ? 'Thuận hành' : 'Nghịch hành'}) · Tuần (${chart.tuanPair.join('–')}) · Triệt (${chart.trietPair.join('–')})`],
    ['Tứ Hóa:', `Lộc: ${chart.tuHoa.loc.target} (${chart.tuHoa.loc.palace}) · Quyền: ${chart.tuHoa.quyen.target} (${chart.tuHoa.quyen.palace})`],
    ['', `Khoa: ${chart.tuHoa.khoa.target} (${chart.tuHoa.khoa.palace}) · Kỵ: ${chart.tuHoa.ky.target} (${chart.tuHoa.ky.palace})`],
    ['Xem Hạn:', `Năm ${ln.viewYear} (${ln.yearCC.text}, ${ln.lunarAge} tuổi âm) · ĐH ${ln.activeDaiVan.palaceName} (${ln.activeDaiVan.startAge}–${ln.activeDaiVan.endAge})`],
    ['Lưu Vận:', `Tiểu hạn: ${ln.tieuVanPalace} · Lưu Tuế: ${ln.luuThaiTuePalace} · Lưu Nguyệt T${ln.viewMonth}: ${ln.luuNguyetPalace}`],
    ['Tổng số sao:', `${chart.totalStars} sao (14 Chính tinh + 95 Phụ tinh) + 13 Lưu tinh`],
  ];

  let iy = cy + 164;
  infoLines.forEach(([label, val]) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#142238';
    ctx.font = 'bold 16.5px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText(label, cx + 40, iy);

    ctx.fillStyle = '#231A16';
    ctx.font = '16.5px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText(val, cx + 170, iy);
    iy += 37;
  });

  // Seal stamp in bottom-right of Thiên Bàn
  ctx.strokeStyle = '#142238';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(cx + cw - 135, cy + ch - 115, 95, 76);
  ctx.fillStyle = '#142238';
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px "Playfair Display", Georgia, serif';
  ctx.fillText('THIÊN', cx + cw - 87, cy + ch - 82);
  ctx.fillText('THƯ', cx + cw - 87, cy + ch - 54);

  // Footer disclaimer strip
  ctx.fillStyle = '#142238';
  ctx.textAlign = 'center';
  ctx.font = 'bold 18px "Playfair Display", Georgia, serif';
  ctx.fillText('THIÊN THƯ v3.0 · Ứng dụng Lịch Pháp & Tử Vi Văn Hóa Việt', W / 2, H - 62);

  ctx.fillStyle = '#5E4F44';
  ctx.font = 'italic 15px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillText(DISCLAIMER_SHORT, W / 2, H - 36);

  return canvas;
}

function downloadChartPNG(chart, options = {}) {
  const canvas = renderChartToCanvas(chart, options);
  const dataUrl = canvas.toDataURL('image/png');
  const filename = `thien-thu-la-so-${slugify(chart.name)}-${chart.solar.year}.png`;
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  return { dataUrl, filename };
}

function buildShareUrl(params) {
  const qs = new URLSearchParams();
  if (params.name) qs.set('n', params.name);
  if (params.birthDate) qs.set('d', params.birthDate);
  if (params.calendarType && params.calendarType !== 'solar') qs.set('c', params.calendarType);
  qs.set('h', String(params.hourIdx ?? 4));
  qs.set('g', params.gender || 'nam');
  if (params.birthplace) qs.set('bp', params.birthplace);
  if (params.clockTime) qs.set('ct', params.clockTime);
  if (params.viewYear) qs.set('y', String(params.viewYear));
  if (params.viewMonth) qs.set('m', String(params.viewMonth));
  const base = window.location.origin + window.location.pathname;
  return `${base}#tuvi?${qs.toString()}`;
}

function parseShareParamsFromHash() {
  const hash = window.location.hash || '';
  const idx = hash.indexOf('?');
  if (idx < 0) return null;
  const qs = new URLSearchParams(hash.slice(idx + 1));
  if (!qs.get('d')) return null;
  return {
    name: qs.get('n') || 'Lá số chia sẻ',
    birthDate: qs.get('d'),
    calendarType: qs.get('c') === 'lunar' ? 'lunar' : 'solar',
    hourIdx: Number(qs.get('h') ?? 4),
    birthplace: qs.get('bp') || '',
    clockTime: qs.get('ct') || '',
    gender: qs.get('g') === 'nu' ? 'nu' : 'nam',
    viewYear: Number(qs.get('y')) || new Date().getFullYear(),
    viewMonth: Number(qs.get('m')) || new Date().getMonth() + 1,
  };
}

// ===== ngaytot.js =====
// Thiên Thư v3.0 — Xem Ngày Tốt Scoring Engine
// Transparently separates FACTS (calendar rules & itemized points) from INTERPRETATION (folk advice).

const GOOD_DAY_TASKS = [
  {
    id: 'cuoi_hoi',
    label: 'Cưới hỏi / Ăn hỏi',
    favTruc: ['Thành', 'Định', 'Mãn', 'Khai'],
    avoidTruc: ['Phá', 'Nguy', 'Bế', 'Kiến'],
    adviceGood: 'Ngày có nhiều cát khí lịch pháp truyền thống cho hỷ sự, thuận tiến hành lễ dạm ngõ, ăn hỏi hoặc đón dâu vào các khung giờ Hoàng Đạo.',
    adviceMid: 'Ngày ở mức trung hòa; nếu chọn làm lễ, nên ưu tiên giờ Hoàng Đạo và chú trọng sự chu toàn, ấm cúng giữa hai gia đình.',
    adviceLow: 'Lịch pháp dân gian ghi nhận một số yếu tố kiêng kỵ cho việc hỷ sự; bạn có thể cân nhắc chọn ngày điểm cao hơn trong danh sách.',
  },
  {
    id: 'xay_nha',
    label: 'Khởi công / Xây nhà',
    favTruc: ['Định', 'Thành', 'Khai', 'Chấp'],
    avoidTruc: ['Phá', 'Nguy', 'Kiến', 'Thu'],
    adviceGood: 'Thuận lợi theo phép chọn ngày cổ truyền cho động thổ, khởi công hoặc sửa sang nhà cửa; nên tiến hành vào giờ Hoàng Đạo buổi sáng.',
    adviceMid: 'Có thể triển khai các hạng mục sửa chữa vừa phải; với khởi công lớn nên ưu tiên ngày đạt ngưỡng Tốt.',
    adviceLow: 'Dân gian thường hạn chế động thổ hoặc khởi công lớn vào ngày có Trực xung hay kỵ nhật.',
  },
  {
    id: 'khai_truong',
    label: 'Khai trương / Mở cửa hàng',
    favTruc: ['Khai', 'Thành', 'Mãn', 'Thu'],
    avoidTruc: ['Phá', 'Bế', 'Nguy'],
    adviceGood: 'Rất đẹp theo lịch pháp dân gian để khai trương, ra mắt sản phẩm hoặc mở hàng đầu kỳ — chọn giờ Hoàng Đạo để đón khách thuận lợi.',
    adviceMid: 'Mức lịch pháp khá cân bằng, thích hợp chạy thử nghiệm hoặc mở bán quy mô nhỏ.',
    adviceLow: 'Ngày có yếu tố bất lợi theo Trực hoặc kỵ nhật truyền thống, nên cân nhắc dời lễ khai trương chính sang ngày cát lợi hơn.',
  },
  {
    id: 'xuat_hanh',
    label: 'Xuất hành / Đi xa',
    favTruc: ['Khai', 'Thành', 'Kiến', 'Mãn'],
    avoidTruc: ['Phá', 'Nguy', 'Bế', 'Chấp'],
    adviceGood: 'Thuận lợi cho khởi hành đi công tác, du lịch hoặc chuyển hướng công việc mới; khởi hành trong khung giờ Hoàng Đạo giúp tâm thế vững vàng.',
    adviceMid: 'Ngày bình hòa để di chuyển; chỉ cần chuẩn bị lịch trình chu đáo và xuất phát sớm.',
    adviceLow: 'Ngày có yếu tố xung hoặc kỵ xuất hành theo lịch cổ; nếu bắt buộc di chuyển, hãy cẩn trọng lộ trình và thời gian.',
  },
  {
    id: 'nhap_trach',
    label: 'Nhập trạch / Chuyển nhà',
    favTruc: ['Thành', 'Khai', 'Định', 'Mãn'],
    avoidTruc: ['Phá', 'Nguy', 'Bế', 'Chấp'],
    adviceGood: 'Lịch pháp cát lợi cho việc dọn về nhà mới, mang lại cảm giác yên ấm và khởi đầu ngăn nắp cho gia đình.',
    adviceMid: 'Mức trung hòa — có thể dọn đồ dần và chọn một ngày đẹp hơn để làm lễ nhập trạch gọn gàng.',
    adviceLow: 'Lịch truyền thống khuyên tránh chuyển nhà chính vào ngày có kỵ nhật hoặc xung tuổi gia chủ.',
  },
  {
    id: 'ky_ket',
    label: 'Ký kết / Giao dịch',
    favTruc: ['Thành', 'Khai', 'Định', 'Trừ', 'Thu'],
    avoidTruc: ['Phá', 'Nguy', 'Bế'],
    adviceGood: 'Thuận lợi cho việc ký hợp đồng, chốt thỏa thuận hoặc gặp gỡ đối tác quan trọng; vẫn luôn rà soát kỹ điều khoản thực tế.',
    adviceMid: 'Mức trung hòa — nên tập trung làm rõ mọi chi tiết văn bản và ưu tiên khung giờ Hoàng Đạo.',
    adviceLow: 'Lịch cổ nhắc nhở sự thận trọng cao; tránh vội vàng chốt thỏa thuận lớn khi chưa kiểm tra kỹ.',
  },
  {
    id: 'mua_xe',
    label: 'Mua xe / Tài sản lớn',
    favTruc: ['Thành', 'Khai', 'Thu', 'Mãn'],
    avoidTruc: ['Phá', 'Nguy', 'Bế'],
    adviceGood: 'Khung lịch pháp hài hòa để nhận xe hoặc bàn giao tài sản có giá trị; nên chọn giờ Hoàng Đạo để nhận bàn giao.',
    adviceMid: 'Có thể tiến hành bình thường nếu đã kiểm tra kỹ giấy tờ và chất lượng thực tế.',
    adviceLow: 'Dân gian thường ưu tiên chọn ngày không xung tuổi và không rơi vào kỵ nhật khi nhận tài sản lớn.',
  },
];

// Lục Hợp pairs (chi1 + chi2 === 1 mod 12 or 13): (0,1),(2,11),(3,10),(4,9),(5,8),(6,7)
function isLucHop(a, b) {
  return (a + b) % 12 === 1;
}

// Lục Xung: |a - b| === 6
function isLucXung(a, b) {
  return Math.abs(a - b) === 6;
}

// Tam Hợp: (a - b) % 4 === 0 and a !== b
function isTamHop(a, b) {
  return a !== b && ((a - b) % 4 + 4) % 4 === 0;
}

function scoreSingleDay(dd, mm, yy, personBirthYear, taskId) {
  const info = getFullDayInfo(dd, mm, yy);
  const task = GOOD_DAY_TASKS.find((t) => t.id === taskId) || GOOD_DAY_TASKS[0];
  const personCC = getCanChiYear(personBirthYear);

  let score = 50;
  const rules = [];

  // Rule 1: Ngày Hoàng Đạo / Hắc Đạo
  if (info.hoangDao.isHoangDao) {
    score += 15;
    rules.push({ label: `Ngày Hoàng Đạo (${info.hoangDao.name})`, delta: +15, kind: 'pos' });
  } else {
    score -= 10;
    rules.push({ label: `Ngày Hắc Đạo (${info.hoangDao.name})`, delta: -10, kind: 'neg' });
  }

  // Rule 2: 12 Trực vs Task
  if (task.favTruc.includes(info.truc.name)) {
    score += 18;
    rules.push({ label: `Trực ${info.truc.name} hợp việc ${task.label.split('/')[0].trim()}`, delta: +18, kind: 'pos' });
  } else if (task.avoidTruc.includes(info.truc.name)) {
    score -= 16;
    rules.push({ label: `Trực ${info.truc.name} không hợp việc này`, delta: -16, kind: 'neg' });
  } else {
    score += 4;
    rules.push({ label: `Trực ${info.truc.name} (bình hòa)`, delta: +4, kind: 'neu' });
  }

  // Rule 3: Nhị Thập Bát Tú
  if (info.tu.rating === 'Tốt') {
    score += 9;
    rules.push({ label: `Sao ${info.tu.name} (Cát tú)`, delta: +9, kind: 'pos' });
  } else if (info.tu.rating === 'Xấu') {
    score -= 7;
    rules.push({ label: `Sao ${info.tu.name} (Hung tú)`, delta: -7, kind: 'neg' });
  } else {
    rules.push({ label: `Sao ${info.tu.name} (Bình tú)`, delta: 0, kind: 'neu' });
  }

  // Rule 4: Folk taboo days (Tam Nương, Nguyệt Kỵ, Sát Chủ)
  if (info.taboos.isTamNuong) {
    score -= 15;
    rules.push({ label: `Ngày Tam Nương (mùng ${info.lunar.day} âm)`, delta: -15, kind: 'neg' });
  }
  if (info.taboos.isNguyetKy) {
    score -= 12;
    rules.push({ label: `Ngày Nguyệt Kỵ (mùng ${info.lunar.day} âm)`, delta: -12, kind: 'neg' });
  }
  if (info.taboos.isSatChu) {
    score -= 14;
    rules.push({ label: `Ngày Sát Chủ tháng ${info.lunar.month} âm`, delta: -14, kind: 'neg' });
  }

  // Rule 5: Interaction with person's birth year Chi & Nạp Âm
  const pChi = personCC.chiIdx;
  const dChi = info.dayCC.chiIdx;
  if (isLucXung(pChi, dChi)) {
    score -= 18;
    rules.push({ label: `Ngày ${DIA_CHI[dChi]} Lục Xung tuổi ${personCC.chi}`, delta: -18, kind: 'neg' });
  } else if (isLucHop(pChi, dChi)) {
    score += 10;
    rules.push({ label: `Ngày ${DIA_CHI[dChi]} Lục Hợp tuổi ${personCC.chi}`, delta: +10, kind: 'pos' });
  } else if (isTamHop(pChi, dChi)) {
    score += 8;
    rules.push({ label: `Ngày ${DIA_CHI[dChi]} Tam Hợp tuổi ${personCC.chi}`, delta: +8, kind: 'pos' });
  }

  const nhRel = getNguHanhRelation(personCC.hanh, info.dayCC.hanh);
  if (nhRel.score >= 6) {
    score += 6;
    rules.push({ label: `Nạp âm ngày (${info.dayCC.hanh}) tương sinh bản mệnh (${personCC.hanh})`, delta: +6, kind: 'pos' });
  } else if (nhRel.score <= -6) {
    score -= 6;
    rules.push({ label: `Nạp âm ngày (${info.dayCC.hanh}) tương khắc bản mệnh (${personCC.hanh})`, delta: -6, kind: 'neg' });
  }

  score = Math.max(5, Math.min(99, score));

  let tier, interpretation;
  if (score >= 75) {
    tier = { key: 'great', label: 'Rất thuận lợi' };
    interpretation = task.adviceGood;
  } else if (score >= 60) {
    tier = { key: 'good', label: 'Khá tốt' };
    interpretation = task.adviceGood;
  } else if (score >= 45) {
    tier = { key: 'mid', label: 'Trung hòa' };
    interpretation = task.adviceMid;
  } else {
    tier = { key: 'low', label: 'Nên cân nhắc' };
    interpretation = task.adviceLow;
  }

  return {
    info,
    personCC,
    task,
    score,
    tier,
    rules,
    interpretation,
    hoangDaoHours: info.gioHoangDao.filter((g) => g.isHoangDao),
  };
}

function scoreDateRange(startDateObj, numDays, personBirthYear, taskId) {
  const results = [];
  for (let i = 0; i < numDays; i++) {
    const d = new Date(startDateObj.getFullYear(), startDateObj.getMonth(), startDateObj.getDate() + i);
    results.push(scoreSingleDay(d.getDate(), d.getMonth() + 1, d.getFullYear(), personBirthYear, taskId));
  }
  return results;
}

// ==========================================================================
// DAILY "NÊN / KHÔNG NÊN LÀM GÌ HÔM NAY?" ENGINE
// Practical everyday Vietnamese lookup starting with "Cắt tóc"
// ==========================================================================
// Traditional folk lunar-day haircut guide (days 1..30)
const HAIRCUT_GOOD_LUNAR_DAYS = new Set([3, 4, 8, 10, 11, 13, 14, 15, 19, 22, 23, 26, 27, 29]);
const HAIRCUT_AVOID_LUNAR_DAYS = new Set([1, 2, 7, 12, 16, 18, 21, 25, 28, 30]);

const DAILY_ACTIVITIES = [
  {
    id: 'cat_toc',
    name: 'Cắt tóc',
    question: 'Hôm nay có nên cắt tóc không?',
    icon: '✂',
    aliases: 'cat toc hot toc lam toc uon toc nhuom toc tia toc',
    favTruc: ['Trừ', 'Mãn', 'Định', 'Thành', 'Khai'],
    avoidTruc: ['Phá', 'Nguy', 'Bế'],
    linkedTaskId: null,
    isHaircut: true,
    featured: true,
  },
  {
    id: 'khai_truong',
    name: 'Khai trương / Mở hàng',
    question: 'Hôm nay có nên khai trương, mở hàng không?',
    icon: '🏮',
    aliases: 'khai truong mo hang ban hang mo cua hang ra mat',
    favTruc: ['Khai', 'Thành', 'Mãn', 'Thu'],
    avoidTruc: ['Phá', 'Bế', 'Nguy'],
    linkedTaskId: 'khai_truong',
    featured: true,
  },
  {
    id: 'dong_tho',
    name: 'Động thổ / Xây sửa nhà',
    question: 'Hôm nay có nên động thổ, xây sửa nhà không?',
    icon: '🏗',
    aliases: 'dong tho xay nha sua nha khoi cong lap mong',
    favTruc: ['Định', 'Thành', 'Khai', 'Chấp'],
    avoidTruc: ['Phá', 'Nguy', 'Kiến', 'Bế'],
    linkedTaskId: 'xay_nha',
    featured: true,
  },
  {
    id: 'cuoi_hoi',
    name: 'Cưới hỏi / Ăn hỏi',
    question: 'Hôm nay có nên cưới hỏi, dạm ngõ không?',
    icon: '💍',
    aliases: 'cuoi hoi an hoi dam ngo ket hon dang ky ket hon',
    favTruc: ['Thành', 'Định', 'Mãn', 'Khai'],
    avoidTruc: ['Phá', 'Nguy', 'Bế', 'Kiến'],
    linkedTaskId: 'cuoi_hoi',
    featured: true,
  },
  {
    id: 'xuat_hanh',
    name: 'Xuất hành / Đi xa',
    question: 'Hôm nay có nên xuất hành, đi công tác / du lịch không?',
    icon: '🧭',
    aliases: 'xuat hanh di xa du lich cong tac khoi hanh',
    favTruc: ['Khai', 'Thành', 'Kiến', 'Mãn'],
    avoidTruc: ['Phá', 'Nguy', 'Bế', 'Chấp'],
    linkedTaskId: 'xuat_hanh',
    featured: true,
  },
  {
    id: 'mua_xe',
    name: 'Mua xe / Tài sản lớn',
    question: 'Hôm nay có nên mua xe, nhận bàn giao tài sản lớn không?',
    icon: '🚗',
    aliases: 'mua xe nhan xe o to xe may mua nha tai san lon',
    favTruc: ['Thành', 'Khai', 'Thu', 'Mãn'],
    avoidTruc: ['Phá', 'Nguy', 'Bế'],
    linkedTaskId: 'mua_xe',
    featured: true,
  },
  {
    id: 'ky_hop_dong',
    name: 'Ký hợp đồng / Giao dịch',
    question: 'Hôm nay có nên ký hợp đồng, chốt giao dịch không?',
    icon: '✍',
    aliases: 'ky hop dong giao dich chot deal ky ket thuong thao',
    favTruc: ['Thành', 'Khai', 'Định', 'Trừ', 'Thu'],
    avoidTruc: ['Phá', 'Nguy', 'Bế'],
    linkedTaskId: 'ky_ket',
    featured: true,
  },
  {
    id: 'chuyen_nha',
    name: 'Chuyển nhà / Nhập trạch',
    question: 'Hôm nay có nên chuyển nhà, nhập trạch không?',
    icon: '🏠',
    aliases: 'chuyen nha nhap trach don nha moi ve nha moi',
    favTruc: ['Thành', 'Khai', 'Định', 'Mãn'],
    avoidTruc: ['Phá', 'Nguy', 'Bế', 'Chấp'],
    linkedTaskId: 'nhap_trach',
    featured: true,
  },
  {
    id: 'don_dep',
    name: 'Dọn dẹp / Thanh lọc nhà cửa',
    question: 'Hôm nay có nên dọn dẹp, sắp xếp nhà cửa không?',
    icon: '🧹',
    aliases: 'don dep nha cua quet don bo do cu sap xep phong',
    favTruc: ['Trừ', 'Bình', 'Phá', 'Thu', 'Mãn', 'Thành'],
    avoidTruc: [],
    linkedTaskId: null,
    alwaysFriendly: true,
  },
  {
    id: 'lam_dep',
    name: 'Làm đẹp / Chăm sóc da',
    question: 'Hôm nay có nên đi spa, làm đẹp, chăm sóc bản thân không?',
    icon: '✿',
    aliases: 'lam dep spa cham soc da nail lam mong goi dau',
    favTruc: ['Mãn', 'Trừ', 'Thành', 'Khai', 'Định', 'Bình'],
    avoidTruc: ['Phá', 'Nguy'],
    linkedTaskId: null,
  },
  {
    id: 'hen_ho',
    name: 'Hẹn hò / Gặp gỡ người thân',
    question: 'Hôm nay có nên hẹn hò, gặp gỡ hay tỏ tình không?',
    icon: '✦',
    aliases: 'hen ho to tinh gap mat ban be gia dinh an toi',
    favTruc: ['Mãn', 'Thành', 'Định', 'Khai', 'Bình'],
    avoidTruc: ['Phá', 'Nguy', 'Bế'],
    linkedTaskId: null,
  },
  {
    id: 'tich_luy',
    name: 'Gửi tiết kiệm / Mua vàng',
    question: 'Hôm nay có nên gửi tiết kiệm, mua vàng tích lũy không?',
    icon: '🪙',
    aliases: 'mua vang gui tiet kiem tich luy dau tu ngan hang',
    favTruc: ['Mãn', 'Thu', 'Thành', 'Định', 'Chấp'],
    avoidTruc: ['Phá', 'Nguy'],
    linkedTaskId: 'ky_ket',
  },
  {
    id: 'kham_suc_khoe',
    name: 'Khám sức khỏe định kỳ',
    question: 'Hôm nay có nên đi khám sức khỏe, chăm sóc thể chất không?',
    icon: '🩺',
    aliases: 'kham suc khoe kham benh chua benh nha khoa',
    favTruc: ['Trừ', 'Bình', 'Thành', 'Khai', 'Định', 'Phá'],
    avoidTruc: [],
    linkedTaskId: null,
    alwaysFriendly: true,
  },
  {
    id: 'di_chua',
    name: 'Đi chùa / Cầu an / Thắp hương',
    question: 'Hôm nay có nên đi chùa, lễ Phật hay cầu an không?',
    icon: '🪷',
    aliases: 'di chua le phat cau an thap huong cung gia tien',
    favTruc: ['Thành', 'Định', 'Mãn', 'Khai', 'Bình', 'Trừ', 'Nguy'],
    avoidTruc: [],
    linkedTaskId: null,
    alwaysFriendly: true,
  },
];

function evaluateDailyActivities(dayInfo) {
  const hdHours = dayInfo.gioHoangDao.filter((g) => g.isHoangDao);
  const daytimeHd = hdHours.filter((g) => g.idx >= 2 && g.idx <= 10); // 03:00 - 21:00 practical hours
  const bestHoursText = (daytimeHd.length ? daytimeHd : hdHours)
    .slice(0, 3)
    .map((g) => `Giờ ${g.chi} (${g.range.replace(' – ', '–')})`)
    .join(', ');

  const lunarDay = dayInfo.lunar.day;
  const isHD = dayInfo.hoangDao.isHoangDao;
  const trucName = dayInfo.truc.name;
  const tuRating = dayInfo.tu.rating;
  const hasMajorTaboo = dayInfo.taboos.isTamNuong || dayInfo.taboos.isNguyetKy || dayInfo.taboos.isSatChu;
  const tabooLabel = dayInfo.taboos.isTamNuong
    ? `ngày Tam Nương (mùng ${lunarDay} ÂL)`
    : dayInfo.taboos.isNguyetKy
    ? `ngày Nguyệt Kỵ (mùng ${lunarDay} ÂL)`
    : dayInfo.taboos.isSatChu
    ? `ngày Sát Chủ tháng ${dayInfo.lunar.month} ÂL`
    : '';

  return DAILY_ACTIVITIES.map((act) => {
    let score = 50;
    const reasons = [];

    if (act.isHaircut) {
      if (HAIRCUT_GOOD_LUNAR_DAYS.has(lunarDay)) {
        score += 24;
        reasons.push(`mùng ${lunarDay} âm lịch thuộc nhóm ngày đẹp cắt tóc theo lịch dân gian`);
      } else if (HAIRCUT_AVOID_LUNAR_DAYS.has(lunarDay)) {
        score -= 22;
        reasons.push(
          lunarDay === 1
            ? 'mùng 1 đầu tháng âm lịch dân gian thường kiêng cắt tóc'
            : `ngày ${lunarDay} âm lịch dân gian thường hạn chế cắt tóc`
        );
      } else {
        score += 4;
        reasons.push(`ngày ${lunarDay} âm lịch bình hòa cho việc cắt tóc`);
      }
    }

    if (act.alwaysFriendly) {
      score += 22;
    }

    if (isHD) {
      score += 14;
      reasons.push(`ngày Hoàng Đạo (${dayInfo.hoangDao.name})`);
    } else {
      score -= act.alwaysFriendly ? 2 : 10;
      if (!act.alwaysFriendly) reasons.push(`ngày Hắc Đạo (${dayInfo.hoangDao.name})`);
    }

    if (act.favTruc.includes(trucName)) {
      score += 14;
      reasons.push(`Trực ${trucName} thuận lợi`);
    } else if (act.avoidTruc.includes(trucName)) {
      score -= 18;
      reasons.push(`Trực ${trucName} không hợp việc này`);
    }

    if (tuRating === 'Tốt') score += 6;
    else if (tuRating === 'Xấu' && !act.alwaysFriendly) score -= 5;

    // Major folk taboos matter most for milestone activities (not everyday chores/health/temple)
    if (hasMajorTaboo && !act.alwaysFriendly && !act.isHaircut) {
      score -= 18;
      reasons.push(`vướng ${tabooLabel}`);
    } else if (act.isHaircut && lunarDay === 1) {
      score = Math.min(score, 38);
    }

    let verdictKey, verdictLabel, oneLine;
    if (score >= 65) {
      verdictKey = 'yes';
      verdictLabel = 'NÊN LÀM';
      oneLine = `Có — hôm nay khá đẹp (${reasons.slice(0, 2).join(', ')}); nên làm vào ${bestHoursText}.`;
    } else if (score >= 46) {
      verdictKey = 'maybe';
      verdictLabel = 'CÓ THỂ LÀM';
      oneLine = `Bình hòa (${reasons.slice(0, 2).join(', ')}); nếu cần làm hôm nay, ưu tiên khung ${bestHoursText}.`;
    } else {
      verdictKey = 'no';
      verdictLabel = 'NÊN TRÁNH';
      oneLine = `Chưa thuận (${reasons.slice(0, 2).join(', ')}); nếu không gấp nên dời sang ngày Hoàng Đạo đẹp hơn.`;
    }

    // Health checkup disclaimer safety: never advise delaying medical care!
    if (act.id === 'kham_suc_khoe') {
      verdictKey = 'yes';
      verdictLabel = 'NÊN LÀM';
      oneLine = `Có — chăm sóc sức khỏe luôn nên ưu tiên kịp thời; hôm nay ngày ${dayInfo.dayCC.text} (${trucName}), khung giờ thuận tiện: ${bestHoursText}.`;
    }

    return {
      ...act,
      score,
      verdictKey,
      verdictLabel,
      oneLine,
      bestHoursText,
    };
  });
}

// ===== dreams-data.js =====
// Thiên Thư v3.0 — Giải Mã Giấc Mơ (Vietnamese Folk Dream Dictionary — 120+ symbols across 6 themes)

const DREAM_THEMES = [
  { id: 'all', label: 'Tất cả chủ đề' },
  { id: 'dong_vat', label: 'Động vật' },
  { id: 'con_nguoi', label: 'Con người & Gia đình' },
  { id: 'thien_nhien', label: 'Thiên nhiên & Hiện tượng' },
  { id: 'tai_san', label: 'Tài sản & Đồ vật' },
  { id: 'hanh_dong', label: 'Hành động & Cảm giác' },
  { id: 'tam_linh', label: 'Tâm linh & Biểu tượng' },
];

const FOUR_STEP_RECALL = [
  {
    step: 1,
    key: 'image',
    title: '1. Hình ảnh nổi bật',
    prompt: 'Biểu tượng, màu sắc hoặc chi tiết nào xuất hiện rõ nhất trong giấc mơ?',
    hint: 'Ví dụ: con rắn màu vàng, nước trong hay đục, căn nhà cũ của ông bà...',
  },
  {
    step: 2,
    key: 'feeling',
    title: '2. Cảm xúc khi mơ & khi tỉnh',
    prompt: 'Trong mơ bạn cảm thấy bình an, hồi hộp, sợ hãi hay nhẹ nhõm?',
    hint: 'Cùng một hình ảnh (như nước hay bay) mang ý nghĩa phản chiếu khác nhau tùy cảm xúc đi kèm.',
  },
  {
    step: 3,
    key: 'context',
    title: '3. Bối cảnh đời sống gần đây',
    prompt: 'Tuần qua bạn có đang bận tâm chuyện công việc, gia đình hay một quyết định mới?',
    hint: 'Giấc mơ thường xử lý lại những suy tư chưa kịp nói ra ban ngày.',
  },
  {
    step: 4,
    key: 'frequency',
    title: '4. Tần suất xuất hiện',
    prompt: 'Giấc mơ này chỉ thoáng qua một lần hay lặp đi lặp lại nhiều lần?',
    hint: 'Giấc mơ lặp lại thường gợi ý một nhu cầu hoặc nỗi lo cần bạn lắng nghe kỹ hơn.',
  },
];

const DREAMS_DATA = [
  // === ĐỘNG VẬT (24) ===
  { id: 'ran', title: 'Rắn', theme: 'dong_vat', aliases: 'ran luc ran ho mang ran can ran bo vao nha', folk: 'Sổ mơ dân gian xem rắn là biểu tượng chuyển hóa, sức sống và sự cảnh giác. Mơ thấy rắn hiền thường gắn với cơ hội mới; rắn cắn nhắc nhở thận trọng trong lời nói và mối quan hệ xung quanh.', reflect: 'Phản ánh một nỗi lo ẩn giấu hoặc giai đoạn bạn đang lột xác, thay đổi thói quen cũ.' },
  { id: 'rong', title: 'Rồng bay trên trời', theme: 'dong_vat', aliases: 'rong vang rong nuoc', folk: 'Dân gian coi rồng là linh vật cát tường, tượng trưng cho khát vọng lớn, quý nhân phù trợ và bước tiến đáng nhớ trong học hành, công danh.', reflect: 'Cho thấy nội lực và ước mơ vươn xa đang rất mạnh mẽ trong tâm trí bạn.' },
  { id: 'cho', title: 'Chó', theme: 'dong_vat', aliases: 'cho con cho sua cho can cho den cho vang', folk: 'Chó biểu trưng cho lòng trung thành và tình bạn. Thấy chó quấn quýt báo hiệu sự tin cậy từ bạn bè; chó sủa hoặc rượt nhắc chú ý giữ hòa khí khi bất đồng.', reflect: 'Liên quan đến cảm giác an toàn, sự bảo vệ và những người bạn thật lòng bên cạnh.' },
  { id: 'meo', title: 'Mèo', theme: 'dong_vat', aliases: 'meo con meo den meo trang meo keu', folk: 'Mèo trong dân gian gắn với sự linh hoạt, trực giác và đôi khi là sự dè chừng. Mèo hiền lành gợi nét duyên mềm mại; mèo cào nhắc nên tỉnh táo trước lời nói thiếu chân thành.', reflect: 'Khơi gợi nhu cầu tự do, chăm sóc bản thân và tin vào cảm nhận tinh tế của chính mình.' },
  { id: 'ca', title: 'Cá bơi dưới nước', theme: 'dong_vat', aliases: 'ca chep ca vang bat ca ca nhay', folk: 'Cá trong văn hóa Á Đông gắn với sự sung túc ("niên niên hữu dư"). Mơ thấy cá bơi trong nước trong là điềm hanh thông, thuận lợi về việc làm ăn và gia đạo.', reflect: 'Gợi mở dòng chảy cảm xúc dồi dào và những ý tưởng sáng tạo đang nảy nở.' },
  { id: 'chim', title: 'Chim bay / Chim đậu', theme: 'dong_vat', aliases: 'chim en chim bo cau chim hot long chim', folk: 'Chim bay cao báo tin vui từ phương xa, sự tự do và tinh thần nhẹ nhõm; chim làm tổ trong nhà được xem là tín hiệu ấm cúng cho gia đình.', reflect: 'Thể hiện mong muốn thoát khỏi gò bó và mở rộng tầm nhìn cuộc sống.' },
  { id: 'ho', title: 'Hổ / Cọp', theme: 'dong_vat', aliases: 'ho gam ho duoi bach ho', folk: 'Hổ tượng trưng cho uy quyền và thử thách lớn. Thấy hổ điềm tĩnh gợi bản lĩnh vững vàng; bị hổ rượt nhắc nhở bạn đang đối mặt áp lực cần bình tâm tháo gỡ.', reflect: 'Đại diện cho sức mạnh nội tại hoặc một thử thách đòi hỏi lòng can đảm.' },
  { id: 'trau', title: 'Trâu', theme: 'dong_vat', aliases: 'trau vang trau cay bo', folk: 'Trâu là biểu tượng của sự cần cù, điền sản và thành quả bền bỉ. Dân gian cho rằng mơ thấy trâu khỏe mạnh báo hiệu công sức lâu nay dần được đền đáp.', reflect: 'Nhắc nhở giá trị của sự kiên nhẫn và nhịp sống vững chãi.' },
  { id: 'ngua', title: 'Ngựa phi', theme: 'dong_vat', aliases: 'ngua trang ngua chay cuoi ngua', folk: 'Ngựa ("mã đáo thành công") gắn với chuyến đi xa, tin tức nhanh và bước chuyển tích cực trong sự nghiệp.', reflect: 'Phản ánh nguồn năng lượng dồi dào và mong muốn tiến nhanh tới mục tiêu.' },
  { id: 'buom', title: 'Bướm', theme: 'dong_vat', aliases: 'buom vang buom trang buom bay', folk: 'Bướm biểu trưng cho sự đổi mới nhẹ nhàng, nét duyên tình cảm và niềm vui nhỏ bất ngờ trong ngày.', reflect: 'Cho thấy bạn đang bước qua một giai đoạn chuyển mình tinh tế.' },
  { id: 'ong', title: 'Ong / Tổ ong', theme: 'dong_vat', aliases: 'ong mat ong dot to ong', folk: 'Đàn ong chăm chỉ báo hiệu thành quả từ làm việc nhóm và sự kỷ luật; bị ong đốt nhắc chú ý lời góp ý thẳng thắn nhưng hữu ích.', reflect: 'Gắn với sự bận rộn, tính cộng đồng và phần thưởng của nỗ lực đều đặn.' },
  { id: 'nhen', title: 'Nhện / Mạng nhện', theme: 'dong_vat', aliases: 'con nhen giang to', folk: 'Sổ mơ dân gian xem nhện giăng tơ là dấu hiệu cần kiên nhẫn gỡ từng nút thắt; thấy nhện nhỏ bò xuống đôi khi được coi là có khách hoặc tin từ xa.', reflect: 'Phản ánh cảm giác bị vướng bận trong nhiều việc nhỏ hoặc đang tỉ mỉ xây dựng kế hoạch.' },
  { id: 'chuot', title: 'Chuột', theme: 'dong_vat', aliases: 'chuot chay chuot cong chuot bach', folk: 'Chuột nhắc nhở rà soát lại các khoản chi lặt vặt hoặc những chi tiết nhỏ dễ bị bỏ sót trong công việc.', reflect: 'Thường xuất hiện khi bạn có cảm giác bất an nhẹ về một việc chưa xử lý gọn.' },
  { id: 'ga', title: 'Gà trống / Gà mái', theme: 'dong_vat', aliases: 'ga gay ga con trung ga', folk: 'Gà trống gáy tượng trưng cho khởi đầu mới minh bạch và tin tốt lành; gà mẹ dẫn đàn con gợi sự sum vầy ấm áp.', reflect: 'Lời nhắc bắt đầu ngày mới chủ động và trân trọng sinh hoạt gia đình.' },
  { id: 'rua', title: 'Rùa', theme: 'dong_vat', aliases: 'con rua rua vang ba ba', folk: 'Rùa là linh vật của sự trường thọ, điềm tĩnh và tích lũy chắc chắn. Dân gian xem đây là điềm bình an và tiến chậm mà bền.', reflect: 'Khuyên bạn không cần vội vàng — cứ giữ nhịp đều và bảo vệ ranh giới của mình.' },
  { id: 'voi', title: 'Voi', theme: 'dong_vat', aliases: 'voi trang dan voi', folk: 'Voi tượng trưng cho trí nhớ sâu sắc, sức bền và sự nâng đỡ từ người có kinh nghiệm hoặc gia đình lớn.', reflect: 'Phản ánh tinh thần trách nhiệm cao và sự kiên định của bạn.' },
  { id: 'heo', title: 'Heo / Lợn', theme: 'dong_vat', aliases: 'lon con heo dat', folk: 'Heo trong tranh dân gian Đông Hồ tượng trưng cho no ấm, sung túc và đời sống vật chất đầy đủ.', reflect: 'Gợi cảm giác mong cầu sự ổn định, đủ đầy và thư thái.' },
  { id: 'khi', title: 'Khỉ', theme: 'dong_vat', aliases: 'con khi vuon', folk: 'Khỉ đại diện cho sự lanh lợi, ứng biến nhanh; đôi khi cũng nhắc nhở đừng để sự tò mò làm phân tâm khỏi việc chính.', reflect: 'Cho thấy óc hài hước và nhu cầu đổi gió trong cuộc sống thường nhật.' },
  { id: 'ech', title: 'Ếch / Nhái', theme: 'dong_vat', aliases: 'ech keu coc', folk: 'Tiếng ếch gắn với mưa thuận gió hòa và bước nhảy vọt nhỏ; dân gian hay liên tưởng tới sự thay đổi môi trường tích cực.', reflect: 'Phản ánh tiềm năng chưa khai phá hết hoặc nhu cầu bứt ra khỏi vùng quen thuộc.' },
  { id: 'kien', title: 'Kiến', theme: 'dong_vat', aliases: 'dan kien kien can', folk: 'Đàn kiến tha mồi nhắc nhở tích tiểu thành đại — những việc nhỏ làm đều đặn hôm nay sẽ tạo nền tảng vững ngày mai.', reflect: 'Đôi khi biểu thị cảm giác có quá nhiều đầu việc vụn vặt cần sắp xếp lại.' },

  // === CON NGƯỜI & GIA ĐÌNH (22) ===
  { id: 'rung-rang', title: 'Rụng răng', theme: 'con_nguoi', aliases: 'gay rang nho rang rang lung lay sau rang', folk: 'Giấc mơ rất phổ biến trong dân gian; thường gắn với tâm lý lo lắng cho sức khỏe người thân hoặc sự chuyển giao từ giai đoạn cũ sang giai đoạn mới.', reflect: 'Tâm lý học giấc mơ thường liên hệ rụng răng với áp lực giao tiếp, nỗi lo mất kiểm soát hoặc sự trưởng thành.' },
  { id: 'nguoi-da-khuat', title: 'Người thân đã khuất', theme: 'con_nguoi', aliases: 'ong ba cha me da mat nguoi chet ve tham', folk: 'Trong văn hóa Việt, mơ thấy người thân quá cố cười hiền hoặc trò chuyện được xem là sự tưởng nhớ sâu nặng và lời nhắn giữ gìn hòa thuận gia đình.', reflect: 'Thể hiện tình cảm gắn bó, nỗi nhớ thương hoặc lời nhắc về những giá trị gia đình bạn trân quý.' },
  { id: 'em-be', title: 'Em bé / Trẻ sơ sinh', theme: 'con_nguoi', aliases: 'be trai be gai be khoc be cuoi om em be', folk: 'Em bé tượng trưng cho mầm non mới, dự án mới hoặc niềm vui trong sáng sắp gõ cửa gia đình.', reflect: 'Đại diện cho phần hồn nhiên bên trong bạn hoặc một khởi đầu cần được nâng niu.' },
  { id: 'mang-thai', title: 'Mang thai / Có bầu', theme: 'con_nguoi', aliases: 'co bau sinh con de con', folk: 'Dân gian xem mơ mang thai là hình ảnh của sự ấp ủ thành quả — một kế hoạch hoặc ước nguyện đang dần chín muồi.', reflect: 'Phản ánh quá trình nuôi dưỡng một ý tưởng lớn hoặc bước ngoặt mới trong đời sống.' },
  { id: 'dam-cuoi', title: 'Đám cưới', theme: 'con_nguoi', aliases: 'ket hon co dau chu re ao cuoi', folk: 'Đám cưới tượng trưng cho sự gắn kết, cam kết lâu dài và bước sang chương mới của mối quan hệ hoặc hợp tác công việc.', reflect: 'Thể hiện mong muốn hài hòa, đồng hành hoặc đang cân nhắc một cam kết quan trọng.' },
  { id: 'nguoi-yeu-cu', title: 'Người yêu cũ', theme: 'con_nguoi', aliases: 'ny cu ban trai cu ban gai cu gap lai', folk: 'Sổ mơ dân gian cho rằng mơ gặp người cũ không nhất thiết là quay lại, mà là dịp nhìn lại bài học cũ để trân trọng hiện tại hơn.', reflect: 'Tâm trí đang so sánh một cảm xúc hiện tại với ký ức quen thuộc trước đây.' },
  { id: 'ban-cu', title: 'Bạn cũ / Thầy cô cũ', theme: 'con_nguoi', aliases: 'ban hoc cu truong cu thay giao co giao', folk: 'Báo hiệu có thể sắp nhận tin từ người quen cũ hoặc gợi nhớ một kỹ năng, kỷ niệm đẹp thời đi học.', reflect: 'Cho thấy bạn đang nhớ sự vô tư xưa cũ hoặc cần kết nối lại với người hiểu mình.' },
  { id: 'cat-toc', title: 'Cắt tóc / Rụng tóc', theme: 'con_nguoi', aliases: 'toc dai toc bac goi dau chai toc', folk: 'Cắt tóc trong dân gian mang ý nghĩa làm mới diện mạo, bỏ bớt muộn phiền cũ để bước sang chu kỳ nhẹ nhàng hơn.', reflect: 'Biểu thị mong muốn thay đổi hình ảnh bản thân hoặc giải tỏa căng thẳng.' },
  { id: 'cai-nhau', title: 'Cãi nhau / Tranh luận', theme: 'con_nguoi', aliases: 'xung dot gian hon to tieng', folk: 'Dân gian có câu "sinh dữ tử lành" hoặc mơ ngược: mơ tranh cãi đôi khi nhắc bạn nói rõ cảm xúc thay vì giữ bực bội trong lòng.', reflect: 'Phản ánh những suy nghĩ chưa được diễn đạt thẳng thắn trong đời thực.' },
  { id: 'khoc', title: 'Khóc trong mơ', theme: 'con_nguoi', aliases: 'nuoc mat khoc nuc no', folk: 'Sổ mơ truyền thống xem khóc trong mơ là sự giải tỏa uất ức, sau đó tinh thần thường nhẹ nhõm và đón tin vui bình an.', reflect: 'Cơ chế tự xả áp lực cảm xúc rất lành mạnh của tâm trí khi bạn đã gồng mình quá lâu.' },
  { id: 'cuoi', title: 'Cười vui vẻ', theme: 'con_nguoi', aliases: 'tieng cuoi vui mung', folk: 'Cười sảng khoái báo hiệu tinh thần lạc quan, không khí hòa thuận; nếu cười gượng nhắc bạn đừng cố che giấu sự mệt mỏi.', reflect: 'Phản chiếu nhu cầu niềm vui giản dị và sự kết nối chân thành.' },
  { id: 'bo-me', title: 'Cha mẹ', theme: 'con_nguoi', aliases: 'bo me ba ma phu huynh', folk: 'Mơ thấy cha mẹ khỏe mạnh, vui vẻ là điềm an yên; đồng thời nhắc nhở dành thời gian hỏi thăm, quan tâm đấng sinh thành.', reflect: 'Gắn với cảm giác tìm điểm tựa, lời khuyên hoặc trách nhiệm gia đình.' },
  { id: 'nguoi-la', title: 'Người lạ mặt', theme: 'con_nguoi', aliases: 'khach la nguoi quen mat', folk: 'Người lạ thân thiện báo hiệu mối giao duyên mới hoặc cơ hội hợp tác bất ngờ sắp đến.', reflect: 'Thường đại diện cho một khía cạnh mới mẻ trong chính tính cách của bạn.' },
  { id: 'dam-tang', title: 'Đám tang / Đưa tiễn', theme: 'con_nguoi', aliases: 'dam ma tang le quan tai', folk: 'Theo quan niệm dân gian Á Đông, mơ thấy đám tang thường mang ý nghĩa khép lại điều cũ kỹ để mở ra giai đoạn mới hanh thông hơn.', reflect: 'Tượng trưng cho sự buông bỏ một thói quen, giai đoạn hay nỗi lo đã qua.' },
  { id: 'an-tiec', title: 'Ăn tiệc / Sum họp', theme: 'con_nguoi', aliases: 'bua com gia dinh co ban tiec tung', folk: 'Bữa cơm đông đủ ấm áp tượng trưng cho sự đoàn kết, tin mừng và mối quan hệ xã hội hài hòa.', reflect: 'Thể hiện mong muốn chia sẻ niềm vui và được lắng nghe giữa mọi người.' },
  { id: 'benh-vien', title: 'Bệnh viện / Bác sĩ', theme: 'con_nguoi', aliases: 'kham benh thuoc men om dau', folk: 'Nhắc nhở chăm sóc nhịp sinh hoạt, nghỉ ngơi đủ giấc và quan tâm hơn đến sức khỏe bản thân cũng như gia đình.', reflect: 'Tâm trí đang phát tín hiệu cần phục hồi năng lượng sau chuỗi ngày căng thẳng.' },
  { id: 'con-gai-con-trai', title: 'Ôm ấp / Nắm tay', theme: 'con_nguoi', aliases: 'hon om nguoi thuong', folk: 'Tượng trưng cho sự hòa hợp, thấu hiểu và gắn bó tình cảm bền chặt.', reflect: 'Phản ánh nhu cầu được yêu thương, vỗ về và cảm giác an toàn cảm xúc.' },
  { id: 'tre-lac', title: 'Tìm người thân', theme: 'con_nguoi', aliases: 'di tim nguoi lac mat', folk: 'Gợi ý bạn đang mong muốn kết nối lại với một giá trị quan trọng hoặc người từng nâng đỡ mình.', reflect: 'Cho thấy cảm giác cần định hướng lại ưu tiên giữa cuộc sống bận rộn.' },

  // === THIÊN NHIÊN & HIỆN TƯỢNG (20) ===
  { id: 'nuoc-lu', title: 'Nước lũ / Nước dâng', theme: 'thien_nhien', aliases: 'lut loi song nuoc ngap lut nuoc chay', folk: 'Nước trong văn hóa dân gian gắn với tài lộc và cảm xúc ("thủy quản tài"). Nước trong chảy êm là điềm thuận; nước đục chảy xiết nhắc giữ bình tĩnh trước biến động.', reflect: 'Phản ánh cảm xúc đang dâng trào mạnh mẽ và cần tìm cách giải tỏa điều độ.' },
  { id: 'bien', title: 'Biển cả / Sóng biển', theme: 'thien_nhien', aliases: 'dai duong bai bien song lon', folk: 'Biển yên ả tượng trưng cho tâm thế rộng mở, tầm nhìn xa; sóng lớn nhắc bạn chuẩn bị kỹ trước thử thách mới.', reflect: 'Đại diện cho chiều sâu nội tâm và khát vọng tự do.' },
  { id: 'lua', title: 'Lửa / Đám cháy', theme: 'thien_nhien', aliases: 'chay nha ngon lua bep lua', folk: 'Lửa ấm trong bếp biểu trưng cho gia đạo hưng thịnh, nhiệt huyết dâng cao; đám cháy lớn nhắc kiềm chế nóng nảy và chú ý an toàn sinh hoạt.', reflect: 'Biểu tượng của đam mê, năng lượng mạnh hoặc sự bức bối cần hóa giải.' },
  { id: 'mua', title: 'Mưa rơi', theme: 'thien_nhien', aliases: 'mua rao mua phun tam mua', folk: 'Mưa mát lành được coi là điềm gột rửa mệt mỏi, mang lại sự tươi mới và thuận lợi cho công việc.', reflect: 'Gắn với cảm giác thanh lọc tâm trí, bỏ lại nỗi buồn cũ.' },
  { id: 'bao', title: 'Bão gió / Gió lớn', theme: 'thien_nhien', aliases: 'gio bao loc xoay mua bao', folk: 'Báo hiệu giai đoạn có nhiều thay đổi nhanh; nếu bạn trú ẩn an toàn trong mơ, đó là dấu hiệu bạn đủ bản lĩnh vượt qua.', reflect: 'Phản chiếu áp lực từ môi trường ngoài khiến bạn muốn tìm nơi yên ổn.' },
  { id: 'mat-trang', title: 'Mặt trăng sáng', theme: 'thien_nhien', aliases: 'trang tron trang ram anh trang', folk: 'Trăng tròn sáng trong biểu trưng cho sự viên mãn, gia đạo êm ấm và trực giác tinh tường.', reflect: 'Gợi không gian lắng đọng, lãng mạn và sự thấu cảm nhẹ nhàng.' },
  { id: 'mat-troi', title: 'Mặt trời mọc', theme: 'thien_nhien', aliases: 'binh minh anh nang hoang hon', folk: 'Bình minh rực rỡ là điềm cát tường của hy vọng, danh dự sáng rõ và năng lượng khởi đầu mới.', reflect: 'Cho thấy tinh thần lạc quan và sự rõ ràng dần trở lại với bạn.' },
  { id: 'nui', title: 'Núi cao / Leo núi', theme: 'thien_nhien', aliases: 'dinh nui doi nui', folk: 'Núi vững chãi tượng trưng cho chỗ dựa tin cậy và mục tiêu lớn; leo lên đỉnh núi báo hiệu nỗ lực kiên trì sẽ hái quả ngọt.', reflect: 'Thể hiện ý chí chinh phục thử thách từng bước một.' },
  { id: 'rung-cay', title: 'Rừng cây xanh', theme: 'thien_nhien', aliases: 'cay co thu vuon cay la xanh', folk: 'Cây cối xanh tươi là biểu tượng của sức sống, phúc lộc dài lâu và sự phát triển tự nhiên.', reflect: 'Khơi gợi nhu cầu gần gũi thiên nhiên để tái tạo năng lượng.' },
  { id: 'hoa-no', title: 'Hoa nở', theme: 'thien_nhien', aliases: 'hoa sen hoa mai hoa dao hoa hong vuon hoa', folk: 'Hoa nở rực rỡ gắn với tin vui tình cảm, nét duyên và thành quả đẹp mắt trong công việc.', reflect: 'Phản ánh tâm trạng tươi sáng và lòng biết ơn với những điều nhỏ bé.' },
  { id: 'cau-vong', title: 'Cầu vồng', theme: 'thien_nhien', aliases: 'bay sac cau vong sau mua', folk: 'Cầu vồng sau mưa là điềm lành nổi tiếng về sự hòa giải, hy vọng và bước chuyển tươi sáng sau giai đoạn vất vả.', reflect: 'Nhắc rằng khó khăn rồi sẽ qua và mở ra góc nhìn mới.' },
  { id: 'sam-set', title: 'Sấm sét', theme: 'thien_nhien', aliases: 'tia set sam chop', folk: 'Sấm sét tượng trưng cho một nhận thức bất ngờ hoặc tin tức đến nhanh làm thay đổi kế hoạch cũ.', reflect: 'Biểu thị sự bừng tỉnh hoặc một ý tưởng chợt lóe sáng.' },
  { id: 'dong-dat', title: 'Động đất / Rung chuyển', theme: 'thien_nhien', aliases: 'dat rung nut dat', folk: 'Nhắc nhở củng cố nền tảng hiện tại (tài chính, sức khỏe, kế hoạch) trước khi mở rộng thêm.', reflect: 'Phản ánh cảm giác bất định khi một thói quen quen thuộc đang thay đổi.' },
  { id: 'tuyet', title: 'Tuyết rơi', theme: 'thien_nhien', aliases: 'tuyet trang bang gia', folk: 'Tuyết trắng tinh khôi gợi sự thanh tịnh, khởi đầu sạch sẽ và mong muốn gác lại ồn ào.', reflect: 'Đôi khi biểu thị cảm xúc đang tạm khép kín, cần thêm hơi ấm chia sẻ.' },
  { id: 'song-suoi', title: 'Sông suối trong vắt', theme: 'thien_nhien', aliases: 'dong song con suoi bo song', folk: 'Dòng nước trong chảy hiền hòa báo hiệu cuộc sống trôi chảy, công việc thuận buồm xuôi gió.', reflect: 'Tâm trí đang ở trạng thái minh mẫn và cân bằng.' },
  { id: 'trai-cay', title: 'Trái cây chín mọng', theme: 'thien_nhien', aliases: 'qua chin hai qua vuon qua', folk: 'Trái chín trĩu cành là hình ảnh cổ điển của mùa thu hoạch, công sức bỏ ra đến lúc gặt hái thành quả.', reflect: 'Ghi nhận sự trưởng thành và thành tựu bạn đã vun đắp.' },

  // === TÀI SẢN & ĐỒ VẬT (20) ===
  { id: 'vang', title: 'Vàng / Trang sức vàng', theme: 'tai_san', aliases: 'nhat duoc vang nhan vang day chuyen vang bac', folk: 'Vàng tượng trưng cho giá trị bền vững, uy tín và cơ hội đáng quý; sổ mơ dân gian cũng nhắc nhở giữ sự khiêm tốn và quản lý tài sản cẩn thận.', reflect: 'Thể hiện mong muốn ghi nhận giá trị bản thân và sự vững vàng về vật chất.' },
  { id: 'tien', title: 'Tiền bạc / Nhặt tiền', theme: 'tai_san', aliases: 'tien giay dem tien mat tien cho tien', folk: 'Thấy tiền trong mơ gắn với năng lượng trao đổi và giá trị công sức. Nhặt được tiền gợi cơ hội nhỏ bất ngờ; đánh rơi tiền nhắc rà soát kế hoạch chi tiêu.', reflect: 'Phản ánh mối quan tâm về tài chính hoặc cảm giác tự tin vào năng lực tạo giá trị.' },
  { id: 'nha-cua', title: 'Nhà mới / Xây nhà', theme: 'tai_san', aliases: 'ngoi nha nha cu sua nha mua nha', folk: 'Ngôi nhà là biểu tượng của bản thân và tổ ấm. Nhà khang trang, sáng sủa báo hiệu nền tảng ổn định; nhà cần sửa nhắc chăm chút lại nề nếp sinh hoạt.', reflect: 'Phản ánh trạng thái nội tâm và nhu cầu xây dựng không gian sống bình yên.' },
  { id: 'xe-co', title: 'Xe cộ / Ô tô / Xe máy', theme: 'tai_san', aliases: 'o to xe may xe dap mua xe', folk: 'Phương tiện di chuyển đại diện cho hướng đi và tốc độ tiến triển trong sự nghiệp. Xe chạy êm là tín hiệu chủ động và thuận lợi.', reflect: 'Cho thấy mức độ bạn cảm thấy mình đang làm chủ lộ trình cuộc đời.' },
  { id: 'chia-khoa', title: 'Chìa khóa', theme: 'tai_san', aliases: 'o khoa mo cua mat chia khoa', folk: 'Chìa khóa tượng trưng cho lời giải đáp, cơ hội mở cánh cửa mới hoặc bí quyết tháo gỡ vướng mắc lâu nay.', reflect: 'Khơi gợi cảm giác bạn sắp tìm ra cách xử lý hợp lý cho một bài toán khó.' },
  { id: 'guong', title: 'Gương soi', theme: 'tai_san', aliases: 'soi guong guong vo', folk: 'Soi gương trong veo biểu thị sự tự hiểu mình; gương mờ hoặc nứt nhắc buông bỏ định kiến cũ để nhìn nhận bản thân công bằng hơn.', reflect: 'Biểu tượng trực tiếp của sự tự chiêm nghiệm và hình ảnh cá nhân.' },
  { id: 'dong-ho', title: 'Đồng hồ', theme: 'tai_san', aliases: 'dong ho deo tay xem gio', folk: 'Nhắc nhở trân trọng thời gian, sắp xếp lịch trình hợp lý và chú ý những cột mốc sắp tới.', reflect: 'Thường xuất hiện khi bạn có hạn chót quan trọng hoặc đang cân nhắc nhịp sống.' },
  { id: 'quan-ao', title: 'Quần áo mới', theme: 'tai_san', aliases: 'ao dai vay dep thay do', folk: 'Áo mới gọn gàng tượng trưng cho vai trò mới, niềm vui giao tiếp hoặc sự chuẩn bị đón dịp đáng nhớ.', reflect: 'Liên quan đến cách bạn muốn thể hiện mình trước mọi người.' },
  { id: 'sach-vo', title: 'Sách vở / Thư viện', theme: 'tai_san', aliases: 'doc sach but viet giay to', folk: 'Biểu tượng của tri thức, học hỏi và sự sáng suốt trong việc tìm hiểu kỹ thông tin trước khi hành động.', reflect: 'Khơi dậy tinh thần ham học và mong muốn mở mang hiểu biết.' },
  { id: 'nhan', title: 'Chiếc nhẫn', theme: 'tai_san', aliases: 'deo nhan nhan cuoi nhan bac', folk: 'Nhẫn hình tròn tượng trưng cho sự trọn vẹn, lời hứa gắn kết và chữ tín trong tình cảm lẫn hợp tác.', reflect: 'Phản ánh giá trị của sự cam kết và lòng thủy chung.' },
  { id: 'dao-keo', title: 'Dao kéo', theme: 'tai_san', aliases: 'con dao cay keo vat sac', folk: 'Dao kéo nhắc nhở sự dứt khoát khi cần cắt bỏ thói quen không còn phù hợp, đồng thời giữ lời nói mềm mỏng tránh làm tổn thương người khác.', reflect: 'Biểu thị mong muốn phân định rạch ròi một tình huống kéo dài.' },
  { id: 'dien-thoai', title: 'Điện thoại / Tin nhắn', theme: 'tai_san', aliases: 'nghe dien thoai goi dien mat dien thoai', folk: 'Gắn với thông tin liên lạc, tin tức từ người xa hoặc mong muốn kết nối lại với ai đó.', reflect: 'Cho thấy bạn đang chờ đợi một phản hồi quan trọng trong cuộc sống thực.' },
  { id: 'giay-dep', title: 'Giày dép', theme: 'tai_san', aliases: 'doi giay di giay mat dep', folk: 'Giày vừa chân tượng trưng cho vị trí và con đường phù hợp; giày chật nhắc xem lại lựa chọn hiện tại có thực sự thoải mái không.', reflect: 'Gắn với nền tảng di chuyển và sự tự tin trên hành trình cá nhân.' },
  { id: 'cua-so', title: 'Cửa mở / Cửa sổ sáng', theme: 'tai_san', aliases: 'canh cua mo cua cong nha', folk: 'Cánh cửa mở đón nắng báo hiệu cơ hội mới và góc nhìn thoáng đãng hơn cho vấn đề đang băn khoăn.', reflect: 'Biểu thị tâm thế sẵn sàng đón nhận trải nghiệm mới.' },
  { id: 'ban-ghe', title: 'Bàn ghế / Giường ngủ', theme: 'tai_san', aliases: 'cai giuong cai ghe', folk: 'Giường nệm êm ái nhắc nhở cơ thể đang cần nghỉ ngơi thật sự; bàn ghế ngay ngắn tượng trưng cho nề nếp công việc ổn định.', reflect: 'Phản ánh nhu cầu cân bằng giữa lao động và thư giãn.' },
  { id: 'tui-xach', title: 'Túi xách / Ví tiền', theme: 'tai_san', aliases: 'cai vi mat vi balo hanh ly', folk: 'Ví tiền, hành lý đại diện cho nguồn lực và trách nhiệm bạn đang mang theo; sắp xếp gọn hành lý là dấu hiệu sẵn sàng cho chặng mới.', reflect: 'Gợi câu hỏi: có gánh nặng nào bạn có thể đặt xuống cho nhẹ lòng hơn không?' },

  // === HÀNH ĐỘNG & CẢM GIÁC (20) ===
  { id: 'bay', title: 'Bay lên trời', theme: 'hanh_dong', aliases: 'bay luon bay tren may', folk: 'Một trong những giấc mơ đẹp nhất theo sổ mơ dân gian — tượng trưng cho tinh thần thăng hoa, vượt qua rào cản và mở ra tầm nhìn rộng lớn.', reflect: 'Biểu thị cảm giác tự do, tự tin và khát vọng vươn lên.' },
  { id: 'roi-xuong', title: 'Rơi xuống vực / Hụt chân', theme: 'hanh_dong', aliases: 'te nga nga tu tren cao rot xuong', folk: 'Giấc mơ hụt chân rất thường gặp khi cơ thể mệt mỏi; dân gian coi đây là lời nhắc bước đi chậm rãi, kiểm tra kỹ nền tảng trước khi quyết định vội.', reflect: 'Phản ứng sinh lý khi vào giấc ngủ sâu hoặc cảm giác chông chênh trước thay đổi.' },
  { id: 'bi-ruot-duoi', title: 'Bị rượt đuổi', theme: 'hanh_dong', aliases: 'chay tron duoi bat', folk: 'Dân gian xem đây là tín hiệu có một việc bạn đang trì hoãn hoặc né tránh; khi dám quay lại đối diện, áp lực sẽ vơi đi rất nhanh.', reflect: 'Rất phổ biến trong giai đoạn chịu nhiều hạn chót hoặc căng thẳng chưa giải quyết.' },
  { id: 'thi-cu', title: 'Đi thi / Quên bài', theme: 'hanh_dong', aliases: 'lam bai thi di hoc tre kiem tra', folk: 'Tượng trưng cho cảm giác đang tự đánh giá năng lực bản thân trước một cột mốc quan trọng trong công việc hay đời sống.', reflect: 'Xuất hiện nhiều ở người có trách nhiệm cao và luôn mong muốn làm mọi thứ thật chỉn chu.' },
  { id: 'lac-duong', title: 'Lạc đường', theme: 'hanh_dong', aliases: 'khong tim thay loi ra me cung', folk: 'Nhắc bạn tạm dừng lại quan sát bản đồ lớn thay vì cố đi nhanh khi chưa rõ hướng; hỏi ý kiến người có kinh nghiệm sẽ rất hữu ích.', reflect: 'Phản ánh giai đoạn đang đứng trước nhiều ngã rẽ cần thêm thời gian suy nghĩ.' },
  { id: 'boi-loi', title: 'Bơi lội trong nước', theme: 'hanh_dong', aliases: 'boi qua song lan duoi nuoc', folk: 'Bơi nhịp nhàng trong làn nước trong tượng trưng cho khả năng làm chủ cảm xúc và thích nghi khéo léo với hoàn cảnh.', reflect: 'Cho thấy bạn đang tự tin điều hướng cuộc sống của mình.' },
  { id: 'lai-xe', title: 'Lái xe trên đường rộng', theme: 'hanh_dong', aliases: 'cam lai chay xe duong thang', folk: 'Đường rộng thoáng và tay lái vững báo hiệu kế hoạch sắp tới rõ ràng, chủ động và ít trở ngại.', reflect: 'Thể hiện tinh thần làm chủ mục tiêu cá nhân.' },
  { id: 'an-uong', title: 'Ăn uống ngon miệng', theme: 'hanh_dong', aliases: 'an com an banh uong tra', folk: 'Tượng trưng cho sự bồi bổ năng lượng, tinh thần hài lòng và bầu không khí đầm ấm.', reflect: 'Gợi ý bạn đang nuôi dưỡng tốt cả thể chất lẫn tinh thần.' },
  { id: 'trung-so', title: 'Trúng số / Nhận thưởng', theme: 'hanh_dong', aliases: 'trung thuong nhan qua', folk: 'Sổ mơ dân gian xem đây là biểu tượng của niềm hy vọng về bước ngoặt may mắn — đồng thời nhắc giữ sự thực tế, không đặt cược rủi ro.', reflect: 'Thể hiện mong ước được ghi nhận xứng đáng sau nhiều nỗ lực.' },
  { id: 'du-lich', title: 'Đi du lịch / Khám phá', theme: 'hanh_dong', aliases: 'di choi di xa tau hoa may bay', folk: 'Tín hiệu tích cực về sự mở mang tầm mắt, trải nghiệm mới và tinh thần sẵn sàng học hỏi.', reflect: 'Tâm trí đang khao khát đổi mới không gian và nạp lại cảm hứng.' },
  { id: 'don-dep', title: 'Dọn dẹp nhà cửa', theme: 'hanh_dong', aliases: 'quet nha lau don sap xep', folk: 'Biểu tượng rất tốt về việc sắp xếp lại trật tự cuộc sống, buông bỏ những vướng bận cũ để đón điều mới.', reflect: 'Cho thấy bạn đang chủ động lấy lại sự sáng suốt và gọn gàng.' },
  { id: 'nau-an', title: 'Nấu ăn', theme: 'hanh_dong', aliases: 'vao bep nau com lam banh', folk: 'Tượng trưng cho sự chăm chút, sáng tạo từ những nguyên liệu sẵn có và tấm lòng hướng về gia đình.', reflect: 'Phản ánh khả năng kết hợp nhiều kỹ năng để tạo nên thành quả ấm áp.' },
  { id: 'leo-cau-thang', title: 'Leo cầu thang', theme: 'hanh_dong', aliases: 'di len tang bac thang', folk: 'Bước lên từng bậc tượng trưng cho tiến bộ vững chắc trong học tập, nghề nghiệp và nhận thức.', reflect: 'Ghi nhận quá trình tiến bộ từng bước của bạn.' },
  { id: 'hat-ca', title: 'Ca hát / Nghe nhạc', theme: 'hanh_dong', aliases: 'hat nhay mua am nhac', folk: 'Gắn với niềm vui, sự biểu đạt cảm xúc tự nhiên và bầu không khí hòa hợp với mọi người.', reflect: 'Khơi gợi tinh thần nghệ thuật và nhu cầu thả lỏng.' },
  { id: 'trong-cay', title: 'Trồng cây / Tưới hoa', theme: 'hanh_dong', aliases: 'gieo hat lam vuon', folk: 'Gieo hạt hôm nay để gặt mùa sau — điềm lành về sự đầu tư dài hạn cho tri thức, gia đình và sự nghiệp.', reflect: 'Cho thấy bạn có tầm nhìn kiên nhẫn và biết trân trọng quá trình.' },
  { id: 'chay-bo', title: 'Chạy nhanh về phía trước', theme: 'hanh_dong', aliases: 'chay dua vuot len', folk: 'Thể hiện động lực mạnh mẽ và quyết tâm sớm hoàn thành mục tiêu đã đề ra.', reflect: 'Nhắc cân đối giữa tốc độ và sức bền để không bị hụt hơi.' },

  // === TÂM LINH & BIỂU TƯỢNG (18) ===
  { id: 'chua-chien', title: 'Đi chùa / Đền miếu', theme: 'tam_linh', aliases: 'ngoi chua dinh lang le phat', folk: 'Trong văn hóa Việt, mơ đi chùa là biểu tượng của sự bình an nội tâm, hướng thiện và tìm thấy điểm tựa tinh thần thanh tịnh.', reflect: 'Cho thấy bạn đang mong muốn sự tĩnh lặng và sáng suốt giữa bộn bề.' },
  { id: 'phat', title: 'Tượng Phật / Ánh hào quang', theme: 'tam_linh', aliases: 'duc phat quan am bo tat', folk: 'Biểu tượng cát lành của lòng từ bi, trí tuệ và sự che chở tinh thần, nhắc nhở sống nhân hậu và bao dung.', reflect: 'Phản ánh khao khát an yên sâu sắc và niềm tin vào điều thiện.' },
  { id: 'ban-tho', title: 'Bàn thờ gia tiên / Thắp hương', theme: 'tam_linh', aliases: 'thap nhang huong khoi bat huong', folk: 'Nhắc nhở đạo lý uống nước nhớ nguồn, giữ gìn nề nếp ấm cúng và sự gắn kết trong gia tộc.', reflect: 'Thể hiện lòng biết ơn đối với cội nguồn và gia đình.' },
  { id: 'hoa-sen', title: 'Hoa sen trên hồ', theme: 'tam_linh', aliases: 'dam sen sen hong sen trang', folk: 'Hoa sen là biểu tượng cao quý của sự thanh khiết, giữ vững phẩm chất đẹp giữa môi trường nhiều biến động.', reflect: 'Cho thấy bạn đang nuôi dưỡng sự điềm tĩnh và chính trực.' },
  { id: 'anh-sang', title: 'Ánh sáng rực rỡ', theme: 'tam_linh', aliases: 'tia sang den long ngọn den', folk: 'Ánh sáng soi đường là điềm cát tường về sự minh bạch, tìm ra lối đi rõ ràng sau khoảng thời gian phân vân.', reflect: 'Biểu tượng của trí tuệ, hy vọng và sự giác ngộ nhỏ trong đời sống.' },
  { id: 'cau-qua-song', title: 'Đi qua cây cầu', theme: 'tam_linh', aliases: 'cay cau bac qua song', folk: 'Cây cầu là biểu tượng kinh điển của sự chuyển tiếp an toàn từ giai đoạn cũ sang giai đoạn mới.', reflect: 'Bạn đang kết nối quá khứ với tương lai bằng một bước chuyển chín chắn.' },
  { id: 'cay-da', title: 'Cây đa / Cây cổ thụ', theme: 'tam_linh', aliases: 'goc cay bong mat', folk: 'Cây cổ thụ tượng trưng cho cội rễ bền sâu, phúc đức gia đình và bóng mát nâng đỡ nhiều thế hệ.', reflect: 'Gợi cảm giác an tâm, vững vàng và gắn bó với truyền thống.' },
  { id: 'gieng-nuoc', title: 'Giếng nước trong', theme: 'tam_linh', aliases: 'muc nuoc gieng', folk: 'Giếng nước sâu và trong biểu trưng cho nguồn trí tuệ nội tại và sự tích lũy bền bỉ không cạn.', reflect: 'Nhắc bạn lắng nghe chiều sâu suy nghĩ của chính mình.' },
  { id: 'chuong-chua', title: 'Tiếng chuông vang', theme: 'tam_linh', aliases: 'chuong gio tieng trong', folk: 'Tiếng chuông ngân vang tượng trưng cho lời thức tỉnh nhẹ nhàng, xua tan ưu tư và đón tin tức rõ ràng.', reflect: 'Gợi ý khoảnh khắc dừng lại hít thở sâu và sống trọn vẹn với hiện tại.' },
  { id: 'ngoi-sao', title: 'Bầu trời đầy sao', theme: 'tam_linh', aliases: 'sao bang dem sao thien ha', folk: 'Trời sao trong trẻo gắn với ước mơ đẹp, lý tưởng cao xa và niềm tin vào những điều tốt đẹp phía trước.', reflect: 'Khơi gợi cảm hứng sáng tạo và góc nhìn rộng mở hơn trước chuyện nhỏ nhặt.' },
  { id: 'ngoc-quy', title: 'Viên ngọc sáng', theme: 'tam_linh', aliases: 'ngoc bich da quy pha le', folk: 'Ngọc quý tượng trưng cho phẩm giá, tài năng được mài giũa và mối nhân duyên đáng trân trọng.', reflect: 'Nhắc bạn gìn giữ giá trị cốt lõi và sự chân thành của mình.' },
  { id: 'con-duong', title: 'Con đường rợp nắng', theme: 'tam_linh', aliases: 'loi di duong lang con duong dai', folk: 'Con đường rộng rãi, sáng sủa là tín hiệu lạc quan về hành trình phía trước hanh thông và rõ mục tiêu.', reflect: 'Thể hiện sự tự tin vào định hướng bạn đang theo đuổi.' },
];

// ===== tarot-data.js =====
// Thiên Thư v3.0 — Complete 78-Card Tarot Deck (22 Major Arcana + 56 Minor Arcana)
// Upright (Xuôi) and Reversed (Ngược) Vietnamese folk/reflective readings

const MAJOR_ARCANA = [
  ['0', 'The Fool', 'Kẻ Khờ', 'Khởi đầu mới, tự do, lòng tin', 'Cơ hội mở ra hành trình mới với tâm thế cởi mở, sẵn sàng học hỏi và trải nghiệm điều chưa biết.', 'Nhắc nhở cẩn trọng trước quyết định vội vàng; hãy kiểm tra lại kế hoạch thực tế trước khi bước tiếp.'],
  ['I', 'The Magician', 'Nhà Ảo Thuật', 'Năng lực, tập trung, kiến tạo', 'Bạn đang có đủ kỹ năng và nguồn lực cần thiết — sự tập trung hành động sẽ biến ý tưởng thành kết quả.', 'Năng lượng đang bị phân tán hoặc thiếu tự tin; cần xác định rõ một mục tiêu ưu tiên thay vì ôm đồm.'],
  ['II', 'The High Priestess', 'Nữ Tư Tế', 'Trực giác, tĩnh lặng, chiều sâu', 'Hãy lắng nghe trực giác và quan sát kỹ những chi tiết tinh tế chưa bộc lộ hết trước khi vội kết luận.', 'Bạn có thể đang phớt lờ cảm nhận bên trong hoặc để sự ồn ào bên ngoài làm nhiễu sự sáng suốt.'],
  ['III', 'The Empress', 'Nữ Hoàng', 'Nuôi dưỡng, sáng tạo, đủ đầy', 'Giai đoạn thuận lợi để chăm chút tổ ấm, nuôi dưỡng dự án sáng tạo và tận hưởng vẻ đẹp đời thường.', 'Nhắc nhở dành thời gian chăm sóc bản thân nhiều hơn thay vì chỉ lo lắng cho người khác đến kiệt sức.'],
  ['IV', 'The Emperor', 'Hoàng Đế', 'Kỷ luật, nền tảng, trách nhiệm', 'Sự rõ ràng, nguyên tắc và kế hoạch bài bản sẽ giúp bạn củng cố vị thế và bảo vệ thành quả vững chắc.', 'Tránh quá cứng nhắc hay muốn kiểm soát mọi thứ; đôi khi sự linh hoạt lại tạo hiệu quả tốt hơn.'],
  ['V', 'The Hierophant', 'Giáo Hoàng', 'Truyền thống, học hỏi, cố vấn', 'Tìm đến tri thức nền tảng, quy trình chuẩn hoặc lời khuyên từ bậc tiền bối đáng tin cậy sẽ mang lại giá trị lớn.', 'Gợi mở góc nhìn đổi mới: giữ tinh thần tốt đẹp của truyền thống nhưng đừng ngại điều chỉnh cách làm cũ.'],
  ['VI', 'The Lovers', 'Đôi Tình Nhân', 'Hòa hợp, lựa chọn, chân thành', 'Sự đồng điệu trong tình cảm hoặc hợp tác minh bạch; một lựa chọn xuất phát từ giá trị cốt lõi của bạn.', 'Cần đối thoại thẳng thắn để hóa giải lưỡng lự hoặc khôi phục sự cân bằng giữa hai phía.'],
  ['VII', 'The Chariot', 'Cỗ Xe Chiến Thắng', 'Ý chí, tiến bước, làm chủ', 'Tinh thần quyết tâm và khả năng điều phối hài hòa hai mặt đối lập giúp bạn tiến nhanh về đích.', 'Nhịp độ đang hơi gấp hoặc thiếu hướng rõ ràng; tạm chậm lại một nhịp để chỉnh lại tay lái.'],
  ['VIII', 'Strength', 'Sức Mạnh', 'Bền bỉ, dịu dàng, bản lĩnh', 'Sức mạnh đích thực đến từ sự điềm tĩnh, lòng kiên nhẫn và cách thuyết phục mềm mại nhưng kiên định.', 'Tránh tự nghi ngờ bản thân hoặc phản ứng nóng nảy; hãy bồi đắp lại năng lượng tinh thần trước.'],
  ['IX', 'The Hermit', 'Ẩn Sĩ', 'Chiêm nghiệm, trí tuệ, tĩnh tâm', 'Khoảng lặng cần thiết để tự soi chiếu, gạn lọc điều cốt yếu và tìm ra câu trả lời sáng suốt từ bên trong.', 'Đừng thu mình quá lâu đến mức tách biệt; chia sẻ với một người tin cậy sẽ giúp bạn nhẹ lòng hơn.'],
  ['X', 'Wheel of Fortune', 'Bánh Xe Vận Mệnh', 'Chu kỳ, bước ngoặt, thích nghi', 'Vòng quay thời gian mang đến chuyển biến mới; thái độ linh hoạt và sẵn sàng đón nhận sẽ mở ra cơ hội tốt.', 'Giai đoạn tạm chậm để điều chỉnh; chấp nhận điều ngoài tầm kiểm soát và tập trung vào việc bạn làm chủ được.'],
  ['XI', 'Justice', 'Công Lý', 'Cân bằng, minh bạch, công tâm', 'Mọi việc hướng về sự công bằng và rõ ràng; hành xử trung thực, rạch ròi giấy tờ sẽ mang lại kết quả xứng đáng.', 'Cần nhìn nhận lại vấn đề khách quan hơn, tránh thiên vị cảm xúc hoặc trì hoãn việc cần giải quyết sòng phẳng.'],
  ['XII', 'The Hanged Man', 'Người Treo Ngược', 'Góc nhìn mới, kiên nhẫn, buông chấp', 'Tạm dừng để nhìn sự việc từ chiều hướng khác sẽ hé lộ giải pháp tinh tế mà sự vội vàng không thấy được.', 'Tránh do dự mãi không bước ra khỏi thế bế tắc; đã đến lúc chọn một hành động nhỏ để khơi thông.'],
  ['XIII', 'Death', 'Chuyển Hóa', 'Khép lại cũ, tái sinh, đổi mới', 'Một chương cũ tự nhiên khép lại để nhường chỗ cho giai đoạn mới nhẹ nhàng và phù hợp hơn với hiện tại.', 'Sự luyến tiếc thói quen cũ có thể làm chậm bước chuyển mình; hãy nhẹ nhàng buông điều đã hoàn thành vai trò.'],
  ['XIV', 'Temperance', 'Tiết Chế', 'Điều độ, dung hòa, kiên nhẫn', 'Sự kết hợp hài hòa giữa các yếu tố tưởng chừng khác biệt đem lại bình an, hiệu quả bền vững và phục hồi tốt.', 'Nhịp sống hoặc cảm xúc đang hơi lệch cân; điều chỉnh lại giờ giấc, chi tiêu và kỳ vọng cho vừa vặn.'],
  ['XV', 'The Devil', 'Xiềng Xích', 'Thói quen, ràng buộc, nhận diện', 'Nhắc bạn quan sát xem có thói quen, nỗi sợ hay kỳ vọng nào đang âm thầm ràng buộc tự do lựa chọn của mình không.', 'Tín hiệu tích cực của sự tỉnh thức — bạn bắt đầu nhận ra và tháo gỡ được những giới hạn tự đặt ra.'],
  ['XVI', 'The Tower', 'Ngọn Tháp', 'Thức tỉnh, thay đổi đột ngột, sự thật', 'Một thay đổi bất ngờ giúp phá bỏ nền tảng vốn đã lung lay, mở đường cho bạn xây dựng lại vững chắc và chân thật hơn.', 'Tránh cố giữ nguyên hiện trạng khi dấu hiệu cần đổi mới đã rõ; chủ động điều chỉnh sớm sẽ êm ái hơn nhiều.'],
  ['XVII', 'The Star', 'Ngôi Sao', 'Hy vọng, chữa lành, cảm hứng', 'Nguồn năng lượng thanh sáng của niềm tin, sự hồi phục và định hướng lâu dài đầy cảm hứng.', 'Nếu đang thấy nản lòng tạm thời, hãy quay về những niềm vui giản dị để thắp lại ngọn lửa hy vọng.'],
  ['XVIII', 'The Moon', 'Mặt Trăng', 'Tiềm thức, mơ hồ, nhạy cảm', 'Một số thông tin chưa thật rõ ràng; hãy kiên nhẫn kiểm chứng thực tế thay vì để trí tưởng tượng lo âu dẫn dắt.', 'Sương mù dần tan, sự thật bắt đầu sáng tỏ giúp bạn bình tĩnh tháo gỡ hiểu lầm.'],
  ['XIX', 'The Sun', 'Mặt Trời', 'Rạng rỡ, thành công, minh bạch', 'Niềm vui chân thành, kết quả rõ nét và nguồn sinh khí tích cực lan tỏa trong công việc lẫn đời sống.', 'Niềm vui vẫn hiện hữu nhưng có thể đang bị che bởi sự cầu toàn; hãy cho phép mình tận hưởng thành quả hiện tại.'],
  ['XX', 'Judgement', 'Thức Tỉnh', 'Gọi tên sứ mệnh, đổi mới, tha thứ', 'Khoảnh khắc nhìn lại chặng đường đã qua với sự bao dung để bước sang cấp độ trưởng thành mới.', 'Đừng quá khắt khe tự trách lỗi cũ; bài học đã nhận đủ để bạn tự tin bước tiếp.'],
  ['XXI', 'The World', 'Thế Giới', 'Trọn vẹn, hoàn thành, mở rộng', 'Một chu kỳ quan trọng đi đến kết quả viên mãn, mở ra tầm nhìn rộng lớn và hành trình mới đầy hứa hẹn.', 'Chỉ còn vài bước nhỏ cuối cùng để hoàn tất trọn vẹn; hãy kiên nhẫn chốt gọn trước khi chuyển hướng.'],
];

const SUITS = [
  {
    key: 'Wands',
    vn: 'Gậy',
    hanh: 'Hỏa',
    domain: 'đam mê, hành động, sáng tạo và công việc',
    ranks: [
      ['Ace', 'Át', 'Tia lửa ý tưởng mới', 'Khởi nguồn nhiệt huyết và cảm hứng mạnh mẽ cho dự án mới.', 'Ý tưởng hay nhưng cần thêm kế hoạch cụ thể để không tắt giữa chừng.'],
      ['Two', '2', 'Hoạch định tầm nhìn', 'Đứng trước lựa chọn mở rộng tầm nhìn và lập lộ trình dài hơi.', 'Còn e ngại bước ra khỏi vùng quen thuộc; hãy thử từ bước nhỏ.'],
      ['Three', '3', 'Mở rộng chân trời', 'Những nỗ lực ban đầu bắt đầu cho thấy tín hiệu khả quan từ xa.', 'Tiến độ có thể chậm hơn dự kiến chút ít, cần rà soát lại khâu chuẩn bị.'],
      ['Four', '4', 'Ăn mừng cột mốc', 'Khoảnh khắc vui vẻ, ấm cúng bên gia đình hoặc hoàn thành chặng đẹp.', 'Đừng quên trân trọng thành quả nhỏ dù mọi thứ chưa hoàn hảo tuyệt đối.'],
      ['Five', '5', 'Cạnh tranh & cọ xát', 'Nhiều ý kiến khác nhau giúp rèn giũa giải pháp sắc bén hơn nếu lắng nghe.', 'Tránh tranh luận vụn vặt làm hao tổn năng lượng chung.'],
      ['Six', '6', 'Ghi nhận thành quả', 'Uy tín tăng cao, nỗ lực của bạn được tập thể nhìn nhận xứng đáng.', 'Giữ sự khiêm tốn và tiếp tục duy trì chất lượng thay vì chỉ chờ khen ngợi.'],
      ['Seven', '7', 'Giữ vững lập trường', 'Bản lĩnh bảo vệ quan điểm đúng đắn trước áp lực thử thách.', 'Cân nhắc chọn trận đánh đáng sức, không cần phòng thủ quá căng thẳng.'],
      ['Eight', '8', 'Nhịp độ nhanh', 'Tin tức và tiến độ công việc hanh thông, chuyển động nhanh gọn.', 'Kiểm tra kỹ chi tiết kẻo sự vội vàng tạo sai sót không đáng có.'],
      ['Nine', '9', 'Bền chí chặng cuối', 'Kinh nghiệm tích lũy giúp bạn kiên cường vượt qua nốt đoạn dốc cuối.', 'Bạn đã cố gắng rất nhiều — nhớ nghỉ ngơi hợp lý để tránh quá tải.'],
      ['Ten', '10', 'Trách nhiệm nặng vai', 'Gánh nhiều đầu việc gần về đích; cần biết chia sẻ và ủy thác hợp lý.', 'Học cách nói không với việc ngoài ưu tiên để giảm bớt áp lực.'],
      ['Page', 'Tiểu Đồng', 'Tin vui & tò mò', 'Tinh thần ham học hỏi, hào hứng khám phá hướng đi mới.', 'Nhiệt tình rất đáng quý, nhưng hãy kiên trì đi đến cùng một việc.'],
      ['Knight', 'Kỵ Sĩ', 'Xông xáo tiên phong', 'Hành động táo bạo, giàu năng lượng và sẵn sàng bứt phá.', 'Tiết chế sự nóng vội để hành động đi đôi với độ chuẩn xác.'],
      ['Queen', 'Hoàng Hậu', 'Tự tin & ấm áp', 'Phong thái rạng rỡ, độc lập và truyền cảm hứng tích cực cho mọi người.', 'Giữ vững niềm tin vào nét riêng của mình, tránh so sánh với người khác.'],
      ['King', 'Quốc Vương', 'Lãnh đạo tầm nhìn', 'Bản lĩnh dẫn dắt, tầm nhìn xa và khả năng hiện thực hóa mục tiêu lớn.', 'Lắng nghe đội ngũ nhiều hơn để sự quyết đoán đi cùng lòng đồng thuận.'],
    ],
  },
  {
    key: 'Cups',
    vn: 'Cốc',
    hanh: 'Thủy',
    domain: 'cảm xúc, tình thân, trực giác và nghệ thuật',
    ranks: [
      ['Ace', 'Át', 'Dòng chảy tình cảm mới', 'Trái tim rộng mở đón nhận niềm vui, tình cảm chân thành và cảm hứng mới.', 'Chăm sóc thế giới nội tâm trước, đừng vội kìm nén cảm xúc thật.'],
      ['Two', '2', 'Đồng điệu gắn kết', 'Sự thấu hiểu, tôn trọng và hợp tác hài hòa giữa hai con người.', 'Cần trò chuyện chân thành để gỡ bỏ khoảng cách nhỏ đang hình thành.'],
      ['Three', '3', 'Sum vầy tình bạn', 'Niềm vui sẻ chia cùng bạn bè, người thân và cộng đồng đồng điệu.', 'Cân bằng giữa giao lưu bên ngoài và khoảng lặng riêng cho bản thân.'],
      ['Four', '4', 'Tạm lắng chiêm nghiệm', 'Dừng lại nhìn xem đâu là điều thực sự mang lại ý nghĩa thay vì chỉ lặp lại.', 'Mở lòng quan sát cơ hội thiện lành đang ở ngay trước mắt.'],
      ['Five', '5', 'Học từ điều đã qua', 'Cho phép mình buồn một chút nếu cần, nhưng đừng quên những giá trị tốt đẹp vẫn còn.', 'Dấu hiệu bắt đầu nguôi ngoai và hướng ánh nhìn về phía trước.'],
      ['Six', '6', 'Ký ức ấm áp', 'Sự hồn nhiên, lòng biết ơn và những kỷ niệm đẹp nuôi dưỡng tâm hồn.', 'Trân trọng quá khứ nhưng hãy sống trọn vẹn với hiện tại.'],
      ['Seven', '7', 'Nhiều ước mơ lựa chọn', 'Giàu trí tưởng tượng và nhiều phương án hấp dẫn cần chọn lọc kỹ.', 'Rút gọn lại 1–2 lựa chọn thực tế nhất để bắt tay thực hiện.'],
      ['Eight', '8', 'Tìm chiều sâu mới', 'Can đảm rời khỏi điều đã đủ trải nghiệm để tìm giá trị sâu sắc hơn.', 'Cân nhắc xem bạn cần rời đi hay chỉ cần làm mới cách nhìn hiện tại.'],
      ['Nine', '9', 'Hài lòng & biết ơn', 'Cảm giác đủ đầy, tận hưởng thành quả và sự thoải mái trong tâm trí.', 'Tìm niềm vui bền vững từ bên trong thay vì kỳ vọng hoàn hảo bên ngoài.'],
      ['Ten', '10', 'Hạnh phúc gia đạo', 'Sự hòa thuận, bình an và tình cảm gắn bó bền chặt trong gia đình.', 'Chú tâm vun đắp những cuộc trò chuyện nhỏ mỗi ngày để giữ ấm tổ ấm.'],
      ['Page', 'Tiểu Đồng', 'Lời nhắn dịu dàng', 'Sự tinh tế, rung cảm nghệ thuật và tin vui nhẹ nhàng trong tình cảm.', 'Tin vào trực giác trong sáng và diễn đạt cảm xúc bằng lời chân thành.'],
      ['Knight', 'Kỵ Sĩ', 'Lãng mạn & lý tưởng', 'Tâm hồn giàu cảm hứng, khéo léo và theo đuổi điều đẹp đẽ.', 'Giữ thêm chút thực tế để lý tưởng đẹp đi cùng hành động bền bỉ.'],
      ['Queen', 'Hoàng Hậu', 'Thấu cảm sâu sắc', 'Lòng trắc ẩn, sự lắng nghe dịu dàng và trí tuệ cảm xúc chín chắn.', 'Đặt ranh giới cảm xúc lành mạnh để không bị mệt vì hấp thụ nỗi lo của người khác.'],
      ['King', 'Quốc Vương', 'Điềm tĩnh bao dung', 'Làm chủ cảm xúc vững vàng, công tâm và là điểm tựa bình an cho xung quanh.', 'Thể hiện sự quan tâm rõ ràng hơn thay vì giấu hết cảm xúc bên trong.'],
    ],
  },
  {
    key: 'Swords',
    vn: 'Kiếm',
    hanh: 'Kim',
    domain: 'tư duy, giao tiếp, sự rõ ràng và quyết định',
    ranks: [
      ['Ace', 'Át', 'Sáng tỏ tư duy', 'Khoảnh khắc minh mẫn giúp nhìn thấu bản chất vấn đề và quyết định rạch ròi.', 'Thông tin còn rời rạc — hãy ghi chép lại để sắp xếp suy nghĩ gọn gàng.'],
      ['Two', '2', 'Cân nhắc hai phía', 'Đang cân đo giữa hai lựa chọn; giữ tâm tĩnh sẽ giúp thấy điều cốt yếu.', 'Tránh trì hoãn quá lâu vì sợ sai; thu thập thêm dữ kiện để chốt hướng đi.'],
      ['Three', '3', 'Đối diện sự thật', 'Một sự thật thẳng thắn tuy hơi nhói lòng nhưng giúp bạn chữa lành và tỉnh táo.', 'Nỗi buồn cũ đang dần khép miệng, lòng nhẹ nhàng và bao dung hơn.'],
      ['Four', '4', 'Nghỉ ngơi phục hồi', 'Khoảng nghỉ chủ động giúp đầu óc tái tạo sự minh mẫn và bình an.', 'Đừng cố gồng làm tiếp khi đã kiệt sức; giấc ngủ ngon là ưu tiên số một.'],
      ['Five', '5', 'Chọn hòa khí hơn thắng thua', 'Nhắc nhở rằng thắng một cuộc tranh cãi đôi khi làm tổn hao tình cảm đáng quý.', 'Cơ hội giảng hòa, bỏ qua tự ái nhỏ để cùng hướng tới mục tiêu chung.'],
      ['Six', '6', 'Chuyển sang vùng êm', 'Bỏ lại sóng gió phía sau để tiến dần sang giai đoạn bình ổn và sáng rõ hơn.', 'Chấp nhận nhịp chuyển tiếp từ từ, không cần vội xóa hết ký ức ngay lập tức.'],
      ['Seven', '7', 'Chiến lược thông minh', 'Cần sự khéo léo, tư duy độc lập và rà soát kỹ chi tiết trước khi hành động.', 'Đề cao sự minh bạch, thẳng thắn để giữ uy tín bền lâu.'],
      ['Eight', '8', 'Tự tháo gỡ giới hạn', 'Cảm giác bị bó hẹp phần nhiều đến từ nỗi lo trong suy nghĩ — vẫn có lối mở quanh bạn.', 'Dấu hiệu rõ rệt của sự giải thoát khỏi suy nghĩ tiêu cực và tự tin trở lại.'],
      ['Nine', '9', 'Buông bớt lo âu đêm khuya', 'Nỗi lo trong đầu thường lớn hơn thực tế; viết ra giấy hoặc chia sẻ sẽ nhẹ đi rất nhiều.', 'Áp lực tinh thần bắt đầu dịu xuống, đón ánh sáng mới rõ ràng hơn.'],
      ['Ten', '10', 'Chạm đáy để bình minh lên', 'Khép lại hoàn toàn một giai đoạn mệt mỏi; phía trước là bầu trời mới rộng mở.', 'Quá trình hồi phục đang diễn ra tích cực — hãy nhẹ nhàng với chính mình.'],
      ['Page', 'Tiểu Đồng', 'Ham học & quan sát', 'Đầu óc sắc bén, đặt câu hỏi hay và cập nhật thông tin nhanh nhạy.', 'Kiểm chứng nguồn tin kỹ trước khi chia sẻ hoặc vội đánh giá.'],
      ['Knight', 'Kỵ Sĩ', 'Sắc bén quyết liệt', 'Tư duy nhanh, hành động dứt khoát và không ngại đi thẳng vào trọng tâm.', 'Thêm sự lắng nghe mềm mỏng để tốc độ không biến thành hấp tấp.'],
      ['Queen', 'Hoàng Hậu', 'Minh bạch công tâm', 'Kinh nghiệm sâu sắc giúp bạn nhìn rõ bản chất và giao tiếp gãy gọn, tôn trọng.', 'Giữ sự ấm áp song hành cùng tính thẳng thắn trong đối thoại.'],
      ['King', 'Quốc Vương', 'Trí tuệ & chuẩn mực', 'Tư duy chiến lược, khách quan và năng lực xử lý vấn đề phức tạp rất tốt.', 'Tránh quá khắt khe về mặt lý lẽ; kết hợp thấu tình đạt lý sẽ trọn vẹn hơn.'],
    ],
  },
  {
    key: 'Pentacles',
    vn: 'Xu',
    hanh: 'Thổ',
    domain: 'thực tế, nghề nghiệp, tích lũy và sức khỏe',
    ranks: [
      ['Ace', 'Át', 'Hạt giống thịnh vượng', 'Cơ hội thiết thực trong công việc, học kỹ năng mới hoặc xây dựng nền tảng vững.', 'Đừng bỏ qua cơ hội nhỏ nhưng chắc chắn; rà soát kỹ kế hoạch ngân sách.'],
      ['Two', '2', 'Cân bằng đa nhiệm', 'Khéo léo xoay xở giữa nhiều đầu việc nhờ sự linh hoạt và lạc quan.', 'Sắp xếp lại thứ tự ưu tiên để tránh quá tải khi ôm nhiều việc cùng lúc.'],
      ['Three', '3', 'Hợp tác lành nghề', 'Tinh thần làm việc nhóm chuyên nghiệp, học hỏi lẫn nhau tạo nên sản phẩm chất lượng.', 'Trao đổi rõ kỳ vọng và phân công rạch ròi để phối hợp ăn ý hơn.'],
      ['Four', '4', 'Giữ gìn ổn định', 'Thận trọng bảo vệ nguồn lực và kỷ luật tích lũy cho tương lai.', 'Cân bằng giữa tiết kiệm và sự hào phóng hợp lý cho sức khỏe, trải nghiệm.'],
      ['Five', '5', 'Đồng hành vượt khó', 'Giai đoạn cần tiết kiệm và tìm sự hỗ trợ từ cộng đồng, bạn bè quanh mình.', 'Tín hiệu hồi phục dần, tìm thấy giải pháp thực tế để ổn định lại.'],
      ['Six', '6', 'Cho và nhận hài hòa', 'Sự sẻ chia công bằng, giúp đỡ đúng lúc tạo nên vòng tròn thiện duyên bền đẹp.', 'Đảm bảo sự cân đối để việc giúp người khác không khiến bản thân thiệt thòi quá mức.'],
      ['Seven', '7', 'Kiên nhẫn chờ quả chín', 'Đánh giá lại thành quả đã gieo trồng — sự kiên trì đang đi đúng hướng.', 'Điều chỉnh phương pháp nhẹ nhàng thay vì nôn nóng bỏ cuộc sớm.'],
      ['Eight', '8', 'Rèn giũa tay nghề', 'Tận tâm nâng cao chuyên môn, tỉ mỉ từng chi tiết sẽ mang lại uy tín vững chắc.', 'Đừng rơi vào làm việc máy móc; giữ niềm vui học hỏi trong nghề.'],
      ['Nine', '9', 'Tự chủ & thanh nhã', 'Thành quả xứng đáng từ sự kỷ luật giúp bạn tận hưởng sự tự lập bình an.', 'Nhớ ghi nhận công sức của mình và giữ nhịp sống giản dị, chất lượng.'],
      ['Ten', '10', 'Nền tảng lâu dài', 'Giá trị bền vững cho gia đình, truyền thống tốt đẹp và sự ổn định dài hạn.', 'Chú trọng sự đồng thuận trong gia đình khi bàn chuyện tài sản hay kế hoạch lớn.'],
      ['Page', 'Tiểu Đồng', 'Chăm chỉ học nghề', 'Khởi đầu nghiêm túc cho một kỹ năng, chứng chỉ hoặc kế hoạch thực tế.', 'Bắt tay làm từng bước nhỏ thay vì chỉ dừng ở ý định trên giấy.'],
      ['Knight', 'Kỵ Sĩ', 'Chậm mà chắc', 'Đáng tin cậy, kiên trì hoàn tất công việc đến nơi đến chốn với độ chuẩn cao.', 'Thỉnh thoảng đổi mới cách làm để sự ổn định không trở thành lối mòn.'],
      ['Queen', 'Hoàng Hậu', 'Chu toàn ấm áp', 'Khéo léo chăm lo gia đình, quản lý thực tế và tạo không gian sống dễ chịu.', 'Dành cho chính mình sự chăm sóc chu đáo như cách bạn chăm lo người thân.'],
      ['King', 'Quốc Vương', 'Vững chãi & hào sảng', 'Năng lực quản trị nguồn lực chín chắn, uy tín cao và xây dựng giá trị bền lâu.', 'Cân bằng giữa sự nghiệp bận rộn và những khoảnh khắc thư thái bên người thương.'],
    ],
  },
];

const TAROT_DECK = [
  ...MAJOR_ARCANA.map(([num, en, vn, keywords, upright, reversed], idx) => ({
    id: `major_${idx}`,
    arcana: 'Ẩn Chính (Major Arcana)',
    numeral: num,
    en,
    vn,
    suit: 'Major',
    hanh: 'Thiên',
    keywords,
    upright,
    reversed,
  })),
  ...SUITS.flatMap((suit) =>
    suit.ranks.map(([rankEn, rankVn, kw, up, rev], rIdx) => ({
      id: `${suit.key.toLowerCase()}_${rIdx + 1}`,
      arcana: `Ẩn Phụ · Bộ ${suit.vn} (${suit.key})`,
      numeral: rankVn,
      en: `${rankEn} of ${suit.key}`,
      vn: `${rankVn} ${suit.vn}`,
      suit: suit.key,
      suitVn: suit.vn,
      hanh: suit.hanh,
      keywords: `${kw} · ${suit.domain}`,
      upright: up,
      reversed: rev,
    }))
  ),
];

// ===== Ảnh 78 lá Tarot (vẽ lại 04/12, trong tarot/) — nối theo id lá bài =====
// Major: major_N -> major-NN-<slug>.webp | Minor: <suit>_N -> minor-<suit>-<rank>.webp
// (Pentacles = Xu -> file dùng tên coins). Lá ngược: ảnh xoay 180° (theo quy ước cũ
// của .tarot-card-visual.reversed với .tarot-emblem).
const TAROT_MAJOR_SLUGS = ['fool', 'magician', 'priestess', 'empress', 'emperor', 'hierophant', 'lovers', 'chariot', 'strength', 'hermit', 'wheel', 'justice', 'hanged', 'death', 'temperance', 'devil', 'tower', 'star', 'moon', 'sun', 'judgement', 'world'];
const TAROT_RANK_FILES = { 1: 'ace', 2: '02', 3: '03', 4: '04', 5: '05', 6: '06', 7: '07', 8: '08', 9: '09', 10: '10', 11: 'page', 12: 'knight', 13: 'queen', 14: 'king' };
function tarotImageFile(card) {
  if (card.suit === 'Major') {
    const idx = Number(card.id.split('_')[1]);
    return `tarot/major-${String(idx).padStart(2, '0')}-${TAROT_MAJOR_SLUGS[idx]}.webp`;
  }
  const [suitKey, rankStr] = card.id.split('_');
  const suitFile = suitKey === 'pentacles' ? 'coins' : suitKey;
  return `tarot/minor-${suitFile}-${TAROT_RANK_FILES[Number(rankStr)]}.webp`;
}

// ===== iching-data.js =====
// Thiên Thư v3.0 — Complete 64 Hexagrams of Kinh Dịch (King Wen Order 1..64)
// Lines array: [h1, h2, h3, h4, h5, h6] from bottom (Hào 1) to top (Hào 6), 1 = Dương (—), 0 = Âm (-- --)

const TRIGRAMS = {
  '111': { name: 'Càn', nature: 'Trời', symbol: '☰' },
  '000': { name: 'Khôn', nature: 'Đất', symbol: '☷' },
  '100': { name: 'Chấn', nature: 'Sấm', symbol: '☳' },
  '010': { name: 'Khảm', nature: 'Nước', symbol: '☵' },
  '001': { name: 'Cấn', nature: 'Núi', symbol: '☶' },
  '011': { name: 'Tốn', nature: 'Gió', symbol: '☴' },
  '101': { name: 'Ly', nature: 'Lửa', symbol: '☲' },
  '110': { name: 'Đoài', nature: 'Đầm', symbol: '☱' },
};

// Format: [kingWenNumber, binaryBottomToTop, unicode, name, hanViet, summary, judgment, image]
const RAW_64 = [
  [1, '111111', '䷀', 'Thuần Càn', 'Càn', 'Sáng tạo, cương kiện, khởi đầu mạnh mẽ', 'Nguyên, Hanh, Lợi, Trinh — Khí dương sung mãn, thuận lợi khởi xướng mục tiêu lớn bằng tinh thần chính trực và bền bỉ.', 'Trời vận hành không ngừng; người quân tử tự cường không nghỉ.'],
  [2, '000000', '䷁', 'Thuần Khôn', 'Khôn', 'Bao dung, nâng đỡ, thuận theo thời thế', 'Thuận hòa mà vững bền — Lắng nghe, cộng tác và kiên nhẫn nuôi dưỡng nền tảng sẽ gặt hái thành quả dài lâu.', 'Đất dày nâng đỡ vạn vật; lấy đức rộng lượng để dung chứa mọi người.'],
  [3, '100010', '䷂', 'Thủy Lôi Truân', 'Truân', 'Khởi đầu gian nan, tích lũy lực lượng', 'Vạn sự khởi đầu nan — Đừng vội tiến gấp; hãy tìm người đồng hành tin cậy và xây dựng từng bước nhỏ vững chắc.', 'Mây sấm tụ hội; người quân tử sắp xếp trật tự từ lúc sơ khai.'],
  [4, '010001', '䷃', 'Sơn Thủy Mông', 'Mông', 'Học hỏi, khai mở, khiêm tốn cầu tiến', 'Khi chưa rõ điều gì, hãy giữ tâm cầu học thành khẩn và lắng nghe bậc có kinh nghiệm chỉ dẫn.', 'Suối chảy dưới núi; nuôi dưỡng đạo đức và thực hành điều đã học.'],
  [5, '111010', '䷄', 'Thủy Thiên Nhu', 'Nhu', 'Kiên nhẫn chờ thời, chuẩn bị chu đáo', 'Chờ đợi không phải thụ động mà là giữ lòng tin vững, bồi dưỡng thực lực để hành động đúng thời cơ.', 'Mây tụ trên trời chờ mưa; người quân tử giữ tinh thần vui vẻ, ung dung.'],
  [6, '010111', '䷅', 'Thiên Thủy Tụng', 'Tụng', 'Tránh tranh chấp, tìm giải pháp ôn hòa', 'Khi phát sinh bất đồng, nên dừng lại giữa chừng để đối thoại công tâm, tránh đẩy căng thẳng đi quá xa.', 'Trời và nước đi ngược chiều; làm việc gì cũng nên tính kỹ từ khâu mở đầu.'],
  [7, '010000', '䷆', 'Địa Thủy Sư', 'Sư', 'Kỷ luật, tổ chức, lãnh đạo công minh', 'Cần sự đồng lòng, kỷ luật rõ ràng và người dẫn dắt chín chắn, công tâm để hoàn thành nhiệm vụ chung.', 'Nước chứa trong đất; nuôi dưỡng và quy tụ lòng người bằng sự nhân ái.'],
  [8, '000010', '䷇', 'Thủy Địa Tỷ', 'Tỷ', 'Gắn kết, hợp tác, thân thiện', 'Cát lợi khi chủ động kết nối với người chân thành, giữ chữ tín để tạo nên liên minh bền vững.', 'Nước thấm trên đất; mở lòng thân thiện và chăm lo cho cộng đồng.'],
  [9, '111011', '䷈', 'Phong Thiên Tiểu Súc', 'Tiểu Súc', 'Tích lũy từng bước nhỏ, khéo léo mềm mỏng', 'Mây dày chưa vội mưa — Hãy kiên nhẫn trau dồi chi tiết nhỏ và dùng cách tiếp cận mềm dẻo.', 'Gió thổi trên trời; trau dồi văn đức và phong thái lịch thiệp.'],
  [10, '110111', '䷉', 'Thiên Trạch Lý', 'Lý', 'Thận trọng lễ nghi, vững bước trên đường khó', 'Đi sau hổ mà không bị hại nhờ giữ đúng phép tắc, khiêm nhường và tỉnh táo trong từng bước.', 'Trên trời dưới đầm; phân minh trật tự, giữ mực thước để lòng người yên định.'],
  [11, '111000', '䷊', 'Địa Thiên Thái', 'Thái', 'Hanh thông, giao hòa, thịnh vượng', 'Trời đất giao hòa — Tiểu vãng đại lai, rất thuận lợi cho hợp tác, phát triển và gắn kết gia đạo.', 'Trời đất thông nhau; điều hòa nhịp sống để giữ sự thái hòa lâu dài.'],
  [12, '000111', '䷋', 'Thiên Địa Bĩ', 'Bĩ', 'Tạm lắng, giữ mình, chờ vận chuyển', 'Khi giao tiếp hoặc thời thế tạm bế tắc, nên tiết kiệm nguồn lực, giữ vững phẩm chất và không vội mở rộng.', 'Trời đất chưa giao; tạm thu mình bảo toàn giá trị cốt lõi chờ thời mở.'],
  [13, '101111', '䷌', 'Thiên Hỏa Đồng Nhân', 'Đồng Nhân', 'Đồng lòng, cộng đồng, chia sẻ tầm nhìn', 'Thuận lợi khi kết nối những người cùng chí hướng trên tinh thần cởi mở và công bằng.', 'Trời và lửa cùng sáng; phân loại rõ ràng để phối hợp ăn ý cùng nhau.'],
  [14, '111101', '䷍', 'Hỏa Thiên Đại Hữu', 'Đại Hữu', 'Sung túc, sáng rõ, chia sẻ giá trị', 'Quẻ đại cát — Khi có thành tựu và nguồn lực dồi dào, càng khiêm tốn và rộng lượng càng giữ bền phúc lộc.', 'Lửa sáng trên trời cao; phát huy điều thiện, tiết chế điều bất hợp lý.'],
  [15, '001000', '䷎', 'Địa Sơn Khiêm', 'Khiêm', 'Khiêm nhường, bền vững, được lòng người', 'Đạo khiêm luôn hanh thông — Càng giỏi giang càng hạ mình lắng nghe thì con đường càng rộng mở.', 'Núi ẩn trong đất; bớt chỗ thừa bù chỗ thiếu, giữ sự cân bằng công tâm.'],
  [16, '000100', '䷏', 'Lôi Địa Dự', 'Dự', 'Hào hứng, chuẩn bị trước, truyền cảm hứng', 'Khí thế vui tươi thuận lợi để khởi động kế hoạch chung, miễn là vẫn giữ sự chuẩn bị kỹ lưỡng.', 'Sấm vang trên đất; làm việc có dự phòng, kết nối tinh thần tập thể.'],
  [17, '100110', '䷐', 'Trạch Lôi Tùy', 'Tùy', 'Linh hoạt thích nghi, thuận theo lẽ phải', 'Biết lắng nghe thực tế và điều chỉnh linh hoạt theo nhịp thời cuộc sẽ đem lại sự nhẹ nhàng, hiệu quả.', 'Sấm nghỉ trong đầm; làm việc có nhịp, đến lúc nghỉ hãy thật sự thư giãn.'],
  [18, '011001', '䷑', 'Sơn Phong Cổ', 'Cổ', 'Chỉnh đốn cái cũ, làm mới nền tảng', 'Thời điểm thích hợp để rà soát, sửa chữa những tồn đọng cũ từ gốc rễ để mở ra sức sống mới.', 'Gió dưới chân núi; phấn chấn tinh thần, củng cố kỷ cương và bồi đắp nội lực.'],
  [19, '110000', '䷒', 'Địa Trạch Lâm', 'Lâm', 'Tiến gần thành công, chăm lo chu đáo', 'Cơ hội đang đến gần và phát triển mạnh mẽ — Hãy tận tâm hướng dẫn, chăm chút khi mọi thứ đang thuận.', 'Đất trên đầm; kiên trì giáo dưỡng và bao dung với người xung quanh.'],
  [20, '000011', '䷓', 'Phong Địa Quán', 'Quán', 'Quan sát sâu rộng, tự soi chiếu', 'Dừng lại nhìn tổng thể từ góc cao để hiểu rõ bản chất tình hình và làm gương bằng hành động chuẩn mực.', 'Gió thổi khắp mặt đất; quan sát rộng rãi trước khi ban hành quyết định.'],
  [21, '100101', '䷔', 'Hỏa Lôi Phệ Hạp', 'Phệ Hạp', 'Tháo gỡ vướng mắc, minh bạch quyết đoán', 'Có một nút thắt cần xử lý rõ ràng, công tâm để khơi thông sự bế tắc kéo dài.', 'Sấm chớp sáng rõ; áp dụng quy tắc công bằng và giải quyết dứt điểm.'],
  [22, '101001', '䷕', 'Sơn Hỏa Bí', 'Bí', 'Trang nhã, thẩm mỹ, trau chuốt hình thức', 'Thuận lợi cho việc nhỏ, nghệ thuật, trình bày đẹp; với việc đại sự cần chú trọng cả thực chất bên trong.', 'Lửa chiếu chân núi; làm đẹp đời sống nhưng không để hình thức che lấp bản chất.'],
  [23, '000001', '䷖', 'Sơn Địa Bác', 'Bác', 'Cắt tỉa phần thừa, bảo toàn gốc rễ', 'Khi điều cũ dần tiêu hao, không nên chống đỡ cưỡng cầu; hãy củng cố nền tảng cốt lõi và chờ chu kỳ mới.', 'Núi tựa vào đất; chăm lo cho nền móng vững thì trên mới yên ổn.'],
  [24, '100000', '䷗', 'Địa Lôi Phục', 'Phục', 'Hồi phục, trở về nguồn sáng, khởi đầu mới', 'Một dương khí mới bắt đầu quay lại — Dấu hiệu rất tốt của sự hồi sinh, sửa sai và bắt đầu lại nhẹ nhàng.', 'Sấm ẩn trong đất; cho phép bản thân nghỉ ngơi và nuôi dưỡng mầm mới.'],
  [25, '100111', '䷘', 'Thiên Lôi Vô Vọng', 'Vô Vọng', 'Chân thành, vô tư, thuận tự nhiên', 'Hành động bằng sự trung thực, không toan tính quá đà sẽ tự nhiên gặp thuận lợi và bình an.', 'Sấm vang dưới trời; sống chân thật, nuôi dưỡng thiện chí với mọi người.'],
  [26, '111001', '䷙', 'Sơn Thiên Đại Súc', 'Đại Súc', 'Tích tụ lớn, học hỏi sâu, sẵn sàng bứt phá', 'Giai đoạn tích lũy tri thức, tài năng và kinh nghiệm rất dồi dào — Càng học từ người xưa càng vững bước.', 'Trời trong núi; ôn cố tri tân, nâng cao thực lực trước khi bước ra biển lớn.'],
  [27, '100001', '䷚', 'Sơn Lôi Di', 'Di', 'Nuôi dưỡng thân tâm, cẩn trọng lời ăn tiếng nói', 'Chú trọng dinh dưỡng lành mạnh, giữ lời nói ôn hòa và chọn nguồn thông tin tích cực nuôi dưỡng tinh thần.', 'Sấm dưới núi; cẩn trọng ngôn từ, tiết độ ăn uống và sinh hoạt.'],
  [28, '011110', '䷛', 'Trạch Phong Đại Quá', 'Đại Quá', 'Gánh nặng vượt mức, cần giảm tải linh hoạt', 'Cột kèo đang chịu áp lực lớn — Cần nhanh chóng san sẻ bớt gánh nặng hoặc đổi phương án linh hoạt hơn.', 'Đầm ngập cây; giữ bản lĩnh điềm tĩnh ngay cả khi phải hành động độc lập.'],
  [29, '010010', '䷜', 'Thuần Khảm', 'Khảm', 'Vượt qua thử thách bằng sự bền tâm và chân thành', 'Dù gặp dòng nước xoáy, giữ lòng thành thật và kiên trì chảy đều như dòng suối sẽ tìm được lối ra.', 'Nước chảy liên miên; duy trì thói quen tốt và rèn luyện bền bỉ mỗi ngày.'],
  [30, '101101', '䷝', 'Thuần Ly', 'Ly', 'Sáng suốt, ấm áp, nương tựa điều chính đáng', 'Ánh sáng cần có nguồn nuôi — Gắn kết với lý tưởng sáng, người đáng tin và duy trì sự minh bạch.', 'Hai ngọn lửa nối sáng; lan tỏa tri thức và năng lượng ấm áp cho cộng đồng.'],
  [31, '001110', '䷞', 'Trạch Sơn Hàm', 'Hàm', 'Cảm ứng chân thành, duyên lành, hòa hợp', 'Sự rung cảm tự nhiên và mở lòng lắng nghe tạo nên kết nối đẹp trong tình cảm lẫn hợp tác.', 'Đầm trên núi; giữ lòng rộng thoáng như mặt hồ để đón nhận người khác.'],
  [32, '011100', '䷟', 'Lôi Phong Hằng', 'Hằng', 'Bền bỉ, kiên định, lâu dài', 'Thành công bền vững đến từ việc giữ vững nguyên tắc cốt lõi song hành với điều chỉnh linh hoạt hàng ngày.', 'Sấm gió tương hỗ; đứng vững lập trường tốt đẹp không đổi theo cảm hứng nhất thời.'],
  [33, '001111', '䷠', 'Thiên Sơn Độn', 'Độn', 'Lùi một bước chiến lược, giữ thế chủ động', 'Biết rút lui đúng lúc khỏi tình huống bất lợi không phải yếu đuối mà là sự khôn ngoan để bảo toàn lực lượng.', 'Núi dưới trời; giữ thái độ điềm đạm, xa lánh thị phi mà không gay gắt.'],
  [34, '111100', '䷡', 'Lôi Thiên Đại Tráng', 'Đại Tráng', 'Sức mạnh dồi dào, cần đi cùng lễ độ', 'Năng lượng đang rất thịnh — Hãy dẫn dắt sức mạnh bằng sự chính trực và tiết chế thay vì nóng vội.', 'Sấm rền trên trời; chỉ bước đi trên con đường ngay thẳng và hợp lẽ.'],
  [35, '000101', '䷢', 'Hỏa Địa Tấn', 'Tấn', 'Tiến bước rạng rỡ, thăng tiến rõ nét', 'Mặt trời lên trên mặt đất — Thời vận sáng sủa, tài năng được ghi nhận và có cơ hội tiến xa.', 'Ánh sáng tỏa trên đất; chủ động làm sáng tỏ phẩm chất và năng lực của mình.'],
  [36, '101000', '䷣', 'Địa Hỏa Minh Di', 'Minh Di', 'Giấu ánh sáng bên trong, kiên nhẫn qua lúc tối', 'Khi hoàn cảnh chưa ủng hộ, hãy khiêm tốn bảo vệ trí tuệ bên trong và giữ tâm bình tĩnh chờ bình minh.', 'Lửa ẩn trong đất; cư xử mềm mỏng bên ngoài, sáng suốt vững vàng bên trong.'],
  [37, '101011', '䷤', 'Phong Hỏa Gia Nhân', 'Gia Nhân', 'Gia đạo ấm êm, nền nếp và yêu thương', 'Bắt đầu từ sự chu toàn trong gia đình và đội ngũ thân cận; lời nói có thực chất, hành động có chừng mực.', 'Gió từ lửa ra; nói lời chân thật và giữ thói quen sống nhất quán.'],
  [38, '110101', '䷥', 'Hỏa Trạch Khuê', 'Khuê', 'Tôn trọng khác biệt, tìm điểm chung', 'Hai góc nhìn khác nhau vẫn có thể bổ trợ cho nhau nếu đôi bên gác định kiến để giải quyết từng việc nhỏ.', 'Lửa lên đầm xuống; giữ nét riêng của mình trong khi vẫn hài hòa với tập thể.'],
  [39, '001010', '䷦', 'Thủy Sơn Kiển', 'Kiển', 'Gặp trở ngại phía trước, quay lại rèn mình', 'Đường trước tạm gập ghềnh — Dừng lại rà soát phương pháp và tìm người đồng hành có kinh nghiệm.', 'Nước trên núi; khi gặp khó hãy tự nhìn lại mình để nâng cao bản lĩnh.'],
  [40, '010100', '䷧', 'Lôi Thủy Giải', 'Giải', 'Cởi bỏ nút thắt, nhẹ nhõm, tha thứ', 'Căng thẳng dần tan như mưa xuân sau sấm — Hãy giải quyết gọn việc tồn đọng và bao dung để tiến tiếp.', 'Sấm mưa giải tỏa; sẵn lòng tha thứ lỗi nhỏ để mọi việc hanh thông trở lại.'],
  [41, '110001', '䷨', 'Sơn Trạch Tổn', 'Tổn', 'Giảm bớt điều thừa để tăng chiều sâu', 'Tạm bớt chi tiêu, bớt tham cầu hoặc bớt nóng giận hôm nay sẽ tạo nên lợi ích bền vững về sau.', 'Đầm dưới núi; kiềm chế cảm xúc nóng nảy và tiết chế ham muốn không cần thiết.'],
  [42, '100011', '䷩', 'Phong Lôi Ích', 'Ích', 'Gia tăng phúc lợi, thuận tiến, sẻ chia', 'Quẻ rất đẹp — Thuận lợi hành động, mở mang dự án mới và nhân rộng giá trị tích cực cho mọi người.', 'Gió sấm trợ nhau; thấy điều hay thì học theo ngay, thấy lỗi nhỏ thì sửa sớm.'],
  [43, '111110', '䷪', 'Trạch Thiên Quải', 'Quải', 'Quyết đoán minh bạch, dứt khoát điều cũ', 'Đã đến lúc đưa ra quyết định rõ ràng, công khai và điềm tĩnh, không cần dùng lời gay gắt.', 'Đầm trên trời; phân chia thành quả công bằng và tránh tự mãn.'],
  [44, '011111', '䷫', 'Thiên Phong Cấu', 'Cấu', 'Cuộc gặp bất ngờ, cần tỉnh táo chọn lọc', 'Một cơ hội hoặc mối nhân duyên bất ngờ xuất hiện — Hãy quan sát kỹ dài hạn trước khi gắn bó sâu.', 'Gió thổi dưới trời; truyền đạt thông điệp rõ ràng tới mọi người xung quanh.'],
  [45, '000110', '䷬', 'Trạch Địa Tụy', 'Tụy', 'Quy tụ nhân tài, đoàn kết, lễ nghi', 'Sức mạnh đến từ sự sum họp và chung một mục tiêu rõ ràng; chuẩn bị dự phòng giúp tập thể vững vàng.', 'Đầm trên đất; củng cố tinh thần đồng đội và phòng ngừa rủi ro bất ngờ.'],
  [46, '011000', '䷭', 'Địa Phong Thăng', 'Thăng', 'Vươn lên từng bước vững chắc', 'Như mầm cây vươn từ lòng đất — Tiến bộ đều đặn, tích tiểu thành đại, gặp người nâng đỡ thuận lợi.', 'Cây mọc trong đất; chăm chỉ vun bồi từng việc nhỏ để dựng nên thành quả lớn.'],
  [47, '010110', '䷮', 'Trạch Thủy Khốn', 'Khốn', 'Thử thách nguồn lực, giữ vững khí tiết', 'Khi tạm eo hẹp hoặc chưa được hiểu đúng, ít nói nhiều làm và giữ tinh thần lạc quan sẽ giúp vượt qua.', 'Đầm cạn nước; kiên định với giá trị cốt lõi và hành động thực tế.'],
  [48, '011010', '䷯', 'Thủy Phong Tỉnh', 'Tỉnh', 'Nguồn lực bền bỉ, chăm sóc nền tảng chung', 'Giếng nước nuôi dưỡng cả làng — Hãy chăm chút kỹ năng gốc, sức khỏe và giữ nguồn năng lượng trong sạch.', 'Gỗ dưới nước; khuyên nhủ và tương trợ cộng đồng cùng nhau bền vững.'],
  [49, '101110', '䷰', 'Trạch Hỏa Cách', 'Cách', 'Đổi mới đúng thời điểm, chuyển mình rõ nét', 'Khi cách làm cũ không còn phù hợp, hãy chuẩn bị kỹ và cải cách minh bạch để tạo được niềm tin.', 'Lửa trong đầm; nắm bắt chu kỳ thời gian để đổi mới hợp lý.'],
  [50, '011101', '䷱', 'Hỏa Phong Đỉnh', 'Đỉnh', 'Vững vàng, nuôi dưỡng nhân tài, thành tựu quý', 'Quẻ cát tường tượng trưng cho chiếc đỉnh ba chân vững chãi — Nuôi dưỡng tri thức và giữ vị thế đĩnh đạc.', 'Lửa dưới gỗ; chỉnh đốn tư thế, làm tròn sứ mệnh với tâm thế trang nghiêm.'],
  [51, '100100', '䷲', 'Thuần Chấn', 'Chấn', 'Chấn động bất ngờ nhưng hóa giải thành tiếng cười', 'Biến cố đột ngột giúp ta tỉnh táo hơn; giữ bình tĩnh không hoảng loạn thì sau đó mọi chuyện lại vui vẻ.', 'Sấm vang liên tiếp; tự rà soát, tu sửa bản thân bằng thái độ thận trọng.'],
  [52, '001001', '䷳', 'Thuần Cấn', 'Cấn', 'Dừng lại đúng lúc, tĩnh tâm an định', 'Biết dừng đúng thời điểm là trí tuệ lớn — Tạm lắng tâm trí để thấy rõ đâu là ranh giới phù hợp của mình.', 'Núi nối núi; suy nghĩ không vượt quá bổn phận và khoảnh khắc hiện tại.'],
  [53, '001011', '䷴', 'Phong Sơn Tiệm', 'Tiệm', 'Tiến triển tuần tự, bền đẹp lâu dài', 'Như cây mọc trên núi cao từng năm một — Chậm rãi, đúng quy trình sẽ mang lại sự gắn kết và thành công bền.', 'Cây trên núi; bền bỉ nuôi dưỡng phẩm chất và văn hóa sống tốt đẹp.'],
  [54, '110100', ' gestione', 'Lôi Trạch Quy Muội', 'Quy Muội', 'Cẩn trọng vị thế, nhìn xa trong quan hệ', 'Trong hợp tác hay tình cảm, tránh hấp tấp vì cảm xúc nhất thời; cần tôn trọng trật tự và cam kết lâu dài.', 'Sấm trên đầm; xét đến kết quả dài hạn để tránh hiểu lầm từ đầu.'],
  [55, '101100', '䷶', 'Lôi Hỏa Phong', 'Phong', 'Dồi dào rực rỡ, tỏa sáng giữa trưa', 'Giai đoạn năng lượng và thành quả đạt độ chín — Hãy tận dụng thời điểm sáng rõ này để cống hiến, không lo âu thừa.', 'Sấm chớp cùng đến; xử lý công việc minh bạch và dứt khoát.'],
  [56, '001101', '䷷', 'Hỏa Sơn Lữ', 'Lữ', 'Hành trình phương xa, linh hoạt khiêm nhường', 'Khi ở môi trường mới hoặc đang trên đường dịch chuyển, giữ thái độ hòa nhã, gọn nhẹ và tôn trọng bản địa sẽ thuận lợi.', 'Lửa trên núi; giải quyết việc gọn gàng, sáng suốt không kéo dài rườm rà.'],
  [57, '011011', '䷸', 'Thuần Tốn', 'Tốn', 'Mềm mại thấm sâu, kiên trì thuyết phục', 'Như gió nhẹ thổi đều — Sự dịu dàng, lắng nghe và kiên trì lặp lại thông điệp rõ ràng sẽ tạo ảnh hưởng sâu sắc.', 'Gió nối tiếp gió; truyền đạt kế hoạch mạch lạc rồi từng bước thực thi.'],
  [58, '110110', '䷹', 'Thuần Đoài', 'Đoài', 'Niềm vui chân thành, giao tiếp cởi mở', 'Không khí vui vẻ, thân thiện giúp mọi người gắn kết; niềm vui bền nhất đến từ sự chân thật và cùng nhau học hỏi.', 'Đầm nối đầm; cùng bạn hữu trao đổi tri thức và khích lệ lẫn nhau.'],
  [59, '010011', '䷺', 'Phong Thủy Hoán', 'Hoán', 'Hóa giải băng giá, mở lòng kết nối lại', 'Như gió xuân làm tan băng — Xóa bỏ khoảng cách, ích kỷ riêng tư để mọi người lại gần nhau hơn.', 'Gió thổi trên nước; dùng lý tưởng chung cao đẹp để quy tụ lòng người.'],
  [60, '110010', '䷻', 'Thủy Trạch Tiết', 'Tiết', 'Chừng mực, điều độ, giữ kỷ luật vừa vặn', 'Đặt ra ranh giới và ngân sách hợp lý giúp cuộc sống nhẹ nhàng; đừng quá buông thả nhưng cũng đừng quá hà khắc.', 'Nước trên đầm; thiết lập nguyên tắc rõ ràng và cân nhắc lời nói, hành động.'],
  [61, '110011', '䷼', 'Phong Trạch Trung Phu', 'Trung Phu', 'Lòng tin chân thành cảm hóa mọi người', 'Sự thành thật từ tận đáy lòng có sức thuyết phục lớn nhất, giúp vượt qua khoảng cách và mở lối thuận lợi.', 'Gió trên đầm; xét xử mọi việc thấu tình đạt lý, giàu lòng nhân ái.'],
  [62, '001100', '䷽', 'Lôi Sơn Tiểu Quá', 'Tiểu Quá', 'Tập trung việc nhỏ, cẩn trọng chi tiết', 'Hợp xử lý gọn các việc vừa và nhỏ với thái độ khiêm tốn, tiết kiệm; việc quá lớn nên đợi thời cơ chín hơn.', 'Sấm trên núi; cư xử cung kính, chi tiêu tiết độ và chú tâm chi tiết.'],
  [63, '101010', '䷾', 'Thủy Hỏa Ký Tế', 'Ký Tế', 'Hoàn thành tốt đẹp, giữ gìn thành quả', 'Mọi việc đã đi vào quỹ đạo hài hòa — Đừng chủ quan khi thành công; hãy dự phòng để giữ vững sự ổn định lâu dài.', 'Nước trên lửa; luôn nghĩ tới việc phòng ngừa rủi ro ngay lúc thuận lợi.'],
  [64, '010101', '䷿', 'Hỏa Thủy Vị Tế', 'Vị Tế', 'Sắp sang bờ mới, cẩn thận bước cuối', 'Chu kỳ mới đang mở ra ngay trước mắt — Hãy giữ sự tỉnh táo và cẩn trọng ở những bước cuối để cập bến trọn vẹn.', 'Lửa trên nước; phân biệt rõ từng việc và đặt mọi thứ đúng vị trí của nó.'],
];

// Fix unicode for #54 (䷵ U+4DF5)
RAW_64[53][2] = '䷵';

const HEXAGRAMS_64 = RAW_64.map(([num, bin, symbol, name, shortName, summary, judgment, image]) => {
  const lowerBin = bin.slice(0, 3);
  const upperBin = bin.slice(3, 6);
  const lower = TRIGRAMS[lowerBin];
  const upper = TRIGRAMS[upperBin];
  return {
    number: num,
    binary: bin,
    lines: bin.split('').map(Number), // bottom (0) to top (5)
    symbol,
    name,
    shortName,
    upper,
    lower,
    summary,
    judgment,
    image,
  };
});

function findHexagramByBinary(bin) {
  return HEXAGRAMS_64.find((h) => h.binary === bin) || HEXAGRAMS_64[0];
}

// Generic contextual moving-line guidance (Hào 1..6) combining traditional position meaning + hexagram theme
const HAO_POSITION_GUIDANCE = [
  'Hào 1 (Sơ — Khởi đầu): Mọi việc còn ở giai đoạn manh nha; nên thận trọng quan sát, xây nền vững và chưa vội phô trương.',
  'Hào 2 (Nhị — Trung chính ở nội quái): Vị trí thuận hòa bên trong; giữ sự trung thực, điềm tĩnh và cộng tác tốt sẽ gặt kết quả đáng tin cậy.',
  'Hào 3 (Tam — Chuyển tiếp): Giai đoạn dễ nhiều áp lực giữa cũ và mới; cần giữ kỷ luật, tránh nóng nảy hoặc ôm đồm quá sức.',
  'Hào 4 (Tứ — Tiến vào ngoại quái): Cơ hội bước ra môi trường rộng hơn; sự khéo léo, khiêm nhường và phối hợp đúng người là chìa khóa.',
  'Hào 5 (Ngũ — Trung chính ở ngoại quái): Vị trí sáng rõ và có sức ảnh hưởng lớn nhất trong quẻ; hãy hành động công tâm, rộng lượng và quyết đoán.',
  'Hào 6 (Thượng — Đỉnh điểm chuyển chu kỳ): Sự việc đã đi tới độ chín; biết tiết chế, buông bớt chấp niệm và chuẩn bị cho chu kỳ kế tiếp.',
];

// Simulate 3-coin cast: Heads (Ngửa = 3), Tails (Sấp = 2) -> Sum 6 (Lão Âm động), 7 (Thiếu Dương), 8 (Thiếu Âm), 9 (Lão Dương động)
function castThreeCoins() {
  const coins = [0, 1, 2].map(() => (Math.random() < 0.5 ? 2 : 3));
  const sum = coins[0] + coins[1] + coins[2];
  return {
    coins,
    sum,
    isYang: sum === 7 || sum === 9,
    isChanging: sum === 6 || sum === 9,
    label:
      sum === 6
        ? 'Lão Âm (6 — Hào động)'
        : sum === 7
        ? 'Thiếu Dương (7)'
        : sum === 8
        ? 'Thiếu Âm (8)'
        : 'Lão Dương (9 — Hào động)',
  };
}

// ===== compatibility.js =====
// Thiên Thư v3.0 VIP — Tương Hợp Đôi (Couple Compatibility Engine)
// Supports full solar birth dates (converted to true Lunar year + Day Pillar),
// transparently separates FACTS from warm, constructive INTERPRETATION
// (Strengths, Things to Watch, Lucky Aspects) and flows naturally into Tarot Love Reading.

function evaluateCan(c1, c2) {
  const diff = Math.abs(c1 - c2);
  if (diff === 5) return { label: `Thiên Can Ngũ Hợp (${THIEN_CAN[c1]} – ${THIEN_CAN[c2]})`, score: 20, kind: 'pos', isHop: true };
  if (c1 === c2) return { label: `Đồng Thiên Can (${THIEN_CAN[c1]})`, score: 15, kind: 'pos', isHop: false };
  if (c1 % 2 === c2 % 2 && (diff === 6 || diff === 4)) {
    return { label: `Thiên Can tương khắc nhẹ (${THIEN_CAN[c1]} – ${THIEN_CAN[c2]})`, score: 9, kind: 'neg', isHop: false };
  }
  return { label: `Thiên Can bình hòa (${THIEN_CAN[c1]} – ${THIEN_CAN[c2]})`, score: 14, kind: 'neu', isHop: false };
}

const LUC_HAI = [
  [0, 7],
  [1, 6],
  [2, 5],
  [3, 4],
  [8, 11],
  [9, 10],
];

function evaluateChi(z1, z2) {
  const a = Math.min(z1, z2);
  const b = Math.max(z1, z2);
  if (z1 === z2) {
    return { label: `Đồng tuổi ${DIA_CHI[z1]} (Dễ đồng cảm nếp sống)`, score: 22, kind: 'pos', rel: 'dong' };
  }
  if ((z1 + z2) % 12 === 1) {
    return { label: `Địa Chi Lục Hợp (${DIA_CHI[z1]} – ${DIA_CHI[z2]})`, score: 30, kind: 'pos', rel: 'luchop' };
  }
  if (((z1 - z2) % 4 + 4) % 4 === 0) {
    return { label: `Địa Chi Tam Hợp (${DIA_CHI[z1]} – ${DIA_CHI[z2]})`, score: 28, kind: 'pos', rel: 'tamhop' };
  }
  if (Math.abs(z1 - z2) === 6) {
    return { label: `Địa Chi Lục Xung (${DIA_CHI[z1]} – ${DIA_CHI[z2]})`, score: 11, kind: 'neg', rel: 'xung' };
  }
  if (LUC_HAI.some(([x, y]) => x === a && y === b)) {
    return { label: `Địa Chi Lục Hại (${DIA_CHI[z1]} – ${DIA_CHI[z2]})`, score: 14, kind: 'neg', rel: 'hai' };
  }
  return { label: `Địa Chi bình hòa (${DIA_CHI[z1]} – ${DIA_CHI[z2]})`, score: 21, kind: 'neu', rel: 'binh' };
}

const CUNG_NAMES = { 1: 'Khảm', 2: 'Khôn', 3: 'Chấn', 4: 'Tốn', 6: 'Càn', 7: 'Đoài', 8: 'Cấn', 9: 'Ly' };
const DONG_TU = new Set([1, 3, 4, 9]);

function getCungPhi(year, gender) {
  let sum = String(year)
    .split('')
    .reduce((acc, ch) => acc + Number(ch), 0);
  while (sum > 9) {
    sum = String(sum)
      .split('')
      .reduce((acc, ch) => acc + Number(ch), 0);
  }
  let k;
  if (gender === 'nam') {
    k = (11 - sum) % 9;
    if (k === 0) k = 9;
    if (k === 5) k = 2;
  } else {
    k = (sum + 4) % 9;
    if (k === 0) k = 9;
    if (k === 5) k = 8;
  }
  return { code: k, name: CUNG_NAMES[k], group: DONG_TU.has(k) ? 'Đông Tứ Mệnh' : 'Tây Tứ Mệnh' };
}

function resolvePersonDate(p) {
  let solar = null;
  let lunar = null;
  let lunarYear = Number(p.year) || 1995;
  let dayCC = null;

  if (p.birthDate && /^\d{4}-\d{2}-\d{2}$/.test(p.birthDate)) {
    const [yy, mm, dd] = p.birthDate.split('-').map(Number);
    solar = { day: dd, month: mm, year: yy };
    lunar = convertSolar2Lunar(dd, mm, yy, 7);
    lunarYear = lunar.year;
    dayCC = getCanChiDay(lunar.jd);
  }
  const cc = getCanChiYear(lunarYear);
  const cung = getCungPhi(lunarYear, p.gender || 'nam');
  return { ...p, solar, lunar, lunarYear, cc, dayCC, cung };
}

// Find a shared bridging element (Thông Quan) when two elements clash, or nurturing element when harmonious
const BRIDGE_ELEMENT = {
  'Kim-Mộc': 'Thủy', 'Mộc-Kim': 'Thủy',
  'Mộc-Thổ': 'Hỏa', 'Thổ-Mộc': 'Hỏa',
  'Thổ-Thủy': 'Kim', 'Thủy-Thổ': 'Kim',
  'Thủy-Hỏa': 'Mộc', 'Hỏa-Thủy': 'Mộc',
  'Hỏa-Kim': 'Thổ', 'Kim-Hỏa': 'Thổ',
};

function evaluateCompatibility(rawP1, rawP2) {
  const p1 = resolvePersonDate(rawP1);
  const p2 = resolvePersonDate(rawP2);

  const chiRes = evaluateChi(p1.cc.chiIdx, p2.cc.chiIdx);
  const canRes = evaluateCan(p1.cc.canIdx, p2.cc.canIdx);
  const nhRel = getNguHanhRelation(p1.cc.hanh, p2.cc.hanh);

  let nhScore = 20;
  let nhKind = 'neu';
  if (nhRel.type === 'sinh_nhap' || nhRel.type === 'sinh_xuat') {
    nhScore = 30;
    nhKind = 'pos';
  } else if (nhRel.type === 'hoa') {
    nhScore = 24;
    nhKind = 'pos';
  } else {
    nhScore = 13;
    nhKind = 'neg';
  }

  const sameGroup = p1.cung.group === p2.cung.group;
  const cungScore = sameGroup ? 18 : 11;
  const cungLabel = sameGroup
    ? `Cùng nhóm ${p1.cung.group} (${p1.cung.name} – ${p2.cung.name})`
    : `Khác nhóm trạch (${p1.cung.name} ${p1.cung.group} – ${p2.cung.name} ${p2.cung.group})`;

  const totalScore = Math.min(98, chiRes.score + canRes.score + nhScore + cungScore);

  // Determine shared lucky element & color swatches
  const pairKey = `${p1.cc.hanh}-${p2.cc.hanh}`;
  const luckyHanh = BRIDGE_ELEMENT[pairKey] || getMenhColorProfile(p1.cc.hanh).supportHanh;
  const luckySwatches = NGU_HANH_SWATCHES[luckyHanh].slice(0, 2);

  // Day-pillar bonus note if both full dates were given
  let dayPillarNote = '';
  if (p1.dayCC && p2.dayCC) {
    const dayRel = getNguHanhRelation(p1.dayCC.hanh, p2.dayCC.hanh);
    dayPillarNote = `Trụ ngày sinh (${p1.dayCC.text} & ${p2.dayCC.text}) tương tác theo thế ${dayRel.label.toLowerCase()}, phản ánh nhịp sinh hoạt đời thường ${dayRel.score >= 4 ? 'dễ tìm tiếng nói chung' : 'thú vị vì bổ sung hai góc nhìn khác nhau'}.`;
  }

  // Warm, useful Strengths / Things to Watch / Lucky Aspects
  const strengths = [];
  if (chiRes.kind === 'pos') {
    strengths.push(`Hai tuổi ${p1.cc.chi} – ${p2.cc.chi} có duyên đồng điệu tự nhiên, dễ cảm thấy thoải mái khi chia sẻ chuyện đời thường và định hướng lâu dài.`);
  } else {
    strengths.push(`Sự khác biệt giữa ${p1.cc.text} và ${p2.cc.text} tạo nên sức hút bù trừ: một người năng động mở lối, một người giúp giữ nhịp chín chắn.`);
  }
  if (nhKind === 'pos') {
    strengths.push(`Ngũ hành nạp âm ${p1.cc.napAm} (${p1.cc.hanh}) và ${p2.cc.napAm} (${p2.cc.hanh}) tương hỗ tốt, giúp hai người dễ nâng đỡ tinh thần nhau lúc áp lực.`);
  } else {
    strengths.push(`Hai nguồn năng lượng ${p1.cc.hanh} và ${p2.cc.hanh} rèn luyện cho cả hai sự trưởng thành, học cách tôn trọng ranh giới và lắng nghe sâu hơn.`);
  }
  if (canRes.isHop) {
    strengths.push(`Thiên Can Ngũ Hợp (${THIEN_CAN[p1.cc.canIdx]} – ${THIEN_CAN[p2.cc.canIdx]}) là dấu hiệu đẹp cho sự ăn ý trong công việc và kế hoạch chung.`);
  } else if (sameGroup) {
    strengths.push(`Cùng nhóm ${p1.cung.group} giúp hai người dễ thống nhất gu không gian sống, nề nếp sinh hoạt và việc gia đình.`);
  }

  const watchOut = [];
  if (chiRes.rel === 'xung' || chiRes.rel === 'hai') {
    watchOut.push(`Do Địa Chi ${p1.cc.chi} – ${p2.cc.chi} dễ khác nhịp lúc nóng vội, hãy tránh tranh luận khi đang mệt và thống nhất quy tắc "tạm nghỉ 10 phút" trước khi nói điều khó nghe.`);
  } else {
    watchOut.push(`Khi đã quá quen thuộc nhau, đừng quên dành thời gian hẹn hò riêng và nói rõ kỳ vọng thay vì để đối phương tự đoán.`);
  }
  if (nhKind === 'neg') {
    watchOut.push(`Hành ${p1.cc.hanh} và ${p2.cc.hanh} có nét tương khắc nhẹ: nên dùng hành trung gian (${luckyHanh}) trong không gian chung và chọn cách góp ý mềm mại, tập trung vào giải pháp.`);
  } else {
    watchOut.push(`Giữ sự cân bằng giữa thời gian bên nhau và không gian riêng cho sở thích cá nhân để tình cảm luôn tươi mới.`);
  }

  const luckyAspects = {
    luckyHanh,
    luckySwatches,
    dayPillarNote,
    coupleTip: `Gam màu hòa hợp chung cho hai bạn thuộc hành ${luckyHanh} (${luckySwatches.map((s) => s.name).join(', ')}) — rất hợp làm tông màu trang phục hẹn hò, góc nhà chung hoặc quà tặng nhỏ.`,
  };

  let level, summary;
  if (totalScore >= 80) {
    level = 'Tương hợp cao · Duyên hài hòa';
    summary = `${p1.name || 'Bạn'} (${p1.cc.text} · ${p1.cc.napAm}) và ${p2.name || 'Người ấy'} (${p2.cc.text} · ${p2.cc.napAm}) có nhiều điểm cộng hưởng đẹp về Can Chi lẫn Ngũ hành nạp âm — nền tảng rất thuận lợi để cùng nhau đi đường dài.`;
  } else if (totalScore >= 62) {
    level = 'Hài hòa · Bổ trợ tốt cho nhau';
    summary = `Hai bạn (${p1.cc.text} và ${p2.cc.text}) có sự cân bằng dễ chịu giữa điểm đồng điệu và nét khác biệt thú vị — càng chia sẻ thẳng thắn, hai người càng hiểu và gắn kết sâu hơn.`;
  } else {
    level = 'Khác biệt thú vị · Cần thêm sự lắng nghe';
    summary = `Theo bảng Can Chi – Ngũ hành truyền thống, ${p1.cc.text} và ${p2.cc.text} mang hai cá tính khá rõ nét. Trong tình cảm thực tế, sự tôn trọng, kiên nhẫn và đồng hành mỗi ngày luôn quan trọng hơn con số tuổi tác.`;
  }

  return {
    p1,
    p2,
    totalScore,
    level,
    breakdown: [
      { criterion: '12 Con Giáp (Địa Chi)', detail: chiRes.label, score: chiRes.score, max: 30, kind: chiRes.kind },
      { criterion: 'Ngũ Hành Nạp Âm', detail: `${p1.cc.napAm} (${p1.cc.hanh}) & ${p2.cc.napAm} (${p2.cc.hanh}) · ${nhRel.label}`, score: nhScore, max: 30, kind: nhKind },
      { criterion: 'Thiên Can', detail: canRes.label, score: canRes.score, max: 20, kind: canRes.kind },
      { criterion: 'Cung Phi Bát Trạch', detail: cungLabel, score: cungScore, max: 20, kind: sameGroup ? 'pos' : 'neu' },
    ],
    summary,
    strengths,
    watchOut,
    luckyAspects,
    advice: strengths[0],
  };
}

// ===== numerology.js =====
// Thiên Thư v3.8 — Thần Số Học (Pythagorean Numerology Engine & Free / VIP 1-Year Reading)
// Transparently separates FACTS (digit reduction formulas) from warm Vietnamese INTERPRETATION.

const NUM_MASTER_SET = new Set([11, 22, 33]);

const NUM_LETTER_MAP = {
  a: 1, j: 1, s: 1,
  b: 2, k: 2, t: 2,
  c: 3, l: 3, u: 3,
  d: 4, m: 4, v: 4,
  e: 5, n: 5, w: 5,
  f: 6, o: 6, x: 6,
  g: 7, p: 7, y: 7,
  h: 8, q: 8, z: 8,
  i: 9, r: 9,
};

const NUM_VOWELS = new Set(['a', 'e', 'i', 'o', 'u']);

function numSumDigits(n) {
  return String(Math.abs(Math.trunc(n)))
    .split('')
    .reduce((acc, ch) => acc + Number(ch), 0);
}

function numReduce(n, keepMaster = true) {
  let cur = Math.abs(Math.trunc(n));
  const steps = [cur];
  while (cur > 9 && !(keepMaster && NUM_MASTER_SET.has(cur))) {
    cur = numSumDigits(cur);
    steps.push(cur);
  }
  return { value: cur, steps };
}

function numCoreBase(n) {
  return n === 11 ? 2 : n === 22 ? 4 : n === 33 ? 6 : n;
}

function numIsVowelAt(word, idx) {
  const ch = word[idx];
  if (NUM_VOWELS.has(ch)) return true;
  if (ch !== 'y') return false;
  // In Vietnamese names (Ly, Vy, My, Thuy, Quynh...), Y acts as a vowel unless adjacent to another vowel as glide
  const prev = word[idx - 1];
  const next = word[idx + 1];
  if (prev && NUM_VOWELS.has(prev)) return false;
  if (next && NUM_VOWELS.has(next)) return false;
  return true;
}

const NUMEROLOGY_NUMBERS = {
  1: {
    number: 1,
    code: 'Số 1',
    title: 'Người Tiên Phong & Độc Lập',
    archetype: 'Khởi xướng · Bản lĩnh · Dẫn đầu',
    keywords: 'Tự chủ · Sáng tạo mục tiêu · Quyết đoán',
    summary:
      'Con số 1 đại diện cho nguồn năng lượng khởi nguyên, ý chí tự lập mạnh mẽ và khát khao tự mình tạo dựng dấu ấn riêng. Bạn thường có chính kiến rõ ràng, thích đi đầu mở lối thay vì lặp lại lối mòn quen thuộc.',
    deepReading:
      'Trong công việc lẫn đời sống, người mang năng lượng số 1 tỏa sáng nhất khi được giao quyền tự chủ và có mục tiêu rõ ràng để chinh phục. Bạn học rất nhanh qua trải nghiệm thực tế và có khả năng truyền động lực cho người xung quanh bằng chính tinh thần dám nghĩ dám làm của mình.',
    strengths: [
      'Quyết đoán, chủ động nhận trách nhiệm và không ngại bắt đầu từ con số không.',
      'Tư duy độc lập, giàu sáng kiến thực tế và kiên trì theo đuổi mục tiêu cá nhân.',
      'Có khí chất dẫn dắt tự nhiên khi đứng trước tình huống cần người định hướng.',
    ],
    lessons: [
      'Học cách lắng nghe và phân quyền thay vì ôm đồm mọi việc một mình.',
      'Tiết chế cái tôi khi góp ý để giữ hòa khí với đồng nghiệp và người thân.',
      'Biết nghỉ ngơi đúng lúc, tránh tạo áp lực hoàn hảo quá mức cho bản thân.',
    ],
    career: 'Quản lý dự án, khởi nghiệp, lãnh đạo đội nhóm, thiết kế chiến lược, kinh doanh độc lập hoặc chuyên gia đầu ngành.',
    love: 'Yêu chân thành, thích che chở và rõ ràng; hạnh phúc nhất bên người bạn đời tôn trọng không gian tự chủ và cùng chung chí hướng phát triển.',
    destinyShort: 'Sứ mệnh mở lối, khởi tạo chuẩn mực mới và truyền cảm hứng tự lực cho tập thể.',
    soulShort: 'Nội tâm khao khát được công nhận năng lực riêng, tự do lựa chọn con đường sống của chính mình.',
    luckyVibe: 'Đỏ trầm, vàng hổ phách · Hợp khởi sự việc mới vào sáng sớm.',
  },
  10: {
    number: 10,
    code: 'Số 10',
    title: 'Người Tự Tin & Bán Hàng Xuất Sắc',
    archetype: 'Tự tin · Hòa nhã · Thông minh',
    keywords: 'Tinh tế · Bán hàng · Vui vẻ',
    summary:
      'Số 10 (hệ Quỳnh Hương) đại diện cho sự tự tin, hòa nhã, thông minh và vui vẻ, với sự tinh tế đặc biệt và khả năng bán hàng xuất sắc. Đây là con số được giữ nguyên, không rút gọn thành 1 — theo hệ khác, số này được ghi là 1.',
    deepReading:
      'Trong công việc lẫn đời sống, người mang năng lượng số 10 tỏa sáng nhất khi được giao tiếp, kết nối và thuyết phục người khác — khả năng bán hàng và ngoại giao là điểm mạnh tự nhiên. Bạn học rất nhanh qua trải nghiệm thực tế và dễ tạo thiện cảm nhờ sự vui vẻ, tinh tế của mình.',
    strengths: [
      'Tự tin, hòa nhã và thông minh, tạo thiện cảm nhanh với người đối diện.',
      'Tinh tế trong giao tiếp, có khả năng bán hàng xuất sắc.',
      'Vui vẻ, linh hoạt và dễ thích nghi với môi trường mới.',
    ],
    lessons: [
      'Học cách kiên nhẫn đi tới cùng việc đã bắt đầu thay vì chỉ thích mở đầu mới.',
      'Tiết chế quyết định bốc đồng khi cảm xúc đang cao.',
      'Biết lắng nghe sâu thay vì chỉ thuyết phục người khác.',
    ],
    career: 'Bán hàng, kinh doanh độc lập, ngoại giao, chăm sóc khách hàng, tư vấn hoặc các vai trò cần giao tiếp và thuyết phục.',
    love: 'Trong tình cảm, bạn hòa nhã, vui vẻ và chân thành; hạnh phúc nhất bên người bạn đời tôn trọng sự tự do và cùng bạn phát triển.',
    destinyShort: 'Sứ mệnh mở lối bằng giao tiếp và kinh doanh, truyền cảm hứng tự lực cho tập thể.',
    soulShort: 'Nội tâm khao khát được công nhận năng lực riêng, tự do lựa chọn con đường sống của chính mình.',
    luckyVibe: 'Vàng đất cổ, vàng champagne · Hợp khởi sự việc mới vào buổi sáng.',
  },
  2: {
    number: 2,
    code: 'Số 2',
    title: 'Người Kết Nối & Hòa Giải',
    archetype: 'Tinh tế · Đồng cảm · Hợp tác',
    keywords: 'Lắng nghe · Ngoại giao · Trực giác ấm áp',
    summary:
      'Con số 2 mang tần số của sự dịu dàng, nhạy cảm và khả năng thấu hiểu sâu sắc cảm xúc người khác. Bạn là chất keo gắn kết tập thể, luôn ưu tiên giải pháp hài hòa và xây dựng niềm tin bền lâu.',
    deepReading:
      'Sức mạnh của số 2 không nằm ở sự ồn ào mà ở khả năng quan sát tinh tế từng chi tiết nhỏ. Bạn dễ nhận ra tâm trạng chưa nói thành lời của đối phương, nhờ vậy rất có duyên với các vai trò cố vấn, chăm sóc khách hàng, đối tác chiến lược và giữ lửa cho tổ ấm.',
    strengths: [
      'Khả năng lắng nghe sâu, khéo léo dung hòa những quan điểm trái chiều.',
      'Trực giác tốt, chu đáo và giữ chữ tín trong các mối quan hệ hợp tác.',
      'Tạo cảm giác an toàn, ấm áp cho gia đình, bạn bè và đồng đội.',
    ],
    lessons: [
      'Tập nói "không" nhẹ nhàng nhưng dứt khoát để không hy sinh bản thân quá mức.',
      'Tin vào quyết định của chính mình thay vì chần chừ chờ sự đồng thuận từ tất cả mọi người.',
      'Chăm sóc ranh giới cảm xúc để tránh bị ảnh hưởng bởi năng lượng tiêu cực xung quanh.',
    ],
    career: 'Tư vấn, nhân sự, ngoại giao, tâm lý, giáo dục, chăm sóc sức khỏe, cộng sự điều hành hoặc nghệ thuật tinh tế.',
    love: 'Chung thủy, giàu tình cảm và đề cao sự sẻ chia tinh thần; cần một mối quan hệ ấm áp, tinh tế và biết trân trọng sự quan tâm nhỏ bé mỗi ngày.',
    destinyShort: 'Sứ mệnh xây cầu nối, lan tỏa sự hòa hợp và nâng đỡ người khác bằng lòng trắc ẩn.',
    soulShort: 'Nội tâm mong mỏi một cuộc sống bình yên, yêu thương chân thành và được thấu hiểu sâu sắc.',
    luckyVibe: 'Kem ngà, xanh ngọc dịu · Hợp không gian ấm cúng, trò chuyện 1-1.',
  },
  3: {
    number: 3,
    code: 'Số 3',
    title: 'Người Sáng Tạo & Truyền Cảm Hứng',
    archetype: 'Lạc quan · Biểu đạt · Nghệ thuật',
    keywords: 'Hoạt ngôn · Ý tưởng dồi dào · Niềm vui sống',
    summary:
      'Con số 3 là biểu tượng của ngôn từ, óc thẩm mỹ và nguồn năng lượng tươi sáng. Bạn có khả năng kể chuyện cuốn hút, giàu trí tưởng tượng và thường mang lại bầu không khí sinh động ở bất cứ nơi đâu mình xuất hiện.',
    deepReading:
      'Người mang năng lượng số 3 phát triển rực rỡ nhất khi được bày tỏ suy nghĩ, sáng tạo nội dung hoặc làm công việc có tính tương tác cao. Sự linh hoạt và khiếu hài hước tự nhiên giúp bạn biến những vấn đề khô khan trở nên gần gũi, dễ tiếp nhận hơn.',
    strengths: [
      'Khả năng giao tiếp, thuyết trình và diễn đạt ý tưởng sinh động, giàu cảm xúc.',
      'Óc sáng tạo linh hoạt, dễ nhìn ra góc tiếp cận mới mẻ và giàu tính thẩm mỹ.',
      'Tinh thần lạc quan, dễ kết giao và truyền năng lượng tích cực cho cộng đồng.',
    ],
    lessons: [
      'Rèn tính kỷ luật hoàn thành từng việc đến nơi đến chốn thay vì chạy theo quá nhiều ý tưởng cùng lúc.',
      'Quản lý cảm xúc nhất thời và tránh nói quá nhanh khi đang phấn khích hoặc căng thẳng.',
      'Dành khoảng lặng để nạp lại chiều sâu nội tâm thay vì luôn phải làm vui lòng mọi người.',
    ],
    career: 'Truyền thông, tiếp thị, sáng tạo nội dung, thiết kế, giảng dạy, nghệ thuật biểu diễn, viết lách hoặc kinh doanh dịch vụ.',
    love: 'Lãng mạn, thích những cuộc trò chuyện thú vị và trải nghiệm mới mẻ cùng nhau; cần đối phương biết lắng nghe và trân trọng nét hồn nhiên của bạn.',
    destinyShort: 'Sứ mệnh lan tỏa niềm vui, vẻ đẹp và tiếng nói sáng tạo tích cực đến số đông.',
    soulShort: 'Nội tâm khao khát được tự do biểu đạt cái đẹp, sáng tạo và sống trọn từng khoảnh khắc vui tươi.',
    luckyVibe: 'Vàng champagne, cam san hô · Hợp sáng tạo, gặp gỡ và viết lách.',
  },
  4: {
    number: 4,
    code: 'Số 4',
    title: 'Người Xây Nền Tảng & Kỷ Luật',
    archetype: 'Vững chắc · Thực tế · Đáng tin cậy',
    keywords: 'Tổ chức · Bền bỉ · Chú trọng chất lượng',
    summary:
      'Con số 4 đại diện cho tính hệ thống, sự chăm chỉ và nền móng vững vàng. Bạn coi trọng thực tế hơn lời hứa suông, thích làm việc có quy trình rõ ràng và luôn hướng đến giá trị bền vững theo thời gian.',
    deepReading:
      'Trong tập thể, người số 4 là trụ cột đáng tin cậy — người biến ý tưởng bay bổng thành kế hoạch cụ thể và kết quả đo đếm được. Thành công của bạn thường đến theo kiểu "chậm mà chắc", tích lũy uy tín từng bước một và giữ vững rất lâu.',
    strengths: [
      'Kỷ luật cao, quản lý quy trình, chi tiết và thời gian cực kỳ chỉn chu.',
      'Trung thực, giữ lời hứa và có trách nhiệm sâu sắc với gia đình cũng như công việc.',
      'Kiên định trước thử thách, đủ sức bền để xây dựng sự nghiệp đường dài.',
    ],
    lessons: [
      'Mở lòng với những cách làm mới linh hoạt hơn thay vì quá cứng nhắc với khuôn mẫu cũ.',
      'Đừng để nỗi lo an toàn kìm hãm những cơ hội đổi mới đã được tính toán kỹ.',
      'Tập thư giãn, tận hưởng thành quả thay vì chỉ mải mê làm việc không ngừng nghỉ.',
    ],
    career: 'Kỹ thuật, kiến trúc, tài chính – kế toán, vận hành, quản trị chất lượng, pháp lý, công nghệ hoặc xây dựng hệ thống.',
    love: 'Thể hiện tình yêu qua hành động chăm sóc thiết thực và sự chung thủy vững bền; nên chia sẻ thêm lời nói ấm áp để đối phương cảm nhận rõ tấm lòng bạn.',
    destinyShort: 'Sứ mệnh kiến tạo trật tự, quy chuẩn và những công trình bền vững mang lại an tâm cho mọi người.',
    soulShort: 'Nội tâm khao khát sự ổn định, minh bạch và cảm giác mọi thứ được sắp đặt gọn gàng, đáng tin.',
    luckyVibe: 'Xanh lục bảo, nâu gỗ ấm · Hợp lập kế hoạch và củng cố tài sản.',
  },
  5: {
    number: 5,
    code: 'Số 5',
    title: 'Người Tự Do & Thích Nghi Linh Hoạt',
    archetype: 'Trải nghiệm · Đổi mới · Đa tài',
    keywords: 'Khám phá · Nhạy bén · Bứt phá giới hạn',
    summary:
      'Con số 5 mang nhịp điệu năng động của sự tự do, dịch chuyển và khám phá. Bạn thích học hỏi điều mới, phản ứng nhanh trước thay đổi và thường cảm thấy tràn đầy sinh lực khi cuộc sống có nhiều màu sắc trải nghiệm.',
    deepReading:
      'Người mang năng lượng số 5 rất khó bị bó buộc trong những quy trình lặp đi lặp lại nhàm chán. Bạn có duyên với giao thương, công nghệ mới, du lịch, đối ngoại và các môi trường thay đổi nhanh — nơi sự nhạy bén và khả năng xoay xở linh hoạt của bạn trở thành lợi thế vượt trội.',
    strengths: [
      'Thích nghi cực nhanh với môi trường mới, tư duy cởi mở và giàu tò mò tích cực.',
      'Đa kỹ năng, giao tiếp tự nhiên và dễ kết nối mạng lưới quan hệ rộng khắp.',
      'Dám thay đổi, dám thử nghiệm để mở ra bước ngoặt mới cho bản thân.',
    ],
    lessons: [
      'Giữ sự kiên trì ở chặng nước rút thay vì dễ chán khi công việc bước vào giai đoạn lặp lại.',
      'Thiết lập kỷ luật tài chính và lịch sinh hoạt cơ bản để sự tự do đi cùng bền vững.',
      'Cân nhắc kỹ hậu quả dài hạn trước những quyết định bốc đồng theo cảm hứng nhất thời.',
    ],
    career: 'Kinh doanh phát triển thị trường, du lịch, truyền thông số, thương mại, tư vấn đổi mới, công việc tự do hoặc đa quốc gia.',
    love: 'Cần sự tôn trọng tự do cá nhân và cảm giác đồng hành như hai người bạn tri kỷ cùng khám phá thế giới; sự gò bó quá mức dễ khiến bạn thu mình.',
    destinyShort: 'Sứ mệnh mang lại làn gió đổi mới, kết nối đa văn hóa và thúc đẩy tiến bộ linh hoạt.',
    soulShort: 'Nội tâm khát khao tự do trải nghiệm, học hỏi không ngừng và sống một đời rộng mở.',
    luckyVibe: 'Xanh ngọc lam, bạc ánh kim · Hợp di chuyển, mở rộng quan hệ.',
  },
  6: {
    number: 6,
    code: 'Số 6',
    title: 'Người Chăm Sóc & Kiến Tạo Tổ Ấm',
    archetype: 'Yêu thương · Trách nhiệm · Thẩm mỹ',
    keywords: 'Gia đình · Bảo bọc · Chu đáo',
    summary:
      'Con số 6 gắn liền với trái tim nhân hậu, tinh thần trách nhiệm với gia đình và gu thẩm mỹ tinh tế. Bạn luôn muốn mang lại sự ấm no, hài hòa và vẻ đẹp chỉn chu cho những người mình yêu quý.',
    deepReading:
      'Người số 6 thường sớm có tư duy chín chắn và hay trở thành điểm tựa tinh thần cho người thân hoặc đồng nghiệp. Bên cạnh lòng vị tha, bạn còn có con mắt nhạy cảm với cái đẹp, không gian sống và chất lượng dịch vụ, giúp bạn dễ thành công trong các lĩnh vực chăm sóc con người và nâng tầm trải nghiệm sống.',
    strengths: [
      'Tận tâm, giàu lòng nhân ái và sẵn sàng gánh vác vì lợi ích chung của gia đình/tập thể.',
      'Gu thẩm mỹ ấm áp, tinh tế trong việc chăm chút không gian và dịch vụ.',
      'Tạo dựng được sự tín nhiệm lâu dài nhờ phong thái chín chắn, chân thành.',
    ],
    lessons: [
      'Phân biệt giữa "yêu thương nâng đỡ" và "lo lắng kiểm soát hộ" người khác.',
      'Chăm sóc sức khỏe và niềm vui của chính mình trước khi cạn năng lượng vì mọi người.',
      'Học cách chấp nhận sự chưa hoàn hảo để lòng nhẹ nhàng và bao dung hơn.',
    ],
    career: 'Giáo dục, y tế – dưỡng sinh, thiết kế nội thất, ẩm thực, quản trị nhân sự, dịch vụ khách hàng cao cấp hoặc kinh doanh gia đình.',
    love: 'Sâu sắc, đặt gia đình làm trọng tâm và luôn muốn vun vén tổ ấm; hạnh phúc trọn vẹn khi sự hy sinh của bạn được đối phương ghi nhận và đáp lại ấm áp.',
    destinyShort: 'Sứ mệnh nuôi dưỡng, chữa lành và xây dựng môi trường sống ấm áp, giàu tình người.',
    soulShort: 'Nội tâm mong mỏi gia đình yên ấm, những người thân yêu hạnh phúc và cuộc sống hài hòa, đẹp đẽ.',
    luckyVibe: 'Hồng phấn trầm, vàng ấm · Hợp chăm chút nhà cửa và gắn kết người thân.',
  },
  7: {
    number: 7,
    code: 'Số 7',
    title: 'Người Chiêm Nghiệm & Đào Sâu Tri Thức',
    archetype: 'Trí tuệ · Phân tích · Chiều sâu',
    keywords: 'Nghiên cứu · Trực giác sắc bén · Độc lập tư duy',
    summary:
      'Con số 7 đại diện cho chiều sâu trí tuệ, khả năng phân tích sắc sảo và nhu cầu tìm hiểu bản chất cốt lõi của mọi sự việc. Bạn không dễ tin theo số đông mà luôn muốn tự mình kiểm chứng và chiêm nghiệm.',
    deepReading:
      'Người mang năng lượng số 7 thường có thế giới nội tâm phong phú, yêu thích học hỏi chuyên sâu và cần những khoảng không gian yên tĩnh để suy nghĩ thấu đáo. Khi kết hợp được tư duy logic với trực giác nhạy bén, bạn trở thành chuyên gia, cố vấn hoặc nhà nghiên cứu có tầm nhìn rất sâu sắc.',
    strengths: [
      'Khả năng quan sát, phân tích gốc rễ vấn đề và học chuyên sâu vượt trội.',
      'Điềm tĩnh, sâu sắc, giữ được sự tỉnh táo giữa những ồn ào nhất thời.',
      'Trực giác tinh tường và khả năng tự chiêm nghiệm để trưởng thành nhanh qua biến cố.',
    ],
    lessons: [
      'Mở lòng chia sẻ cảm xúc với người đáng tin thay vì giữ mọi suy tư trong lòng quá lâu.',
      'Tránh suy nghĩ quá mức (overthinking) dẫn đến trì hoãn bước hành động thực tế.',
      'Tin tưởng vào sự kết nối ấm áp của cộng đồng thay vì thu mình cô lập.',
    ],
    career: 'Nghiên cứu, khoa học dữ liệu, công nghệ, tư vấn chiến lược, giáo dục chuyên sâu, viết sách, luật hoặc chiêm nghiệm văn hóa.',
    love: 'Coi trọng sự đồng điệu trí tuệ và chiều sâu tâm hồn; cần người bạn đời tôn trọng khoảng lặng riêng và trò chuyện chân thành, không hời hợt.',
    destinyShort: 'Sứ mệnh khai mở tri thức, soi sáng bản chất sự thật và chia sẻ minh triết thực tế.',
    soulShort: 'Nội tâm khao khát sự tĩnh lặng, hiểu biết sâu xa và sống đúng với giá trị chân thật bên trong.',
    luckyVibe: 'Tím than, xanh dương sâu · Hợp đọc sách, nghiên cứu và thiền định.',
  },
  8: {
    number: 8,
    code: 'Số 8',
    title: 'Người Điều Hành & Kiến Tạo Thịnh Vượng',
    archetype: 'Tầm nhìn · Thực thi · Tài chính',
    keywords: 'Quản trị · Bản lĩnh lớn · Thành tựu thực tế',
    summary:
      'Con số 8 là biểu tượng của năng lực tổ chức quy mô lớn, tư duy tài chính nhạy bén và ý chí vươn tới thành tựu rõ rệt. Bạn có tầm nhìn bao quát và khả năng chịu áp lực cao để biến mục tiêu lớn thành hiện thực.',
    deepReading:
      'Người mang năng lượng số 8 thường sớm quan tâm đến sự độc lập tài chính, vị thế và hiệu quả thực tế. Cuộc đời số 8 thường đi qua những bài học rèn bản lĩnh về quyền lực và tiền bạc — càng giữ được tâm công bằng, minh bạch và chia sẻ giá trị với cộng đồng, thành quả của bạn càng vững bền.',
    strengths: [
      'Tư duy chiến lược, nhạy bén với cơ hội kinh doanh, quản trị nguồn lực và tài chính.',
      'Bản lĩnh vững vàng, quyết liệt và có khả năng xoay chuyển tình thế khó.',
      'Chủ động tạo giá trị lớn cho tập thể và bảo đảm cuộc sống sung túc cho người thân.',
    ],
    lessons: [
      'Cân bằng giữa tham vọng sự nghiệp với sức khỏe và thời gian chất lượng cho gia đình.',
      'Mềm mại hơn trong cách thể hiện cảm xúc để người gần gũi không thấy bạn quá khô khan.',
      'Đặt đạo đức và lợi ích lâu dài lên trên cái lợi ngắn hạn để giữ nền tảng vững chắc.',
    ],
    career: 'Điều hành doanh nghiệp, tài chính – đầu tư, bất động sản, kinh doanh quy mô lớn, quản trị dự án hoặc cố vấn chiến lược.',
    love: 'Thể hiện sự nghiêm túc qua trách nhiệm và sự bảo bọc vững chắc; cần người đồng hành hiểu áp lực công việc và cùng nhau chia sẻ tầm nhìn cuộc sống.',
    destinyShort: 'Sứ mệnh xây dựng sự thịnh vượng bền vững và quản trị nguồn lực tạo ích lợi rộng lớn.',
    soulShort: 'Nội tâm mong muốn làm chủ cuộc đời, đạt thành tựu xứng đáng và có đủ nguồn lực bảo vệ người mình thương.',
    luckyVibe: 'Vàng đồng, đỏ đô hoàng gia · Hợp đàm phán, đầu tư và đặt mục tiêu lớn.',
  },
  9: {
    number: 9,
    code: 'Số 9',
    title: 'Người Nhân Văn & Tầm Nhìn Cộng Đồng',
    archetype: 'Bao dung · Lý tưởng · Phụng sự',
    keywords: 'Rộng lượng · Chín chắn · Lan tỏa giá trị tốt đẹp',
    summary:
      'Con số 9 hội tụ sự trưởng thành, lòng trắc ẩn rộng mở và khao khát sống một cuộc đời có ý nghĩa vượt lên trên lợi ích cá nhân. Bạn thường có góc nhìn bao dung, dễ thấu cảm với nhiều hoàn cảnh khác nhau.',
    deepReading:
      'Người số 9 có sức hút tự nhiên từ sự chân thành, khí chất chín chắn và lý tưởng đẹp. Bạn thường phát huy tối đa giá trị khi công việc gắn với giáo dục, chữa lành, nghệ thuật nhân văn hoặc tạo tác động tích cực cho cộng đồng. Học cách khép lại nhẹ nhàng những điều đã qua sẽ giúp con đường của bạn ngày càng thanh thản.',
    strengths: [
      'Tấm lòng rộng lượng, giàu lòng trắc ẩn và có tầm nhìn hướng tới giá trị bền lâu.',
      'Trưởng thành về nhận thức, dễ trở thành người truyền cảm hứng hoặc điểm tựa tinh thần.',
      'Có năng khiếu kết hợp giữa lý tưởng cao đẹp với nghệ thuật, giáo dục hoặc cộng đồng.',
    ],
    lessons: [
      'Học cách buông bỏ quá khứ hoặc những mối quan hệ đã hết duyên một cách thanh thản.',
      'Chú trọng tính thực tế và ranh giới tài chính khi giúp đỡ người khác để không bị thiệt thòi.',
      'Kiên nhẫn với chính mình, không tự trách khi chưa thể giải quyết mọi nỗi khổ quanh mình.',
    ],
    career: 'Giáo dục, hoạt động xã hội, nghệ thuật nhân văn, y tế, truyền thông giá trị, cố vấn phát triển con người hoặc lãnh đạo bền vững.',
    love: 'Yêu sâu đậm, bao dung và hướng đến sự đồng điệu lý tưởng sống; cần học cách chia sẻ nhu cầu riêng của bản thân chứ không chỉ cho đi một chiều.',
    destinyShort: 'Sứ mệnh lan tỏa lòng nhân ái, nâng đỡ cộng đồng và để lại di sản tinh thần tốt đẹp.',
    soulShort: 'Nội tâm khao khát sống trọn vẹn ý nghĩa, mang lại điều thiện lành và được kết nối bằng trái tim chân thật.',
    luckyVibe: 'Đỏ ruby, vàng ánh kim · Hợp chia sẻ tri thức và hoạt động cộng đồng.',
  },
  11: {
    number: 11,
    code: 'Số Bậc Thầy 11/2',
    title: 'Người Khai Sáng & Trực Giác Bậc Thầy',
    archetype: 'Trực giác cao · Cảm hứng · Tinh tế (Nền tảng 2)',
    keywords: 'Nhạy bén tâm linh · Tầm nhìn sáng · Truyền động lực',
    summary:
      'Số Bậc Thầy 11/2 khuếch đại trọn vẹn sự tinh tế, đồng cảm của số 2 cùng tầm nhìn khai mở và trực giác đặc biệt nhạy bén. Bạn thường cảm nhận được xu hướng tương lai sớm hơn số đông và có khả năng chạm tới trái tim người nghe.',
    deepReading:
      'Người mang số 11/2 sống với biên độ cảm xúc và cảm hứng rất sâu. Khi giữ được đôi chân vững vàng trên mặt đất thông qua thói quen sinh hoạt điều độ và hành động cụ thể, trực giác của bạn trở thành la bàn cực kỳ sáng suốt giúp dẫn lối cho cả bản thân lẫn nhiều người xung quanh.',
    strengths: [
      'Trực giác cực nhạy, dễ nắm bắt tinh thần cốt lõi và cảm xúc sâu của con người.',
      'Có năng lực truyền cảm hứng tự nhiên bằng sự chân thành và góc nhìn giàu chiều sâu.',
      'Khả năng sáng tạo nghệ thuật, tư vấn và kết nối tâm hồn rất đặc biệt.',
    ],
    lessons: [
      'Chuyển hóa cảm hứng lớn thành từng bước hành động thực tế thay vì chỉ giữ trong suy nghĩ.',
      'Bảo vệ sự bình an thần kinh: ngủ đủ giấc, hạn chế quá tải cảm xúc và tránh lo âu thái quá.',
      'Tin vào giá trị bản thân thay vì quá nhạy cảm với lời nhận xét bên ngoài.',
    ],
    career: 'Cố vấn, giảng dạy, nghệ thuật sáng tạo, tâm lý – khai vấn, truyền thông giá trị hoặc lãnh đạo truyền cảm hứng.',
    love: 'Khao khát sự thấu hiểu tâm hồn sâu sắc; hạnh phúc bên người bạn đời điềm tĩnh, chân thành và tạo cảm giác vững chãi.',
    destinyShort: 'Sứ mệnh khai mở góc nhìn sáng, kết nối con người bằng lòng trắc ẩn và cảm hứng tích cực.',
    soulShort: 'Nội tâm khát khao sống đúng với trực giác chân thật và mang lại ánh sáng ấm áp cho người khác.',
    luckyVibe: 'Trắng ngọc trai, vàng nhạt · Hợp thiền tĩnh, sáng tác và cố vấn.',
  },
  22: {
    number: 22,
    code: 'Số Bậc Thầy 22/4',
    title: 'Kiến Trúc Sư Bậc Thầy & Tầm Nhìn Lớn',
    archetype: 'Hoài bão lớn · Thực thi vững · Kiến tạo (Nền tảng 4)',
    keywords: 'Hiện thực hóa ước mơ · Quy mô lớn · Kỷ luật thép',
    summary:
      'Số Bậc Thầy 22/4 kết hợp trực giác tầm xa với năng lực xây dựng hệ thống vững chắc của số 4. Bạn có tiềm năng biến những ý tưởng lớn lao, mang ích lợi lâu dài thành công trình hoặc tổ chức thực tế.',
    deepReading:
      'Điểm mạnh đáng quý của số 22/4 là vừa biết mơ lớn vừa biết làm thật. Áp lực tự đặt ra cho bản thân đôi khi khá cao, nhưng nếu biết chia hành trình lớn thành từng cột mốc vừa sức và xây dựng đội ngũ đồng hành tin cậy, bạn có thể tạo ra dấu ấn sự nghiệp rất đáng nể.',
    strengths: [
      'Tư duy hệ thống quy mô lớn, kết nối tốt giữa tầm nhìn chiến lược và chi tiết thực thi.',
      'Sức bền, bản lĩnh và tinh thần trách nhiệm cao với những mục tiêu dài hạn.',
      'Khả năng tổ chức nguồn lực và tạo ra giá trị bền vững cho cộng đồng.',
    ],
    lessons: [
      'Tránh tự tạo áp lực quá nặng khiến bản thân kiệt sức hoặc trì hoãn vì sợ chưa hoàn hảo.',
      'Học cách tin tưởng cộng sự và chia nhỏ kế hoạch lớn thành từng bước khả thi.',
      'Dành thời gian tận hưởng niềm vui giản dị bên người thân.',
    ],
    career: 'Kiến trúc sư hệ thống, sáng lập doanh nghiệp, quản trị dự án quy mô lớn, công nghệ, tài chính hoặc phát triển hạ tầng.',
    love: 'Nghiêm túc, bền bỉ và hướng tới xây dựng tương lai vững chắc chung; cần người đồng hành biết chia sẻ áp lực và giữ sự ấm áp trong tổ ấm.',
    destinyShort: 'Sứ mệnh kiến tạo công trình, hệ thống hoặc giá trị thực tế có sức sống lâu dài.',
    soulShort: 'Nội tâm mong muốn để lại dấu ấn hữu ích, vững bền và sống một cuộc đời có tầm vóc rõ ràng.',
    luckyVibe: 'Xanh ngọc bích, vàng đồng cổ · Hợp hoạch định dài hạn và khởi tạo dự án lớn.',
  },
  33: {
    number: 33,
    code: 'Số Bậc Thầy 33/6',
    title: 'Người Chữa Lành & Lan Tỏa Yêu Thương',
    archetype: 'Lòng nhân ái · Giáo dục · Nâng đỡ (Nền tảng 6)',
    keywords: 'Trái tim rộng mở · Sáng tạo chữa lành · Phụng sự',
    summary:
      'Số Bậc Thầy 33/6 nâng tầm sự ấm áp, trách nhiệm của số 6 kết hợp với khả năng truyền cảm hứng của số 3. Bạn mang nguồn năng lượng chữa lành nhẹ nhàng, dễ làm dịu nỗi lo của người khác và hướng mọi người về điều tử tế.',
    deepReading:
      'Người mang số 33/6 thường tỏa sáng nhất khi kết hợp lòng nhân ái với sáng tạo, giảng dạy hoặc chăm sóc cộng đồng. Bài học cốt lõi của bạn là giữ ranh giới lành mạnh để tình yêu thương luôn đi kèm sự tỉnh táo, vừa giúp được người khác tự đứng vững vừa giữ bình an cho chính mình.',
    strengths: [
      'Trái tim ấm áp, giàu lòng vị tha và khả năng nâng đỡ tinh thần người khác rất tự nhiên.',
      'Kết hợp hài hòa giữa óc thẩm mỹ, ngôn từ dịu dàng và tinh thần trách nhiệm.',
      'Dễ thu hút sự yêu mến, tin cậy từ gia đình, học trò và cộng đồng.',
    ],
    lessons: [
      'Không tự nhận trách nhiệm chữa lành thay cho tất cả mọi người xung quanh.',
      'Biết chăm sóc nhu cầu cảm xúc và tài chính của riêng mình một cách công bằng.',
      'Giữ sự thực tế khi đặt niềm tin để tránh bị tổn thương vì kỳ vọng quá cao.',
    ],
    career: 'Giáo dục, nghệ thuật chữa lành, y tế – chăm sóc sức khỏe, cố vấn gia đình, hoạt động cộng đồng hoặc sáng tạo nhân văn.',
    love: 'Sâu sắc, dịu dàng và tận tụy; viên mãn nhất khi ở bên người biết trân quý tấm lòng bạn và cùng bạn vun đắp mái ấm bình an.',
    destinyShort: 'Sứ mệnh truyền trao yêu thương tỉnh thức, giáo dục và nâng đỡ cộng đồng bằng sự tử tế.',
    soulShort: 'Nội tâm khát khao thấy người thân và cộng đồng bình an, được sống trong bầu không khí chan hòa.',
    luckyVibe: 'Vàng ánh dương, hồng trầm · Hợp giảng dạy, chăm sóc và gắn kết.',
  },
};

const NUMEROLOGY_PERSONAL_YEARS = {
  1: {
    yearNum: 1,
    shortTitle: 'Năm Khởi Đầu & Gieo Hạt Mới',
    headline: 'Mở chu kỳ 9 năm mới — Chủ động định hướng, dám bước ra khỏi vùng an toàn',
    summary:
      'Năm Cá Nhân số 1 là trang giấy mới tinh mở đầu cho cả chu kỳ 9 năm tiếp theo. Năng lượng năm này ủng hộ sự chủ động, thử nghiệm hướng đi mới, nâng cấp hình ảnh cá nhân và gieo những hạt giống mục tiêu mà bạn muốn gặt hái trong nhiều năm tới.',
    career:
      'Rất thuận để khởi động dự án mới, chuyển hướng công việc đã ấp ủ, đề xuất ý tưởng riêng hoặc xây dựng thương hiệu cá nhân. Đừng chờ mọi điều kiện thật hoàn hảo mới bắt đầu — hành động sớm với kế hoạch gọn gàng sẽ tạo đà rất mạnh.',
    finance:
      'Tài chính năm 1 thiên về "đầu tư cho nền móng" (học kỹ năng mới, công cụ làm việc, dự án khởi đầu). Nên tách bạch rõ quỹ dự phòng an toàn với phần vốn thử nghiệm để luôn giữ tâm thế tự tin.',
    love:
      'Với người độc thân, sự tự tin và năng lượng mới mẻ giúp bạn dễ gặp mối nhân duyên thú vị qua môi trường mới. Với các cặp đôi, đây là năm làm mới nhịp sống chung, thống nhất mục tiêu tương lai thay vì lặp lại thói quen cũ.',
    health:
      'Năng lượng dồi dào nhưng dễ hăng hái quá mức gây thiếu ngủ. Xây dựng một thói quen thể chất mới ngay từ đầu năm sẽ theo bạn bền bỉ suốt nhiều năm sau.',
    cycleRole: 'Khởi phát hạt giống',
  },
  2: {
    yearNum: 2,
    shortTitle: 'Năm Kết Nối, Kiên Nhẫn & Bồi Đắp',
    headline: 'Nuôi dưỡng hạt giống đã gieo — Hợp tác khéo léo, lắng nghe trực giác và bền bỉ',
    summary:
      'Sau nhịp khởi động mạnh của năm 1, Năm Cá Nhân số 2 mời bạn chậm lại một nhịp để chăm chút chi tiết, củng cố quan hệ đối tác và để những kế hoạch đã gieo có thời gian bén rễ. Thành quả năm 2 đến từ sự tinh tế và hợp tác hơn là đơn độc tranh đua.',
    career:
      'Ưu thế lớn nhất năm nay nằm ở làm việc nhóm, tìm quý nhân hoặc cộng sự ăn ý và hoàn thiện chất lượng sản phẩm/dịch vụ. Nếu tiến độ có lúc hơi chậm, đừng nóng vội phá bỏ — sự kiên trì âm thầm đang tích lũy uy tín rất đẹp cho bạn.',
    finance:
      'Phù hợp tích lũy đều đặn, rà soát hợp đồng, điều khoản hợp tác và tránh quyết định tài chính theo cảm xúc nhất thời. Những nguồn thu bền vững thường đến qua giới thiệu từ mối quan hệ tin cậy.',
    love:
      'Một năm rất giàu cảm xúc và đề cao sự gắn kết chân thành. Đây là thời điểm đẹp để lắng nghe sâu hơn, hàn gắn hiểu lầm cũ hoặc tiến thêm một bước nghiêm túc trong chuyện tình cảm.',
    health:
      'Tâm trạng dễ nhạy cảm hơn thường lệ; ưu tiên giấc ngủ chất lượng, các bài tập nhẹ nhàng (đi bộ, yoga, hít thở) và hạn chế ôm đồm cảm xúc của người khác.',
    cycleRole: 'Bén rễ & hợp tác',
  },
  3: {
    yearNum: 3,
    shortTitle: 'Năm Sáng Tạo, Mở Rộng & Tỏa Sáng',
    headline: 'Năng lượng biểu đạt bừng nở — Giao tiếp rộng mở, sáng tạo ý tưởng và thu hút cơ hội',
    summary:
      'Năm Cá Nhân số 3 mang bầu không khí tươi sáng, sinh động và giàu cảm hứng. Những nỗ lực âm thầm từ hai năm trước bắt đầu có tiếng vang, mang đến nhiều cuộc gặp gỡ mới, cơ hội truyền thông, học hỏi và niềm vui đời sống.',
    career:
      'Cực kỳ thuận lợi cho thuyết trình, tiếp thị, mở rộng mạng lưới quan hệ, ra mắt sản phẩm sáng tạo hoặc nâng cao kỹ năng giao tiếp. Bí quyết thành công năm 3 là chọn 1–2 trọng tâm rõ ràng để không bị phân tán bởi quá nhiều lời mời hấp dẫn.',
    finance:
      'Dòng tiền linh hoạt, có thêm cơ hội thu nhập từ kỹ năng mềm, sáng tạo hoặc dự án phụ; đồng thời cũng dễ phát sinh chi tiêu cho giao lưu, du lịch và mua sắm cảm hứng — nên đặt ngân sách vui chơi hợp lý.',
    love:
      'Đời sống tình cảm nhiều tiếng cười, dễ nảy nở cảm xúc mới hoặc làm nóng lại sự lãng mạn. Chỉ cần chú ý lắng nghe kỹ khi trao đổi chuyện nghiêm túc để tránh hiểu nhầm do nói quá nhanh.',
    health:
      'Tinh thần phấn chấn giúp sức sống tốt; lưu ý giữ giọng nói, cân bằng lịch giao lưu xã hội và dành các buổi tối yên tĩnh để tái tạo năng lượng.',
    cycleRole: 'Nảy mầm & tỏa sáng',
  },
  4: {
    yearNum: 4,
    shortTitle: 'Năm Xây Nền Móng & Kỷ Luật Bền Vững',
    headline: 'Tập trung tối ưu hệ thống — Làm chắc từng bước để xây bệ phóng dài hạn',
    summary:
      'Năm Cá Nhân số 4 là năm của sự thực tế, ngăn nắp và chăm chỉ có phương pháp. Dù nhịp độ có thể bận rộn và đòi hỏi tính kỷ luật cao hơn, mọi công sức bạn bỏ ra năm nay đều tạo thành nền móng cực kỳ vững chắc cho giai đoạn bứt phá phía trước.',
    career:
      'Rất hợp để chuẩn hóa quy trình, học chứng chỉ chuyên sâu, củng cố vị trí chuyên môn và chứng minh độ tin cậy bằng kết quả rõ ràng. Không cần đường tắt — sự chỉn chu và bền bỉ chính là điểm cộng lớn nhất của bạn năm nay.',
    finance:
      'Năm vàng để lập ngân sách, giảm chi phí thừa, tích lũy tài sản an toàn hoặc lên kế hoạch nhà cửa/tiết kiệm dài hạn. Hạn chế tối đa các kênh đầu cơ rủi ro cao thiếu cơ sở.',
    love:
      'Tình cảm thiên về sự chân thành, thực tế và cam kết lâu dài. Đừng để lịch làm việc dày đặc khiến bạn quên dành những buổi hẹn ấm cúng và lời quan tâm dịu dàng cho người thương.',
    health:
      'Chú trọng xương khớp, cột sống, giờ giấc ăn ngủ đều đặn và khám sức khỏe định kỳ. Một lịch sinh hoạt khoa học sẽ giúp bạn giữ sức bền suốt cả năm.',
    cycleRole: 'Xây nền vững chắc',
  },
  5: {
    yearNum: 5,
    shortTitle: 'Năm Đổi Mới, Dịch Chuyển & Bước Ngoặt',
    headline: 'Gió đổi chiều tích cực — Mở rộng chân trời, đón cơ hội bất ngờ và làm mới bản thân',
    summary:
      'Năm Cá Nhân số 5 là điểm giữa đầy năng lượng của chu kỳ 9 năm, mang đến sự thay đổi, tự do và nhiều trải nghiệm mở mang tầm mắt. Những gì đã quá chật chội sẽ tự nhiên được thay thế bằng cơ hội linh hoạt và phù hợp hơn.',
    career:
      'Có thể xuất hiện bước ngoặt mới: vai trò mới, thị trường mới, chuyển địa điểm, đi công tác nhiều hơn hoặc ứng dụng công nghệ mới vào công việc. Hãy giữ tâm thế cởi mở nhưng vẫn kiểm tra kỹ các cam kết quan trọng trước khi ký kết.',
    finance:
      'Biến động linh hoạt theo cơ hội mới; có thể có khoản thu bất ngờ nhưng cũng dễ chi nhanh cho trải nghiệm hoặc thay đổi nơi ở/phương tiện. Giữ quỹ dự phòng giúp bạn tận hưởng sự tự do mà không lo lắng.',
    love:
      'Nhiều cảm xúc mới mẻ và cơ hội làm mới mối quan hệ qua những chuyến đi hoặc trải nghiệm chung. Với các cặp đôi lâu năm, tôn trọng không gian riêng giúp tình cảm thêm thoáng và bền.',
    health:
      'Năng lượng di chuyển cao; ưu tiên vận động ngoài trời, tránh thức khuya kéo dài và giữ nhịp sinh hoạt điều độ khi thay đổi lịch trình hoặc đi xa.',
    cycleRole: 'Chuyển mình & mở rộng',
  },
  6: {
    yearNum: 6,
    shortTitle: 'Năm Gia Đình, Trách Nhiệm & Hài Hòa',
    headline: 'Chăm chút tổ ấm và giá trị bền lâu — Gắn kết yêu thương, nâng tầm chất lượng sống',
    summary:
      'Sau năm 5 nhiều biến chuyển, Năm Cá Nhân số 6 đưa bạn trở về với những điều ấm áp và cốt lõi nhất: gia đình, mái ấm, trách nhiệm đẹp và những mối quan hệ đáng tin cậy. Bạn dễ cảm thấy rõ ý nghĩa của sự bình yên và gắn bó.',
    career:
      'Thuận lợi cho các công việc mang tính dịch vụ, chăm sóc, đào tạo, quản lý đội nhóm hoặc hợp tác lâu dài. Uy tín và thái độ tận tâm giúp bạn được giao trọng trách hoặc mở rộng tệp khách hàng trung thành.',
    finance:
      'Dòng tiền ổn định và thường gắn với việc đầu tư cho tổ ấm, gia đình, giáo dục hoặc tài sản bền vững. Cân đối hợp lý giữa chăm lo người thân và tích lũy riêng cho tương lai của bạn.',
    love:
      'Một trong những năm đẹp nhất chu kỳ cho chuyện tình cảm nghiêm túc, đính ước, kết hôn, đón tin vui gia đình hoặc làm sâu sắc thêm sự gắn bó trong mái ấm.',
    health:
      'Chú ý cân bằng giữa chăm sóc người khác và tự chăm sóc mình; bữa ăn ấm cúng, không gian sống gọn đẹp và giấc ngủ sâu sẽ nuôi dưỡng tinh thần bạn rất tốt.',
    cycleRole: 'An cư & vun đắp',
  },
  7: {
    yearNum: 7,
    shortTitle: 'Năm Chiêm Nghiệm, Học Sâu & Nâng Tầm Trí Tuệ',
    headline: 'Đi sâu vào chất lượng bên trong — Học hỏi chuyên môn, tinh lọc định hướng và nạp nội lực',
    summary:
      'Năm Cá Nhân số 7 là khoảng lặng quý giá của chu kỳ 9 năm. Thay vì chạy theo số lượng hay sự ồn ào bên ngoài, năm nay khuyến khích bạn nâng cấp tri thức, rà soát chiến lược sống và lắng nghe trực giác để chuẩn bị cho mùa thu hoạch lớn ở năm 8.',
    career:
      'Rất tốt cho học chuyên sâu, nghiên cứu, tinh gọn quy trình, xây dựng năng lực lõi và định vị bản thân như một chuyên gia thực thụ. Tránh so sánh sốt ruột với tốc độ của người khác — chiều sâu bạn tích lũy năm nay cực kỳ đáng giá.',
    finance:
      'Nên quản trị tài chính thận trọng, ưu tiên thanh lọc các khoản chi không cần thiết và đầu tư vào tri thức, kỹ năng sinh lợi dài hạn. Không nên vội vàng rót tiền vào lĩnh vực mình chưa hiểu thấu.',
    love:
      'Đề cao sự chân thành, bình yên và thấu hiểu nội tâm. Dành những buổi trò chuyện sâu nhưng nhẹ nhàng giúp hai người hiểu nhau ở tầng sâu hơn mà không cần ồn ào.',
    health:
      'Rất hợp chăm sóc sức khỏe tinh thần: nghỉ ngơi hợp lý, gần gũi thiên nhiên, viết nhật ký, đọc sách và giải tỏa căng thẳng thần kinh.',
    cycleRole: 'Chiều sâu & tinh lọc',
  },
  8: {
    yearNum: 8,
    shortTitle: 'Năm Thu Hoạch, Thành Tựu & Tài Chính',
    headline: 'Gặt hái thành quả xứng đáng — Nâng tầm vị thế, quyết đoán quản trị và mở rộng nguồn lực',
    summary:
      'Năm Cá Nhân số 8 là năm của kết quả hữu hình, tài chính và sự ghi nhận cho những hạt giống bạn đã chăm chỉ gieo trồng từ năm 1 đến năm 7. Năng lượng năm nay mạnh mẽ, thực tế và thưởng xứng đáng cho sự chuẩn bị nghiêm túc.',
    career:
      'Nhiều cơ hội thăng tiến, đảm nhận vị trí quản lý, ký kết hợp đồng giá trị hoặc mở rộng quy mô kinh doanh. Hãy tự tin đàm phán giá trị xứng đáng với năng lực, đồng thời giữ phong thái công bằng và minh bạch.',
    finance:
      'Trọng tâm nổi bật của năm 8 là dòng tiền, lợi nhuận và tài sản. Đây là năm thuận để tăng thu nhập và tối ưu đầu tư bài bản, nhưng cũng cần quản trị rủi ro chặt chẽ và rạch ròi giấy tờ.',
    love:
      'Tình cảm đi cùng sự trưởng thành và chia sẻ mục tiêu cuộc sống. Hãy chú ý dành thời gian hiện diện trọn vẹn bên người thân, tránh để công việc bận rộn lấn át sự dịu dàng.',
    health:
      'Cường độ làm việc có thể tăng cao; duy trì vận động đều, kiểm soát stress và không bỏ bữa giúp bạn giữ phong độ đỉnh cao suốt năm.',
    cycleRole: 'Thu hoạch & thành tựu',
  },
  9: {
    yearNum: 9,
    shortTitle: 'Năm Hoàn Tất, Chuyển Hóa & Chuẩn Bị Chương Mới',
    headline: 'Khép lại trọn vẹn chu kỳ 9 năm — Thu gọn điều cũ, lan tỏa giá trị và sẵn sàng bước sang trang mới',
    summary:
      'Năm Cá Nhân số 9 là chương kết đẹp đẽ của một vòng tròn 9 năm. Đây là lúc hoàn tất những dự án dang dở, trân trọng những bài học đã trưởng thành, nhẹ nhàng buông xuống những điều không còn phù hợp và mở khoảng trống cho một chu kỳ hoàn toàn mới sắp tới.',
    career:
      'Rất hợp để tổng kết, bàn giao, nâng cấp định hướng hoặc chia sẻ kinh nghiệm cho thế hệ kế tiếp. Thay vì cố khởi công dự án lớn hoàn toàn mới ngay cuối năm, hãy ưu tiên hoàn thiện xuất sắc những việc đang làm và chuẩn bị bản nháp cho năm sau.',
    finance:
      'Thu hồi công nợ, dọn gọn các khoản đầu tư kém hiệu quả, cơ cấu lại tài sản gọn gàng và dành một phần nhỏ cho việc thiện nguyện hoặc tri ân gia đình.',
    love:
      'Năm của sự bao dung, chữa lành và thành thật với trái tim. Những mối quan hệ chân thành sẽ thêm sâu sắc sau khi tháo gỡ khúc mắc; những gì đã hết duyên cũng nên khép lại êm đẹp, không oán trách.',
    health:
      'Chú trọng thanh lọc cơ thể và tâm trí: ngủ sớm, vận động nhẹ nhàng, dọn dẹp không gian sống gọn gàng giúp tinh thần nhẹ nhõm rõ rệt.',
    cycleRole: 'Hoàn tất & chuyển hóa',
  },
};

const NUM_MONTH_TEMPLATES = {
  1: {
    tag: 'Khởi động mới',
    momentum: 86,
    summary: 'Tháng mang xung lực khởi đầu rõ nét — rất hợp mở kế hoạch mới, chủ động đề xuất ý tưởng và tạo bước chạy đà cho mục tiêu quý.',
    tip: 'Chọn 1 ưu tiên số một và thực hiện bước đầu tiên ngay trong 10 ngày đầu tháng.',
  },
  2: {
    tag: 'Kết nối & kiên nhẫn',
    momentum: 68,
    summary: 'Nhịp tháng dịu lại để bạn tinh chỉnh chi tiết, lắng nghe phản hồi và xây cầu nối với đồng nghiệp, đối tác hoặc người thân.',
    tip: 'Ưu tiên hợp tác nhẹ nhàng và kiểm tra kỹ tiểu tiết trước khi chốt quyết định.',
  },
  3: {
    tag: 'Sáng tạo & mở rộng',
    momentum: 84,
    summary: 'Không khí giao tiếp, sáng tạo và gặp gỡ khởi sắc. Rất thuận cho thuyết trình, truyền thông, kết nối khách hàng và làm mới tinh thần.',
    tip: 'Tận dụng sức hút giao tiếp nhưng giữ lịch rõ ràng để tránh ôm quá nhiều việc phụ.',
  },
  4: {
    tag: 'Củng cố kỷ luật',
    momentum: 62,
    summary: 'Tháng đòi hỏi sự chỉn chu, ngăn nắp và tập trung giải quyết từng đầu việc cốt lõi. Làm chắc hôm nay sẽ đỡ vất vả cho những tháng sau.',
    tip: 'Sắp xếp lại danh sách việc cần làm, ngân sách và nghỉ ngơi đúng giờ.',
  },
  5: {
    tag: 'Linh hoạt & đổi mới',
    momentum: 80,
    summary: 'Dễ xuất hiện cơ hội bất ngờ, lịch trình thay đổi hoặc chuyến đi mới giúp bạn mở rộng góc nhìn và làm mới nhịp sống.',
    tip: 'Đón nhận điều mới bằng tâm thế linh hoạt nhưng tránh quyết định bốc đồng khi chưa kiểm tra kỹ.',
  },
  6: {
    tag: 'Gia đình & hài hòa',
    momentum: 78,
    summary: 'Trọng tâm hướng về sự ấm áp gia đình, chăm sóc sức khỏe, hoàn thiện cam kết và nuôi dưỡng các mối quan hệ lâu bền.',
    tip: 'Dành thời gian chất lượng cho người thân và cân bằng giữa cho đi với tự chăm sóc.',
  },
  7: {
    tag: 'Chiêm nghiệm & chậm chắc',
    momentum: 56,
    summary: 'Tháng thích hợp để đi chậm, học sâu, rà soát lại chiến lược và nạp lại năng lượng nội tâm thay vì thúc ép kết quả tức thì.',
    tip: 'Giữ khoảng lặng mỗi ngày để nhìn rõ bức tranh lớn; tránh vội vàng ký kết lớn khi chưa đủ thông tin.',
  },
  8: {
    tag: 'Đỉnh cao thực thi',
    momentum: 92,
    summary: 'Tháng vượng năng lượng thành tựu, tài chính và đàm phán. Nỗ lực tích lũy thời gian qua dễ mang lại kết quả rõ rệt và đáng ghi nhận.',
    tip: 'Mạnh dạn chốt mục tiêu quan trọng, theo sát dòng tiền và giữ phong thái chuyên nghiệp.',
  },
  9: {
    tag: 'Hoàn tất & thanh lọc',
    momentum: 60,
    summary: 'Tháng khép lại một vòng việc cũ, dọn gọn tồn đọng và buông bỏ những bận tâm không còn cần thiết để nhẹ bước sang chặng mới.',
    tip: 'Hoàn thành dứt điểm việc dang dở và tri ân những người đã đồng hành cùng bạn.',
  },
};

function calculateNumerologyProfile({ name = '', birthDate = '1995-03-15', viewYear = 2026 }) {
  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(birthDate) ? birthDate : '1995-03-15';
  const [yy, mm, dd] = safeDate.split('-').map(Number);
  const yearNum = Number(viewYear) || 2026;

  // Life Path Number (Standard Pythagorean digit-sum preserving 11, 22, 33)
  const rawDigits = `${String(dd).padStart(2, '0')}${String(mm).padStart(2, '0')}${yy}`
    .split('')
    .map(Number);
  const rawTotal = rawDigits.reduce((a, b) => a + b, 0);
  const lifePathReduced = numReduce(rawTotal, true);
  // Hệ Quỳnh Hương: số chủ đạo dừng ở 2–11, giữ 10 (không rút gọn thành 1); không giữ 33 (chỉ 11, 22)
  if (lifePathReduced.steps.includes(10)) { lifePathReduced.value = 10; lifePathReduced.steps = lifePathReduced.steps.slice(0, lifePathReduced.steps.indexOf(10) + 1); } else if (lifePathReduced.value === 33) { lifePathReduced.value = 6; lifePathReduced.steps.push(6); }
  const lifePath = lifePathReduced.value;
  const lifePathFormula = `${rawDigits.join('+')} = ${lifePathReduced.steps.join(' → ')}${lifePathReduced.value === 10 ? ' (theo hệ khác là 1)' : ''}`;

  // Birthday Number & Attitude Number
  const birthdayReduced = numReduce(dd, true);
  const attitudeReduced = numReduce(numSumDigits(dd) + numSumDigits(mm), false);

  // Full name analysis: Destiny (Expression), Soul Urge, Personality
  const cleanName = String(name || '').trim();
  const normalizedWords = removeDiacritics(cleanName)
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  let destiny = null;
  let soul = null;
  let personality = null;
  let nameStats = null;

  if (normalizedWords.length > 0) {
    let totalAll = 0;
    let totalVowels = 0;
    let totalConsonants = 0;
    for (const w of normalizedWords) {
      for (let i = 0; i < w.length; i++) {
        const val = NUM_LETTER_MAP[w[i]] || 0;
        if (!val) continue;
        totalAll += val;
        if (numIsVowelAt(w, i)) {
          totalVowels += val;
        } else {
          totalConsonants += val;
        }
      }
    }
    const dRed = numReduce(totalAll, true);
    const sRed = totalVowels > 0 ? numReduce(totalVowels, true) : null;
    const pRed = totalConsonants > 0 ? numReduce(totalConsonants, true) : null;
    destiny = dRed.value;
    soul = sRed ? sRed.value : null;
    personality = pRed ? pRed.value : null;
    nameStats = {
      normalized: normalizedWords.join(' ').toUpperCase(),
      destinySteps: dRed.steps.join(' → '),
      soulSteps: sRed ? sRed.steps.join(' → ') : '—',
      personalitySteps: pRed ? pRed.steps.join(' → ') : '—',
    };
  }

  // Personal Year Cycle (1-9)
  const pyRaw = numSumDigits(dd) + numSumDigits(mm) + numSumDigits(yearNum);
  const pyReduced = numReduce(pyRaw, false);
  const personalYear = pyReduced.value;
  const personalYearFormula = `Ngày ${dd} + Tháng ${mm} + Năm ${yearNum} = ${pyReduced.steps.join(' → ')}`;

  // 9-Year Cycle Map centered around current cycle (1..9)
  const cycleStartYear = yearNum - (personalYear - 1);
  const nineYearCycle = Array.from({ length: 9 }, (_, i) => {
    const cy = i + 1;
    return {
      year: cycleStartYear + i,
      personalYear: cy,
      role: NUMEROLOGY_PERSONAL_YEARS[cy].cycleRole,
      isCurrent: cy === personalYear,
    };
  });

  const lifeInfo = NUMEROLOGY_NUMBERS[lifePath] || NUMEROLOGY_NUMBERS[numCoreBase(lifePath)];
  const destinyInfo = destiny ? NUMEROLOGY_NUMBERS[destiny] || NUMEROLOGY_NUMBERS[numCoreBase(destiny)] : null;
  const soulInfo = soul ? NUMEROLOGY_NUMBERS[soul] || NUMEROLOGY_NUMBERS[numCoreBase(soul)] : null;
  const personalYearInfo = NUMEROLOGY_PERSONAL_YEARS[personalYear];

  return {
    name: cleanName || 'Bạn',
    hasName: Boolean(cleanName && normalizedWords.length > 0),
    birthDate: safeDate,
    day: dd,
    month: mm,
    year: yy,
    viewYear: yearNum,
    lifePath,
    lifePathFormula,
    lifeInfo,
    birthdayNumber: birthdayReduced.value,
    attitudeNumber: attitudeReduced.value,
    destiny,
    destinyInfo,
    soul,
    soulInfo,
    personality,
    nameStats,
    personalYear,
    personalYearFormula,
    personalYearInfo,
    nineYearCycle,
  };
}

function generateNumerologyVipYearReport(profile) {
  const { lifePath, lifeInfo, personalYear, personalYearInfo, viewYear } = profile;
  const baseLife = numCoreBase(lifePath);

  // Build 12 Personal Months for viewYear (January -> December)
  const months = Array.from({ length: 12 }, (_, idx) => {
    const month = idx + 1;
    const pm = numReduce(personalYear + month, false).value;
    const pmDisplay = (personalYear + month) === 11 ? '11/2' : pm;
    const tpl = NUM_MONTH_TEMPLATES[pm];
    // Deterministic subtle harmony boost when Personal Month resonates with Life Path
    const resonates = pm === baseLife || (pm + baseLife) === 10;
    const momentum = Math.min(96, Math.max(46, tpl.momentum + (resonates ? 5 : 0) - (pm === 7 && personalYear === 4 ? 4 : 0)));
    const tierLabel = momentum >= 84 ? 'Vượng khí' : momentum >= 68 ? 'Thuận hòa' : 'Chậm chắc';

    const lifeTie = resonates
      ? ` Năng lượng Tháng Cá Nhân ${pm} cộng hưởng trực tiếp với Số Chủ Đạo ${lifePath}, giúp bạn tự tin phát huy sở trường.`
      : '';

    return {
      month,
      personalMonth: pmDisplay,
      tag: tpl.tag,
      momentum,
      tierLabel,
      summary: `${tpl.summary}${lifeTie}`,
      actionTip: tpl.tip,
      isPeakCallout: false,
      isCarefulCallout: false,
    };
  });

  // Identify Top 3 Peak Months and 2 Careful Months
  const sortedByScore = [...months].sort((a, b) => b.momentum - a.momentum || a.month - b.month);
  const strongestMonths = sortedByScore.slice(0, 3).sort((a, b) => a.month - b.month);
  const carefulMonths = sortedByScore.slice(-2).sort((a, b) => a.month - b.month);

  strongestMonths.forEach((m) => {
    m.isPeakCallout = true;
  });
  carefulMonths.forEach((m) => {
    m.isCarefulCallout = true;
  });

  const yearStory = [
    `Trong năm ${viewYear}, ${profile.name} bước vào Năm Cá Nhân số ${personalYear} (${personalYearInfo.shortTitle}) trên nền tảng Số Chủ Đạo ${lifeInfo.code} (${lifeInfo.title}). ${personalYearInfo.summary}`,
    `Sự kết hợp giữa bản tính "${lifeInfo.archetype}" của Số Chủ Đạo ${lifePath} và nhịp sóng Năm Cá Nhân ${personalYear} tạo nên chủ đề trọng tâm: phát huy điểm mạnh tự nhiên (${lifeInfo.keywords.toLowerCase()}) đúng nhịp với giai đoạn "${personalYearInfo.cycleRole.toLowerCase()}" của chu kỳ 9 năm.`,
    `Nhịp năng lượng cả năm ${viewYear} đạt đỉnh đẹp nhất vào các tháng ${strongestMonths.map((m) => `Tháng ${m.month}`).join(', ')} (rất hợp chốt mục tiêu lớn, mở rộng công việc hoặc ký kết), trong khi ${carefulMonths.map((m) => `Tháng ${m.month}`).join(' & ')} nên đi chậm lại để kiểm tra chi tiết và giữ sức bền.`,
  ];

  const themes = [
    { icon: '❖', title: 'Sự Nghiệp & Mục Tiêu', body: personalYearInfo.career },
    { icon: '◈', title: 'Tài Chính & Cơ Hội', body: personalYearInfo.finance },
    { icon: '✿', title: 'Tình Cảm & Kết Nối', body: personalYearInfo.love },
    { icon: '☾', title: 'Nội Tâm & Sức Khỏe', body: personalYearInfo.health },
  ];

  const luckyPeriods = [
    {
      label: 'Giai đoạn đỉnh cao',
      note: `Tập trung hành động mạnh vào ${strongestMonths.map((m) => `Tháng ${m.month} (TCN ${m.personalMonth})`).join(', ')} để tối đa hóa kết quả.`,
    },
    {
      label: 'Giai đoạn giữ nhịp',
      note: `Tại ${carefulMonths.map((m) => `Tháng ${m.month} (TCN ${m.personalMonth})`).join(' & ')}, ưu tiên rà soát, nghỉ ngơi và tránh quyết định vội vàng.`,
    },
  ];

  return {
    viewYear,
    personalYear,
    yearHeadline: `Năm Cá Nhân Số ${personalYear} (${viewYear}) · ${personalYearInfo.headline}`,
    yearStory,
    themes,
    months,
    strongestMonths,
    carefulMonths,
    luckyPeriods,
  };
}

// ===== views-home.js =====
// Thiên Thư v3.0 — Home Dashboard ("Khám Phá Hôm Nay") & Hồ Sơ Gia Đình View





function getDailyTarot(todayIso, offset = 0) {
  const rng = seededRandom(hashString(`thien-thu-tarot-${todayIso}-${offset}`));
  const idx = Math.floor(rng() * TAROT_DECK.length);
  const reversed = rng() < 0.35;
  return { card: TAROT_DECK[idx], reversed };
}

function getDailyPersonalTuVi(todayInfo, profile) {
  if (!profile) return null;
  const parsed = parseISODate(profile.birthDate);
  if (!parsed) return null;
  const personYearCC = getCanChiYear(parsed.year);
  const nhRel = getNguHanhRelation(personYearCC.hanh, todayInfo.dayCC.hanh);

  // Determine today's active palace offset based on day Chi relative to birth year Chi
  const palaceCycle = [
    'Mệnh', 'Phụ Mẫu', 'Phúc Đức', 'Điền Trạch', 'Quan Lộc', 'Nô Bộc',
    'Thiên Di', 'Tật Ách', 'Tài Bạch', 'Tử Tức', 'Phu Thê', 'Huynh Đệ',
  ];
  const offset = ((todayInfo.dayCC.chiIdx - personYearCC.chiIdx) % 12 + 12) % 12;
  const todayPalace = palaceCycle[offset];

  const isXung = Math.abs(personYearCC.chiIdx - todayInfo.dayCC.chiIdx) === 6;
  const isHop = (personYearCC.chiIdx + todayInfo.dayCC.chiIdx) % 12 === 1 || (offset % 4 === 0 && offset !== 0);

  let toneText;
  if (isXung) {
    toneText = `Ngày ${todayInfo.dayCC.chi} xung với tuổi ${personYearCC.chi} — dân gian khuyên hôm nay nên điềm tĩnh, tránh quyết định nóng vội và dành thêm khoảng nghỉ ngắn cho bản thân.`;
  } else if (isHop || nhRel.score >= 6) {
    toneText = `Ngày ${todayInfo.dayCC.text} có điểm tương hợp tốt với bản mệnh ${personYearCC.napAm} (${personYearCC.hanh}). Thuận lợi để chủ động kết nối, triển khai kế hoạch đã chuẩn bị và hoàn tất việc ưu tiên trong khung giờ Hoàng Đạo.`;
  } else {
    toneText = `Nhịp ngày hôm nay ở thế bình hòa với tuổi ${personYearCC.text}. Thích hợp duy trì thói quen tốt, tập trung xử lý gọn gàng các đầu việc đang dang dở.`;
  }

  // Deterministic lucky numbers from date + birth year + element
  const rng = seededRandom(hashString(`lucky-${todayInfo.jd}-${parsed.year}`));
  const baseNums = [...(NGU_HANH_COLORS[personYearCC.hanh]?.numbers || [6, 8])];
  const extra1 = 1 + Math.floor(rng() * 89);
  const extra2 = 1 + Math.floor(rng() * 89);
  const luckyNumbers = Array.from(new Set([baseNums[0], baseNums[1], extra1, extra2])).slice(0, 4);

  return {
    personYearCC,
    nhRel,
    todayPalace,
    isXung,
    isHop,
    toneText,
    luckyNumbers,
    colorAdvice: NGU_HANH_COLORS[personYearCC.hanh]?.colors || 'Kem ấm, Vàng nhạt',
  };
}

let dailyTarotOffset = 0;
let manualColorHanh = ''; // '' = auto (active profile Bản Mệnh, or today's Day Element)
let manualColorYear = ''; // Optional quick birth-year input for instant Mệnh calculation
let activitySearchQuery = '';
let selectedActivityId = 'cat_toc'; // Default spotlight: "Hôm nay có nên cắt tóc không?"

function filterDailyActivities(activities, query) {
  const norm = removeDiacritics(query);
  if (!norm) return activities;
  return activities.filter((a) =>
    removeDiacritics(`${a.name} ${a.question} ${a.aliases} ${a.oneLine}`).includes(norm)
  );
}

function renderActivitySpotlightHTML(act, info) {
  if (!act) return '';
  const iconMark = act.verdictKey === 'yes' ? '✓' : act.verdictKey === 'maybe' ? '◔' : '✕';
  return `
    <div class="activity-spotlight verdict-${act.verdictKey}">
      <div class="activity-spotlight-top">
        <div>
          <div class="activity-spotlight-q">${act.icon} ${escapeHtml(act.question)}</div>
          <div class="activity-spotlight-meta">
            Ngày ${info.lunar.day}/${info.lunar.month} ÂL (${info.dayCC.text}) · Trực ${info.truc.name} · ${info.hoangDao.isHoangDao ? `Hoàng Đạo (${info.hoangDao.name})` : `Hắc Đạo (${info.hoangDao.name})`}
          </div>
        </div>
        <span class="verdict-pill verdict-${act.verdictKey}">${iconMark} ${escapeHtml(act.verdictLabel)}</span>
      </div>
      <p class="activity-spotlight-reason">${escapeHtml(act.oneLine)}</p>
      <div class="activity-spotlight-foot">
        <span style="font-size:12.5px;color:var(--good);"><strong>Khung giờ đẹp hôm nay:</strong> ${escapeHtml(act.bestHoursText)}</span>
        <button type="button" class="btn btn-outline btn-sm" data-nav="ngaytot">Xem ngày đẹp nhất trong 30 ngày →</button>
      </div>
    </div>
  `;
}

function renderActivityCardsHTML(list, activeId) {
  if (!list.length) {
    return `<div class="card" style="text-align:center;color:var(--ink-muted);padding:18px;">
      Chưa thấy việc khớp với "<strong>${escapeHtml(activitySearchQuery)}</strong>". Thử gõ: <em>cat toc</em>, <em>khai truong</em>, <em>dong tho</em>, <em>cuoi hoi</em>, <em>xuat hanh</em>, <em>mua xe</em>.
    </div>`;
  }
  return `<div class="activity-cards-grid">
    ${list
      .map((a) => {
        const iconMark = a.verdictKey === 'yes' ? '✓' : a.verdictKey === 'maybe' ? '◔' : '✕';
        return `
        <article class="activity-card verdict-${a.verdictKey} ${a.id === activeId ? 'is-selected' : ''}" data-pick-activity="${a.id}" role="button" tabindex="0">
          <div class="activity-card-head">
            <span class="activity-card-name">${a.icon} ${escapeHtml(a.name)}</span>
            <span class="verdict-pill sm verdict-${a.verdictKey}">${iconMark} ${escapeHtml(a.verdictLabel)}</span>
          </div>
          <p class="activity-card-reason">${escapeHtml(a.oneLine)}</p>
        </article>`;
      })
      .join('')}
  </div>`;
}

function renderHomeView(container, app) {
  const today = getTodayLocal();
  const info = getFullDayInfo(today.day, today.month, today.year);
  const profiles = loadProfiles();
  const activeProfile = getActiveProfile();
  const dailyTuVi = getDailyPersonalTuVi(info, activeProfile);
  const dailyTarot = getDailyTarot(today.iso, dailyTarotOffset);

  const manualYearNum = Number(manualColorYear);
  const manualYearCC =
    manualColorYear && manualYearNum >= 1920 && manualYearNum <= 2030
      ? getCanChiYear(manualYearNum)
      : null;

  const colorPersonHanh =
    manualColorHanh ||
    (manualYearCC ? manualYearCC.hanh : null) ||
    (dailyTuVi ? dailyTuVi.personYearCC.hanh : null);
  const colorPersonNapAm =
    manualColorHanh
      ? `Mệnh ${manualColorHanh}`
      : manualYearCC
      ? `${manualYearCC.text} · ${manualYearCC.napAm}`
      : dailyTuVi
      ? dailyTuVi.personYearCC.napAm
      : null;
  const colorGuide = computeDailyColorGuide(info, colorPersonHanh, colorPersonNapAm);
  const dailyActivities = evaluateDailyActivities(info);
  const filteredActivities = filterDailyActivities(dailyActivities, activitySearchQuery);
  const spotlightActivity =
    filteredActivities.find((a) => a.id === selectedActivityId) ||
    filteredActivities[0] ||
    dailyActivities[0];

  // Fallback lucky numbers when no profile saved
  const fallbackRng = seededRandom(hashString(`lucky-default-${info.jd}`));
  const defaultNumbers = [
    ...(NGU_HANH_COLORS[info.dayCC.hanh]?.numbers.slice(0, 2) || [3, 8]),
    10 + Math.floor(fallbackRng() * 79),
    10 + Math.floor(fallbackRng() * 79),
  ];

  const hdHours = info.gioHoangDao.filter((g) => g.isHoangDao);
  const hacHours = info.gioHoangDao.filter((g) => !g.isHoangDao);

  container.innerHTML = `
    <section class="hero-banner" aria-label="Lịch âm hôm nay và khám phá hôm nay">
      <div class="hero-inner">
        <div class="hero-brand-medallion">
          <img src="./am-duong.png" class="yinyang-img yinyang-hero" alt="Âm Dương" width="72" height="72" decoding="async" />
          <div>
            <div class="hero-kicker">Khám Phá Hôm Nay · Lịch Âm Hôm Nay &amp; Lịch Vạn Niên</div>
            <h1 class="hero-title">Lịch Âm Hôm Nay: ${WEEKDAY_VN[today.weekday]}, ${formatDateVN(today.day, today.month, today.year)}</h1>
            <p class="hero-date-line">
              Ngày âm lịch: <strong>${info.lunar.day}/${info.lunar.month}/${info.lunar.year}${info.lunar.leap ? ' (Nhuận)' : ''}</strong>
              · Ngày <strong>${info.dayCC.text}</strong> · Trực <strong>${info.truc.name}</strong>
              · <span class="chip ${info.hoangDao.isHoangDao ? 'chip-gold' : 'chip-crimson'}" style="padding:2px 8px;font-size:12px;">${info.hoangDao.isHoangDao ? 'Ngày Hoàng Đạo' : 'Ngày Hắc Đạo'} (${info.hoangDao.name})</span>
            </p>
          </div>
        </div>
        <div class="hero-cta-wrap">
          <button id="home-cta-tuvi" class="btn btn-gold btn-lg" data-nav="tuvi">
            ✦ Lập Lá Số Tử Vi 109 Sao
          </button>
          <button id="home-cta-sample" class="btn btn-outline-light">
            Xem Lá Số Mẫu
          </button>
        </div>
      </div>
    </section>

    <div class="dashboard-grid">
      <!-- LEFT: Today's Calendar FACTS + Daily Tử Vi -->
      <div>
        <section class="facts-box" aria-label="Dữ liệu lịch âm hôm nay và giờ hoàng đạo">
          <div class="facts-badge">◈ Dữ liệu tính toán · Lịch Vạn Niên &amp; Ngày Âm Lịch Hôm Nay</div>
          <h2 style="font-size:19px;margin:0 0 10px;">Chi Tiết Ngày Âm Lịch &amp; 6 Giờ Hoàng Đạo Hôm Nay</h2>
          <div class="facts-kv-grid facts-kv-grid-3 tabular">
            <div class="kv-item">
              <div class="kv-label">Năm · Tháng · Ngày</div>
              <div class="kv-val">${info.yearCC.text} · ${info.monthCC.text} · ${info.dayCC.text}</div>
            </div>
            <div class="kv-item">
              <div class="kv-label">Nạp Âm Ngày</div>
              <div class="kv-val">${info.dayCC.napAm} (${info.dayCC.hanh})</div>
            </div>
            <div class="kv-item">
              <div class="kv-label">Trực &amp; Tiết Khí</div>
              <div class="kv-val">Trực ${info.truc.name} · ${info.tietKhi}</div>
            </div>
            <div class="kv-item">
              <div class="kv-label">Nhị Thập Bát Tú</div>
              <div class="kv-val">Sao ${info.tu.name} (${info.tu.rating})</div>
            </div>
            <div class="kv-item">
              <div class="kv-label">Ngày Hoàng / Hắc Đạo</div>
              <div class="kv-val">${info.hoangDao.name} (${info.hoangDao.isHoangDao ? 'Hoàng Đạo' : 'Hắc Đạo'})</div>
            </div>
            <div class="kv-item">
              <div class="kv-label">Julian Day (JDN)</div>
              <div class="kv-val">${info.jd}</div>
            </div>
          </div>

          <div style="margin-top:14px;">
            <strong style="font-size:13px;color:var(--good);">6 Giờ Hoàng Đạo hôm nay:</strong>
            <div class="hours-grid tabular">
              ${hdHours
                .map(
                  (h) => `
                <div class="hour-pill hd">
                  <strong>Giờ ${h.chi}</strong>
                  <span>${h.range}</span>
                </div>`
                )
                .join('')}
            </div>
          </div>

          <details style="margin-top:10px;font-size:13.5px;">
            <summary style="cursor:pointer;color:var(--ink-muted);font-weight:600;">Xem thêm 6 Giờ Hắc Đạo (${hacHours.map((h) => h.chi).join(', ')})</summary>
            <div class="hours-grid tabular" style="margin-top:8px;">
              ${hacHours
                .map(
                  (h) => `
                <div class="hour-pill hac">
                  <strong>Giờ ${h.chi}</strong>
                  <span>${h.range}</span>
                </div>`
                )
                .join('')}
            </div>
          </details>
        </section>

        <!-- Daily Personal Tử Vi -->
        <section class="reading-box section-gap" aria-label="Tử Vi hôm nay theo hồ sơ">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
            <div class="reading-badge" style="margin:0;">✦ Tử Vi Hôm Nay · Theo Hồ Sơ Đã Lưu</div>
            ${
              profiles.length > 0
                ? `<select id="home-profile-select" aria-label="Chọn hồ sơ xem hôm nay" style="padding:5px 9px;border-radius:6px;border:1px solid var(--gold-border);background:#fff;font-size:13px;">
                    ${profiles
                      .map(
                        (p) =>
                          `<option value="${escapeHtml(p.id)}" ${p.id === activeProfile?.id ? 'selected' : ''}>${escapeHtml(p.name)} (${escapeHtml(p.relation)})</option>`
                      )
                      .join('')}
                  </select>`
                : ''
            }
          </div>

          ${
            dailyTuVi
              ? `
            <div class="facts-box" style="margin-bottom:12px;padding:10px 12px;">
              <div style="font-size:13px;">
                <strong>Hồ sơ:</strong> ${escapeHtml(activeProfile.name)} · Tuổi <strong>${dailyTuVi.personYearCC.text}</strong> (${dailyTuVi.personYearCC.napAm} · hành ${dailyTuVi.personYearCC.hanh}) · Lưu nhật tại cung <strong>${dailyTuVi.todayPalace}</strong> · Ngũ hành ngày: <strong>${dailyTuVi.nhRel.label}</strong>
              </div>
            </div>
            <p style="margin:0 0 10px;">${dailyTuVi.toneText}</p>
            <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding-top:10px;border-top:1px solid var(--gold-border);">
              <div>
                <div style="font-size:12.5px;font-weight:700;color:var(--crimson);">Con số &amp; sắc màu hài hòa hôm nay (tham khảo):</div>
                <div class="lucky-numbers-row tabular">
                  ${dailyTuVi.luckyNumbers.map((n) => `<span class="lucky-ball">${n}</span>`).join('')}
                  <span class="chip chip-gold" style="align-self:center;">Màu gợi ý: ${dailyTuVi.colorAdvice}</span>
                </div>
              </div>
              <button class="btn btn-primary btn-sm" id="home-open-active-chart">Mở Lá Số 109 Sao →</button>
            </div>
          `
              : `
            <p style="margin:0 0 10px;">Lưu ngày sinh của bạn (hoặc người thân) trong <strong>Hồ Sơ Gia Đình</strong> để xem Tử Vi hôm nay cá nhân hóa ngay tại trang chủ.</p>
            <div class="btn-group">
              <button class="btn btn-primary btn-sm" data-nav="hoso">+ Tạo Hồ Sơ Gia Đình</button>
              <button class="btn btn-subtle btn-sm" id="home-quick-sample-profile">Dùng thử Hồ Sơ Mẫu</button>
            </div>
            <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--gold-border);">
              <div style="font-size:12.5px;font-weight:700;color:var(--crimson);">Con số tham khảo theo ngày ${info.dayCC.text} (${info.dayCC.hanh}):</div>
              <div class="lucky-numbers-row tabular">
                ${defaultNumbers.map((n) => `<span class="lucky-ball">${n}</span>`).join('')}
                <span class="chip chip-gold" style="align-self:center;">Màu hành ${info.dayCC.hanh}: ${NGU_HANH_COLORS[info.dayCC.hanh]?.colors || ''}</span>
              </div>
            </div>
          `
          }
        </section>
      </div>

      <!-- RIGHT: Daily Tarot (1 Card) + Folk Day Note -->
      <div>
        <section class="reading-box" aria-label="Tarot hôm nay">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
            <div class="reading-badge" style="margin:0;">☾ Lá Bài Tarot Hôm Nay (1 Lá)</div>
            <button id="home-redraw-tarot" class="btn btn-subtle btn-sm">Rút lá khác</button>
          </div>
          <div class="tarot-card-visual tarot-card-with-img ${dailyTarot.reversed ? 'reversed' : ''}" style="min-height:190px;">
            <img class="tarot-card-img" src="${tarotImageFile(dailyTarot.card)}" alt="${escapeHtml(dailyTarot.card.vn)}" />
            <div>
              <div style="font-size:12px;letter-spacing:0.08em;color:var(--gold-light);text-transform:uppercase;">
                ${escapeHtml(dailyTarot.card.arcana)} · ${dailyTarot.reversed ? 'Chiều Ngược' : 'Chiều Xuôi'}
              </div>
              <div class="serif" style="font-size:21px;font-weight:700;color:#fff8e7;">${escapeHtml(dailyTarot.card.vn)}</div>
              <div style="font-size:12.5px;color:var(--gold-light);">${escapeHtml(dailyTarot.card.en)}</div>
            </div>
          </div>
          <div style="margin-top:12px;">
            <div style="font-size:12.5px;font-weight:700;color:var(--gold-deep);margin-bottom:4px;">Từ khóa: ${escapeHtml(dailyTarot.card.keywords)}</div>
            <p style="margin:0 0 10px;font-size:14.5px;">
              ${escapeHtml(dailyTarot.reversed ? dailyTarot.card.reversed : dailyTarot.card.upright)}
            </p>
            <button class="btn btn-outline btn-sm" data-nav="tarot">Trải bài 78 lá đầy đủ →</button>
          </div>
        </section>

        <section class="reading-box section-gap" aria-label="Ghi chú Trực và Sao hôm nay">
          <div class="reading-badge">❖ Luận giải lịch pháp hôm nay</div>
          <p style="margin:0 0 8px;"><strong>Trực ${info.truc.name} (${info.truc.rating}):</strong> ${info.truc.desc}</p>
          <p style="margin:0 0 10px;"><strong>Sao ${info.tu.name} (${info.tu.rating}):</strong> ${info.tu.desc}</p>
          <div class="btn-group">
            <button class="btn btn-primary btn-sm" data-nav="ngaytot">Xem Ngày Tốt 7 / 30 / 90 ngày →</button>
            <button class="btn btn-subtle btn-sm" data-nav="lich">Tra Lịch &amp; 60 Hoa Giáp</button>
          </div>
        </section>
      </div>
    </div>

    <!-- MÀU SẮC CHỦ ĐẠO HÔM NAY — Practical Everyday Outfit & Lucky Color Guide -->
    <section class="color-showcase-section section-gap" id="home-colors-section" aria-label="Hôm nay ra đường nên mặc màu gì và màu may mắn hôm nay">
      <div class="color-showcase-head">
        <div>
          <div class="editorial-kicker">✦ MÀU SẮC CHỦ ĐẠO HÔM NAY · ${formatDateVN(today.day, today.month, today.year)} ✦</div>
          <h2 style="font-size:23px;margin:0 0 6px;">Hôm Nay Ra Đường Nên Mặc Màu Gì?</h2>
          <p class="color-connection-text">${escapeHtml(colorGuide.connectionNote)}</p>
        </div>
        <div class="color-controls-stack">
          <form id="color-year-form" class="color-year-form">
            <label for="color-birth-year" class="color-switcher-label">Năm sinh của bạn:</label>
            <input id="color-birth-year" type="number" min="1920" max="${new Date().getFullYear()}" placeholder="vd: 2000" value="${escapeHtml(manualColorYear)}" class="color-year-input tabular" />
            <button type="submit" class="btn btn-primary btn-sm">Xem mệnh</button>
          </form>
          <div class="color-hanh-switcher" role="group" aria-label="Chọn nhanh Mệnh Ngũ Hành">
            <span class="color-switcher-label">Hoặc chọn Mệnh:</span>
            <button type="button" class="color-hanh-pill ${manualColorHanh === '' && !manualColorYear ? 'active' : ''}" data-color-hanh="">
              ${dailyTuVi ? `Hồ sơ (${dailyTuVi.personYearCC.hanh})` : `Theo ngày (${info.dayCC.hanh})`}
            </button>
            ${NGU_HANH_LIST.map(
              (h) =>
                `<button type="button" class="color-hanh-pill ${manualColorHanh === h ? 'active' : ''}" data-color-hanh="${h}">Mệnh ${h}</button>`
            ).join('')}
          </div>
        </div>
      </div>

      <!-- Plain Everyday Answer Strip: Lucky Color + What to Wear Today -->
      <div class="color-quick-answers">
        <div class="color-qa-box lucky">
          <div class="color-qa-swatch-pair">
            <span class="color-qa-dot" style="background:${colorGuide.primarySwatch.hex};" title="${escapeHtml(colorGuide.primarySwatch.name)}"></span>
            <span class="color-qa-dot" style="background:${colorGuide.secondarySwatch.hex};" title="${escapeHtml(colorGuide.secondarySwatch.name)}"></span>
          </div>
          <div>
            <div class="color-qa-kicker">Màu may mắn của hôm nay là gì?</div>
            <div class="color-qa-val">${escapeHtml(colorGuide.primarySwatch.name)} &amp; ${escapeHtml(colorGuide.secondarySwatch.name)}</div>
            <p class="color-qa-desc">${escapeHtml(colorGuide.mainLuckySummary)}</p>
          </div>
        </div>

        <div class="color-qa-box wear">
          <div>
            <div class="color-qa-kicker">Gợi ý ra đường hôm nay nên mặc gì? (Mệnh ${escapeHtml(colorGuide.anchorHanh)})</div>
            <p class="color-qa-desc" style="margin-top:4px;color:var(--ink);font-size:14px;">${escapeHtml(colorGuide.outfitIdea)}</p>
          </div>
        </div>
      </div>

      <!-- 4 Practical Swatch Cards ("Mặc màu này hôm nay để...") -->
      <div class="color-swatch-grid">
        ${colorGuide.luckyRoles
          .map(
            (item) => `
          <article class="color-swatch-card">
            <div class="color-swatch-top">
              <div class="color-gem-swatch" style="background:${item.swatch.hex};" aria-label="Mẫu màu ${escapeHtml(item.swatch.name)}"></div>
              <div class="color-swatch-meta">
                <div class="color-role-label">${item.icon} ${escapeHtml(item.role)}</div>
                <div class="color-swatch-name">${escapeHtml(item.swatch.name)}</div>
                <div class="color-swatch-tags">
                  <span class="chip chip-gold" style="font-size:11px;padding:1px 7px;">${escapeHtml(item.badge)}</span>
                </div>
              </div>
            </div>
            <p class="color-benefit-text">${escapeHtml(item.benefit)}</p>
          </article>`
          )
          .join('')}
      </div>

      <!-- Colors to Avoid Wearing Today -->
      <div class="color-avoid-bar">
        <div class="color-avoid-left">
          <div class="color-avoid-title">△ Màu Nên Tránh Mặc Hôm Nay (Hành ${escapeHtml(colorGuide.avoidHanh)})</div>
          <p class="color-avoid-note">${escapeHtml(colorGuide.avoidNote)}</p>
        </div>
        <div class="color-avoid-swatches">
          ${colorGuide.avoidSwatches
            .map(
              (s) => `
            <div class="color-avoid-chip">
              <span class="color-avoid-dot" style="background:${s.hex};"></span>
              <span><strong>${escapeHtml(s.name)}</strong> <small>(${escapeHtml(s.hanh)})</small></span>
            </div>`
            )
            .join('')}
        </div>
      </div>
    </section>

    <!-- NÊN / KHÔNG NÊN LÀM GÌ HÔM NAY? (Daily Practical "Should I Do This Today?" Lookup) -->
    <section class="should-do-section section-gap" id="home-should-do-section" aria-label="Hôm nay có nên làm gì không — Tra cứu nhanh việc nên và không nên làm">
      <div class="should-do-head">
        <div>
          <div class="editorial-kicker">✦ TRA CỨU NHANH HẰNG NGÀY · ${formatDateVN(today.day, today.month, today.year)} (${info.lunar.day}/${info.lunar.month} ÂL) ✦</div>
          <h2 style="font-size:23px;margin:0 0 5px;">Hôm Nay Có Nên Làm Việc Này Không?</h2>
          <p style="margin:0;font-size:14px;color:var(--ink-muted);">
            Chọn nhanh hoặc gõ việc cần làm (hỗ trợ không dấu, vd: <em>cat toc</em>, <em>khai truong</em>, <em>dong tho</em>, <em>mua xe</em>) để xem hôm nay <strong>Nên</strong> hay <strong>Không nên</strong> theo lịch âm &amp; giờ Hoàng Đạo.
          </p>
        </div>
        <div class="should-do-search-wrap">
          <input id="today-activity-search" type="search" value="${escapeHtml(activitySearchQuery)}" placeholder="Tìm việc: cat toc, khai truong, mua xe, cuoi hoi..." autocomplete="off" aria-label="Tìm việc nên hay không nên làm hôm nay" />
          <button id="today-activity-clear" type="button" class="btn btn-subtle btn-sm" style="display:${activitySearchQuery ? 'inline-flex' : 'none'};">Xóa</button>
        </div>
      </div>

      <!-- Quick-pick popular everyday chips -->
      <div class="activity-chips-row" role="group" aria-label="Chọn nhanh việc phổ biến hôm nay">
        ${dailyActivities
          .filter((a) => a.featured)
          .map(
            (a) =>
              `<button type="button" class="activity-chip ${spotlightActivity?.id === a.id ? 'active' : ''}" data-pick-activity="${a.id}">${a.icon} ${escapeHtml(a.name)}</button>`
          )
          .join('')}
      </div>

      <!-- Spotlight Answer Card (YES / MAYBE / NO + 1-line reason + best Hoàng Đạo hours) -->
      <div id="today-activity-spotlight">
        ${renderActivitySpotlightHTML(spotlightActivity, info)}
      </div>

      <!-- Full Browsable Grid of Everyday Activities -->
      <div id="today-activity-grid" style="margin-top:14px;">
        ${renderActivityCardsHTML(filteredActivities, spotlightActivity?.id)}
      </div>
    </section>

    <!-- All Modules Hub -->
    <section class="section-gap" aria-label="Tất cả chuyên mục Thiên Thư">
      <h2 style="font-size:21px;margin-bottom:4px;">Chuyên Mục Thiên Thư</h2>
      <p style="margin:0;color:var(--ink-muted);font-size:13.5px;">Mỗi công cụ là một trang chuyên biệt, giữ trọn bản sắc lịch pháp và văn hóa dân gian Việt Nam.</p>
      <div class="module-hub-grid">
        <button class="module-tile" data-nav="tuvi">
          <span class="m-icon">✦</span>
          <span class="m-name">Tử Vi 109 Sao</span>
          <span class="m-desc">14 Chính tinh, 95 Phụ tinh, Tứ Hóa, Đại hạn/Lưu niên, luận giải sâu &amp; xuất PNG.</span>
        </button>
        <button class="module-tile" data-nav="thansohoc">
          <span class="m-icon">✧</span>
          <span class="m-name">Thần Số Học</span>
          <span class="m-desc">Số Chủ Đạo 1–9, Sứ Mệnh, Linh Hồn miễn phí &amp; Tổng Quan 1 Năm (50.000đ).</span>
        </button>
        <button class="module-tile" data-nav="ngaytot">
          <span class="m-icon">📅</span>
          <span class="m-name">Xem Ngày Tốt</span>
          <span class="m-desc">Chấm điểm 7/30/90 ngày theo tuổi &amp; việc làm, tách bạch dữ liệu và lời khuyên.</span>
        </button>
        <button class="module-tile" data-nav="giacmo">
          <span class="m-icon">☾</span>
          <span class="m-name">Giải Mã Giấc Mơ</span>
          <span class="m-desc">Sổ mơ dân gian 100+ biểu tượng, tìm không dấu &amp; hướng dẫn nhớ mơ 4 bước.</span>
        </button>
        <button class="module-tile" data-nav="hoso">
          <span class="m-icon">⌂</span>
          <span class="m-name">Hồ Sơ Gia Đình</span>
          <span class="m-desc">Lưu một lần trên thiết bị, tái sử dụng cho Tử Vi, Ngày Tốt và Tương Hợp.</span>
        </button>
        <button class="module-tile" data-nav="lich">
          <span class="m-icon">☀</span>
          <span class="m-name">Lịch &amp; Can Chi</span>
          <span class="m-desc">Đổi Dương–Âm lịch, tính JDN, trụ ngày và tra cứu đủ bảng 60 Hoa Giáp.</span>
        </button>
        <button class="module-tile" data-nav="tarot">
          <span class="m-icon">◈</span>
          <span class="m-name">Tarot 78 Lá</span>
          <span class="m-desc">Đủ 78 lá Ẩn Chính &amp; Ẩn Phụ, hỗ trợ chiều Xuôi/Ngược, trải 1 lá &amp; 3 lá.</span>
        </button>
        <button class="module-tile" data-nav="kinhdich">
          <span class="m-icon">䷀</span>
          <span class="m-name">Kinh Dịch 64 Quẻ</span>
          <span class="m-desc">Gieo 3 đồng xu 6 hào, Quẻ Chủ – Hào Động – Quẻ Biến và tra 64 quẻ Văn Vương.</span>
        </button>
        <button class="module-tile" data-nav="tuonghop">
          <span class="m-icon">✿</span>
          <span class="m-name">Tương Hợp Đôi</span>
          <span class="m-desc">Nhập ngày sinh hai người để xem điểm mạnh, lưu ý, sắc màu hòa hợp &amp; rút tiếp Tarot tình cảm.</span>
        </button>
      </div>
    </section>

    <div class="disclaimer-strip">${DISCLAIMER_SHORT}</div>
  `;

  // Wire home events
  container.querySelector('#home-cta-sample')?.addEventListener('click', () => {
    app.openTuViWithData(SAMPLE_CHART_DATA);
  });

  container.querySelector('#home-open-active-chart')?.addEventListener('click', () => {
    if (activeProfile) app.openTuViWithData(activeProfile);
  });

  container.querySelector('#home-profile-select')?.addEventListener('change', (e) => {
    setActiveProfileId(e.target.value);
    manualColorHanh = '';
    manualColorYear = '';
    app.updateHeaderProfile();
    renderHomeView(container, app);
  });

  container.querySelector('#color-year-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = container.querySelector('#color-birth-year')?.value?.trim() || '';
    const yr = Number(val);
    if (!yr || yr < 1920 || yr > new Date().getFullYear()) {
      showToast(`Vui lòng nhập năm sinh hợp lệ (1920–${new Date().getFullYear()}).`);
      return;
    }
    manualColorYear = String(yr);
    manualColorHanh = '';
    const cc = getCanChiYear(yr);
    showToast(`Năm ${yr} (${cc.text}) thuộc Mệnh ${cc.hanh} (${cc.napAm}).`);
    renderHomeView(container, app);
  });

  // Wire IME-safe Daily "Should I do this today?" lookup
  const refreshActivitiesInPlace = () => {
    const list = filterDailyActivities(dailyActivities, activitySearchQuery);
    const active = list.find((a) => a.id === selectedActivityId) || list[0] || dailyActivities[0];
    if (active) selectedActivityId = active.id;

    const spotEl = container.querySelector('#today-activity-spotlight');
    const gridEl = container.querySelector('#today-activity-grid');
    const clearBtn = container.querySelector('#today-activity-clear');
    if (spotEl) spotEl.innerHTML = renderActivitySpotlightHTML(active, info);
    if (gridEl) gridEl.innerHTML = renderActivityCardsHTML(list, active?.id);
    if (clearBtn) clearBtn.style.display = activitySearchQuery ? 'inline-flex' : 'none';

    container.querySelectorAll('.activity-chip[data-pick-activity]').forEach((c) => {
      c.classList.toggle('active', c.dataset.pickActivity === active?.id);
    });
  };

  const actSearchInput = container.querySelector('#today-activity-search');
  actSearchInput?.addEventListener('input', (e) => {
    activitySearchQuery = e.target.value;
    refreshActivitiesInPlace();
  });

  container.querySelector('#today-activity-clear')?.addEventListener('click', () => {
    activitySearchQuery = '';
    if (actSearchInput) {
      actSearchInput.value = '';
      actSearchInput.focus();
    }
    refreshActivitiesInPlace();
  });

  container.querySelector('#home-should-do-section')?.addEventListener('click', (e) => {
    const pickEl = e.target.closest('[data-pick-activity]');
    if (!pickEl) return;
    selectedActivityId = pickEl.dataset.pickActivity;
    refreshActivitiesInPlace();
  });

  container.querySelectorAll('[data-color-hanh]').forEach((btn) => {
    btn.addEventListener('click', () => {
      manualColorHanh = btn.dataset.colorHanh || '';
      manualColorYear = '';
      renderHomeView(container, app);
    });
  });

  container.querySelector('#home-quick-sample-profile')?.addEventListener('click', () => {
    const saved = upsertProfile({ ...SAMPLE_CHART_DATA, name: 'Nguyễn Minh Quân' });
    setActiveProfileId(saved.id);
    manualColorHanh = '';
    manualColorYear = '';
    app.updateHeaderProfile();
    showToast('Đã lưu hồ sơ mẫu trên thiết bị này.');
    renderHomeView(container, app);
  });

  container.querySelector('#home-redraw-tarot')?.addEventListener('click', () => {
    dailyTarotOffset++;
    renderHomeView(container, app);
  });
}

// ==========================================================================
// HỒ SƠ GIA ĐÌNH VIEW (localStorage only)
// ==========================================================================
function renderProfilesView(container, app) {
  const profiles = loadProfiles();
  const activeId = getActiveProfile()?.id || '';
  // P0.3 — trạng thái VIP đã lưu (Mã VIP) trên thiết bị này
  const vipState = loadVipState();
  const vipStateActive = isVipStateActive(vipState);

  container.innerHTML = `
    <div class="page-header-bar">
      <div>
        <h1 class="page-title">Hồ Sơ Gia Đình &amp; Lá Số Đã Lưu</h1>
        <p class="page-subtitle">Lưu thông tin ngày sinh một lần, tái sử dụng ngay cho Tử Vi 109 sao, Xem Ngày Tốt và Tương Hợp Đôi.</p>
      </div>
      <button class="inline-back-btn" data-nav="home">← Trang chủ</button>
    </div>

    <div class="privacy-banner" role="note">
      <strong>🔒 Cam kết quyền riêng tư:</strong> Toàn bộ hồ sơ gia đình và lá số chỉ được lưu cục bộ trên trình duyệt của thiết bị này (<code>localStorage</code>), <strong>không bao giờ gửi lên máy chủ bên ngoài</strong>. Bạn có thể xóa bất kỳ lúc nào.
    </div>

    <section class="card section-gap" id="vip-restore-section">
      <h2 style="font-size:20px;margin-bottom:8px;">🔑 Khôi phục bằng Mã VIP</h2>
      <p style="margin:0 0 10px;font-size:13.5px;color:var(--ink-muted);line-height:1.6;">Đổi máy hoặc xóa trình duyệt? Chỉ cần nhập lại Mã VIP để khôi phục trọn bộ lá số trong 1 năm — không cần tài khoản, không gửi dữ liệu lên máy chủ.</p>
      <div class="form-grid form-grid-4">
        <div class="field" style="grid-column:span 2 / auto;">
          <label for="pf-restore-code">Mã VIP</label>
          <input id="pf-restore-code" type="text" placeholder="VD: TT1-19950315-S-00-M-2026-XXXX" autocomplete="off" spellcheck="false" style="text-transform:uppercase;" />
        </div>
        <div class="field" style="grid-column:span 2 / auto;">
          <label for="pf-restore-name">Tên / Biệt danh (để đặt tên hồ sơ khôi phục)</label>
          <input id="pf-restore-name" type="text" placeholder="VD: Nguyễn Văn A" />
        </div>
      </div>
      <div class="btn-group" style="margin-top:12px;">
        <button type="button" id="pf-restore-btn" class="btn btn-gold">Khôi phục lá số + VIP</button>
        ${vipStateActive
          ? `<button type="button" id="pf-vip-copy-btn" class="btn btn-outline btn-sm">📋 Sao chép Mã VIP hiện tại</button>
        <button type="button" id="pf-vip-download-btn" class="btn btn-outline btn-sm">⬇ Tải Thẻ Mã VIP (.txt)</button>`
          : ''}
      </div>
      ${vipStateActive
        ? `<p style="margin:10px 0 0;font-size:13px;">✓ VIP đang kích hoạt trên thiết bị này — Mã VIP: <code>${escapeHtml(vipState.code)}</code> (hiệu lực tới 31/12/${vipState.viewYear}).</p>`
        : ''}
    </section>

    <section class="card section-gap">
      <h2 style="font-size:20px;margin-bottom:12px;">Thêm / Lưu Hồ Sơ Mới</h2>
      <form id="profile-create-form">
        <div class="form-grid form-grid-3">
          <div class="field">
            <label for="pf-name">Họ và tên *</label>
            <input id="pf-name" name="name" type="text" required placeholder="Ví dụ: Trần Thanh Mai" />
          </div>
          <div class="field">
            <label for="pf-relation">Quan hệ</label>
            <select id="pf-relation" name="relation">
              ${RELATION_OPTIONS.map((r) => `<option value="${escapeHtml(r)}">${escapeHtml(r)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="pf-gender">Giới tính</label>
            <select id="pf-gender" name="gender">
              <option value="nam">Nam</option>
              <option value="nu">Nữ</option>
            </select>
          </div>
          <div class="field">
            <label for="pf-date">Ngày sinh (Dương lịch) *</label>
            <input id="pf-date" name="birthDate" type="date" required value="1992-08-15" min="1905-01-01" max="${getTodayLocal().iso}" />
          </div>
          <div class="field">
            <label for="pf-hour">Giờ sinh (12 canh giờ)</label>
            <select id="pf-hour" name="hourIdx">
              ${CANH_GIO.map((g) => `<option value="${g.idx}" ${g.idx === 4 ? 'selected' : ''}>${escapeHtml(g.label)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="pf-notes">Ghi chú (tùy chọn)</label>
            <input id="pf-notes" name="notes" type="text" placeholder="Ví dụ: Sinh tại Hà Nội" />
          </div>
        </div>
        <div class="btn-group" style="margin-top:14px;">
          <button type="submit" id="pf-save-btn" class="btn btn-primary">💾 Lưu Hồ Sơ</button>
          <button type="button" id="pf-add-sample-family" class="btn btn-subtle">Nạp 2 hồ sơ mẫu gia đình</button>
        </div>
      </form>
    </section>

    <section class="section-gap">
      <h2 style="font-size:20px;margin-bottom:10px;">Danh Sách Đã Lưu (${profiles.length})</h2>
      ${
        profiles.length === 0
          ? `<div class="card" style="text-align:center;color:var(--ink-muted);padding:28px;">
              Chưa có hồ sơ nào được lưu trên thiết bị này. Hãy điền biểu mẫu phía trên và nhấn <strong>Lưu Hồ Sơ</strong>.
            </div>`
          : `<div class="profile-list">
              ${profiles
                .map((p) => {
                  const parsed = parseISODate(p.birthDate);
                  const cc = parsed ? getCanChiYear(parsed.year) : null;
                  const hourLabel = CANH_GIO[p.hourIdx]?.label || '';
                  const isActive = p.id === activeId;
                  return `
                  <article class="profile-card ${isActive ? 'active-profile' : ''}" data-profile-id="${escapeHtml(p.id)}">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                      <div>
                        <h3 style="margin:0;font-size:18px;">${escapeHtml(p.name)}</h3>
                        <div style="font-size:13px;color:var(--ink-muted);margin-top:2px;">
                          ${escapeHtml(p.relation)} · ${p.gender === 'nu' ? 'Nữ' : 'Nam'}
                          ${cc ? `· Tuổi <strong>${cc.text}</strong> (${cc.napAm})` : ''}
                        </div>
                      </div>
                      ${isActive ? '<span class="chip chip-gold">Mặc định Hôm nay</span>' : ''}
                    </div>
                    <div class="facts-box" style="padding:8px 10px;font-size:13px;">
                      <div><strong>Ngày sinh:</strong> ${parsed ? formatDateVN(parsed.day, parsed.month, parsed.year) : escapeHtml(p.birthDate)} · ${escapeHtml(hourLabel)}</div>
                      ${p.notes ? `<div style="color:var(--ink-muted);margin-top:2px;">Ghi chú: ${escapeHtml(p.notes)}</div>` : ''}
                    </div>
                    <div class="btn-group">
                      <button class="btn btn-primary btn-sm" data-act="open-tuvi" data-id="${escapeHtml(p.id)}">✦ Lập Lá Số</button>
                      <button class="btn btn-outline btn-sm" data-act="open-ngaytot" data-id="${escapeHtml(p.id)}">📅 Xem Ngày Tốt</button>
                      ${!isActive ? `<button class="btn btn-subtle btn-sm" data-act="set-active" data-id="${escapeHtml(p.id)}">Đặt mặc định</button>` : ''}
                      <button class="btn btn-danger btn-sm" data-act="delete" data-id="${escapeHtml(p.id)}">🗑 Xóa</button>
                    </div>
                  </article>`;
                })
                .join('')}
            </div>`
      }
    </section>

    <div class="disclaimer-strip">${DISCLAIMER_SHORT}</div>
  `;

  container.querySelector('#profile-create-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    if (String(fd.get('birthDate') || '') > getTodayLocal().iso) { showToast('Ngày sinh không được là ngày trong tương lai. Vui lòng chọn lại ngày sinh.'); return; }
    const saved = upsertProfile({
      name: fd.get('name'),
      relation: fd.get('relation'),
      gender: fd.get('gender'),
      birthDate: fd.get('birthDate'),
      calendarType: 'solar',
      hourIdx: Number(fd.get('hourIdx')),
      notes: fd.get('notes'),
    });
    setActiveProfileId(saved.id);
    app.updateHeaderProfile();
    showToast(`Đã lưu hồ sơ "${saved.name}" vào trình duyệt!`);
    renderProfilesView(container, app);
  });

  container.querySelector('#pf-add-sample-family')?.addEventListener('click', () => {
    const p1 = upsertProfile({
      name: 'Nguyễn Minh Quân',
      relation: 'Bản thân',
      gender: 'nam',
      birthDate: '1992-08-15',
      hourIdx: 4,
      notes: 'Hồ sơ mẫu — Nhâm Thân',
    });
    upsertProfile({
      name: 'Lê Thu Hà',
      relation: 'Vợ / Chồng',
      gender: 'nu',
      birthDate: '1994-11-22',
      hourIdx: 6,
      notes: 'Hồ sơ mẫu — Giáp Tuất',
    });
    setActiveProfileId(p1.id);
    app.updateHeaderProfile();
    showToast('Đã thêm 2 hồ sơ mẫu vào Hồ Sơ Gia Đình.');
    renderProfilesView(container, app);
  });

  container.querySelectorAll('[data-act]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      const act = btn.dataset.act;
      const target = loadProfiles().find((x) => x.id === id);
      if (act === 'open-tuvi' && target) {
        app.openTuViWithData(target);
      } else if (act === 'open-ngaytot' && target) {
        app.openGoodDayWithProfile(target.id);
      } else if (act === 'set-active') {
        setActiveProfileId(id);
        app.updateHeaderProfile();
        showToast('Đã đặt làm hồ sơ mặc định cho trang Hôm Nay.');
        renderProfilesView(container, app);
      } else if (act === 'delete') {
        deleteProfile(id);
        app.updateHeaderProfile();
        showToast('Đã xóa hồ sơ khỏi thiết bị.');
        renderProfilesView(container, app);
      }
    });
  });

  // P0.3 — khôi phục bằng Mã VIP (tab Hồ sơ)
  container.querySelector('#pf-restore-btn')?.addEventListener('click', () => {
    const raw = container.querySelector('#pf-restore-code')?.value || '';
    const name = container.querySelector('#pf-restore-name')?.value || '';
    if (!raw.trim()) {
      showToast('Bạn nhập Mã VIP vào ô trước nhé.');
      return;
    }
    const r = restoreFromVipCode(raw, name);
    if (!r.ok) {
      showToast(r.error);
      return;
    }
    if (r.vipActive) vipPaidUnlocked = true;
    app.updateHeaderProfile();
    showToast(
      r.vipActive
        ? `Đã khôi phục hồ sơ "${r.profile.name}" + VIP năm ${r.viewYear}.`
        : `Đã khôi phục hồ sơ "${r.profile.name}". Mã VIP năm ${r.viewYear} đã hết hạn nên chỉ khôi phục hồ sơ (không mở VIP).`,
    );
    renderProfilesView(container, app);
  });
  container.querySelector('#pf-vip-copy-btn')?.addEventListener('click', async () => {
    const code = loadVipState()?.code || '';
    if (!code) return;
    const ok = await copyTextToClipboard(code);
    showToast(ok ? 'Đã sao chép Mã VIP.' : `Mã VIP của bạn: ${code}`);
  });
  container.querySelector('#pf-vip-download-btn')?.addEventListener('click', () => downloadVipCodeCard());
}

// ===== views-tuvi.js =====
// Thiên Thư v3.0 VIP — Tử Vi 109 Sao View
// Full 4x4 chart (14 Chính tinh + 95 Phụ tinh + Tứ Hóa + Tuần/Triệt), Đại hạn / Tiểu hạn / Lưu niên,
// FREE Tier (complete chart + overview + 12-palace summaries) &
// PAID VIP Tier ("Tổng Quan Tử Vi 1 Năm" — 50.000đ, ủng hộ nhà phát triển: full year story, 4 deep yearly pillars,
// lucky periods, 12-month momentum chart, and all 12 lunar month readings).






let currentFormState = {
  name: SAMPLE_CHART_1995.name,
  birthDate: SAMPLE_CHART_1995.birthDate,
  calendarType: SAMPLE_CHART_1995.calendarType,
  hourIdx: SAMPLE_CHART_1995.hourIdx,
  clockTime: '',
  birthplace: '', 
  gender: SAMPLE_CHART_1995.gender,
  viewYear: 2026,
  viewMonth: 1,
};

let currentChart = null;
let selectedPalaceChi = null;
let showPhuTinh = true;
let showLuuNienOverlay = true;
let showTamHopLines = true;
let chartBwMode = false;
let chartViewMode = 'grid'; // 'grid' | 'list'
let chartFitToScreen = true; // Mobile: bản đồ co vừa màn hình (theo thientue.vn), không vuốt ngang
let activeTuViTab = 'banlaso'; // 'banlaso' | 'tongquan' | 'daihan' | 'vannam' | '12cung'
let luuNienTableExpanded = false;
let vipDemoUnlocked = false; // Demo miễn phí: chỉ Tháng 1 + 2 chủ đề đầu (mờ) — KHÔNG mở trọn bộ
let vipPaidUnlocked = isVipStateActive(loadVipState()); // Mở khóa trả phí 50.000đ qua modal ủng hộ — mở trọn bộ 12 tháng; P0.3: khôi phục từ localStorage (Mã VIP) khi còn hạn
let tuviFormManuallyExpanded = false; // P0.4: người dùng đã tự mở form khi đang xem hồ sơ đã lưu

// Grid cell centers (col, row) for 4x4 chart SVG Tam Hợp / Xung Chiếu lines (viewBox 0 0 400 400)
const GRID_CHI_COORDS = {
  5: { x: 50, y: 50 },
  6: { x: 150, y: 50 },
  7: { x: 250, y: 50 },
  8: { x: 350, y: 50 },
  4: { x: 50, y: 150 },
  9: { x: 350, y: 150 },
  3: { x: 50, y: 250 },
  10: { x: 350, y: 250 },
  2: { x: 50, y: 350 },
  1: { x: 150, y: 350 },
  0: { x: 250, y: 350 },
  11: { x: 350, y: 350 },
};

function setTuViIncomingData(data) {
  currentFormState = {
    name: data.name || 'Đương số',
    birthDate: data.birthDate || '1995-03-15',
    calendarType: data.calendarType || 'solar',
    hourIdx: Number.isFinite(Number(data.hourIdx)) ? Number(data.hourIdx) : 0,
    clockTime: typeof data.clockTime === 'string' ? data.clockTime : '',
    birthplace: typeof data.birthplace === 'string' ? data.birthplace : '',
    gender: data.gender === 'nu' ? 'nu' : 'nam',
    viewYear: Number(data.viewYear) || 2026,
    viewMonth: Number(data.viewMonth) || 1,
  };
  buildChartFromState();
}

function buildChartFromState() {
  const parsed = parseISODate(currentFormState.birthDate) || { day: 15, month: 3, year: 1995 };
  // Hiệu chỉnh giờ mặt trời thật — chỉ khi có đủ Nơi sinh + Giờ theo đồng hồ.
  // Không chọn nơi sinh (hoặc chưa nhập giờ:phút) thì giữ nguyên hành vi cũ:
  // dùng đúng canh giờ đã chọn, kết quả lá số không đổi.
  let effHourIdx = currentFormState.hourIdx;
  let solarCorrection = null;
  const bp = BIRTHPLACE_BY_CODE[currentFormState.birthplace] || null;
  const clockMin = parseClockTime(currentFormState.clockTime);
  if (bp && clockMin !== null) {
    // Phương trình thời gian tính theo ngày DƯƠNG lịch (đổi từ âm lịch nếu cần).
    let solarForEoT = parsed;
    if (currentFormState.calendarType === 'lunar') {
      const s = convertLunar2Solar(parsed.day, parsed.month, parsed.year, false, 7);
      if (s) solarForEoT = s;
    }
    const corr = computeSolarCorrection({ clockMinutes: clockMin, lon: bp.lon, solar: solarForEoT });
    effHourIdx = corr.solarChiIdx;
    solarCorrection = {
      ...corr,
      province: bp.province,
      capital: bp.capital,
      lon: bp.lon,
      clockTime: currentFormState.clockTime,
      clockMinutes: clockMin,
    };
    currentFormState.hourIdx = effHourIdx; // đồng bộ dropdown canh giờ với chi đã hiệu chỉnh
  }
  currentChart = generateTuViChart({
    name: currentFormState.name || 'Đương số',
    day: parsed.day,
    month: parsed.month,
    year: parsed.year,
    calendarType: currentFormState.calendarType,
    hourIdx: effHourIdx,
    gender: currentFormState.gender,
    viewYear: currentFormState.viewYear,
    viewMonth: currentFormState.viewMonth,
  });
  currentChart.solarCorrection = solarCorrection;
  selectedPalaceChi = currentChart.menhIdx;
}

function renderTamHopSvgOverlay(selectedChi) {
  if (!showTamHopLines || selectedChi === null || selectedChi === undefined) return '';
  const p0 = GRID_CHI_COORDS[selectedChi];
  const p1 = GRID_CHI_COORDS[mod12(selectedChi + 4)];
  const p2 = GRID_CHI_COORDS[mod12(selectedChi + 8)];
  const px = GRID_CHI_COORDS[mod12(selectedChi + 6)];
  if (!p0 || !p1 || !p2 || !px) return '';
  return `
    <svg class="tuvi-tamhop-svg" viewBox="0 0 400 400" preserveAspectRatio="none" aria-hidden="true">
      <polygon points="${p0.x},${p0.y} ${p1.x},${p1.y} ${p2.x},${p2.y}" fill="rgba(201,168,106,0.06)" stroke="#142238" stroke-width="1.6" stroke-opacity="0.45" />
      <line x1="${p0.x}" y1="${p0.y}" x2="${px.x}" y2="${px.y}" stroke="#8E6B2E" stroke-width="1.4" stroke-dasharray="5 4" stroke-opacity="0.55" />
      <circle cx="${p0.x}" cy="${p0.y}" r="4.5" fill="#142238" fill-opacity="0.7" />
      <circle cx="${p1.x}" cy="${p1.y}" r="3.5" fill="#142238" fill-opacity="0.55" />
      <circle cx="${p2.x}" cy="${p2.y}" r="3.5" fill="#142238" fill-opacity="0.55" />
      <circle cx="${px.x}" cy="${px.y}" r="3.5" fill="#8E6B2E" fill-opacity="0.6" />
    </svg>
  `;
}

function renderPalaceCellHTML(chart, chiIdx) {
  const palace = chart.palaces[chiIdx];
  const ln = chart.luuNien;
  const area = GRID_4X4_POSITIONS.find((g) => g.chi === chiIdx)?.area || '';

  const isSelected = selectedPalaceChi === chiIdx;
  const isTamHop =
    selectedPalaceChi !== null &&
    !isSelected &&
    (chiIdx === mod12(selectedPalaceChi + 4) ||
      chiIdx === mod12(selectedPalaceChi + 8) ||
      chiIdx === mod12(selectedPalaceChi + 6));
  const isActiveDV = ln.activeDaiVan.chiIdx === chiIdx;
  const verdict = computePalaceVerdict(palace);
  const trangSinhStar = getPalaceTrangSinh(palace);

  const classes = [
    'palace-cell',
    palace.isMenh ? 'is-menh' : '',
    isSelected ? 'is-selected' : '',
    isTamHop ? 'is-tamhop' : '',
    isActiveDV ? 'is-active-dv' : '',
  ]
    .filter(Boolean)
    .join(' ');

  // Cột trái: Cát tinh + Trung tính; Cột phải: Hung/Sát tinh (Vòng Tràng Sinh đưa xuống chân ô)
  const leftStars = [];
  const rightStars = [];
  palace.phuTinh.forEach((s) => {
    if (s.group === 'Tràng Sinh') return;
    if (s.polarity === 'hung') rightStars.push(s);
    else leftStars.push(s);
  });

  const renderStarSpan = (s) => {
    const cls = [
      'star-phu',
      s.polarity === 'cat' ? 'cat' : s.polarity === 'hung' ? 'hung' : '',
      s.group === 'Tứ Hóa' ? 'tuhoa' : '',
    ]
      .filter(Boolean)
      .join(' ');
    return `<div class="${cls}" title="${escapeHtml(s.group)}: ${escapeHtml(s.short)}">${escapeHtml(s.name)}</div>`;
  };

  const luuStars = showLuuNienOverlay ? ln.starsByChi[chiIdx] || [] : [];

  return `
    <div class="${classes}" style="grid-area:${area};" data-palace-chi="${chiIdx}" role="button" tabindex="0" aria-label="Cung ${escapeHtml(palace.name)} tại ${escapeHtml(palace.canChi)} — ${escapeHtml(verdict.label)}">
      <div class="palace-head">
        <span class="palace-canchi">${escapeHtml(palace.canChi)}</span>
        <span class="palace-name">${escapeHtml(palace.name)}</span>
        <span class="palace-dv-age tabular" title="Đại hạn ${palace.daiVan.startAge}–${palace.daiVan.endAge} tuổi (${palace.daiVan.startYear}–${palace.daiVan.endYear})">${palace.daiVan.startAge}–${palace.daiVan.endAge}</span>
      </div>

      <div class="palace-verdict-row">
        <span class="palace-verdict verdict-${verdict.level}" title="Điểm cung: ${verdict.score >= 0 ? '+' : ''}${verdict.score} (${verdict.catCount} cát · ${verdict.hungCount} hung)">
          <i class="v-dot" aria-hidden="true"></i>${escapeHtml(verdict.label)}
        </span>
      </div>

      <div class="palace-chinh">
        ${
          palace.chinhTinh.length
            ? palace.chinhTinh
                .map(
                  (s) =>
                    `<span class="star-chinh" title="${escapeHtml(s.short)}">${escapeHtml(s.name)} <span class="br">(${s.brightness})</span></span>`
                )
                .join('')
            : `<span class="star-vcd">Vô Chính Diệu</span>`
        }
      </div>

      ${
        showPhuTinh
          ? `<div class="palace-phu-cols">
              <div>${leftStars.map(renderStarSpan).join('')}</div>
              <div>${rightStars.map(renderStarSpan).join('')}</div>
            </div>`
          : ''
      }

      ${
        luuStars.length
          ? `<div class="palace-luu-strip" aria-label="Sao lưu niên">
              ${luuStars
                .map(
                  (ls) =>
                    `<span class="star-luu ${ls.polarity === 'hung' ? 'hung' : ''}">${escapeHtml(ls.name)}</span>`
                )
                .join('')}
            </div>`
          : ''
      }

      <div class="palace-foot">
        ${trangSinhStar ? `<span class="p-tag p-tag-ts" title="Vòng Trường Sinh: ${escapeHtml(trangSinhStar.short)}">${escapeHtml(trangSinhStar.name)}</span>` : ''}
        ${palace.isThan ? '<span class="p-tag p-tag-than">THÂN</span>' : ''}
        ${palace.tuan ? '<span class="p-tag p-tag-tuan">TUẦN</span>' : ''}
        ${palace.triet ? '<span class="p-tag p-tag-triet">TRIỆT</span>' : ''}
        ${isActiveDV ? '<span class="p-tag p-tag-dv">ĐẠI HẠN</span>' : ''}
        ${showLuuNienOverlay && ln.tieuVanChi === chiIdx ? '<span class="p-tag p-tag-tv">TIỂU HẠN</span>' : ''}
        ${showLuuNienOverlay && ln.luuThaiTueChi === chiIdx ? '<span class="p-tag p-tag-lt">L.TUẾ</span>' : ''}
        ${showLuuNienOverlay && ln.luuNguyetChi === chiIdx ? `<span class="p-tag p-tag-lm">TH.${ln.viewMonth}</span>` : ''}
      </div>
    </div>
  `;
}

function renderPalaceDetailPanelHTML(chart, essays) {
  const chiIdx = selectedPalaceChi !== null && selectedPalaceChi !== undefined ? selectedPalaceChi : chart.menhIdx;
  const palace = chart.palaces[chiIdx];
  const ln = chart.luuNien;
  const verdict = computePalaceVerdict(palace);
  const trangSinh = getPalaceTrangSinh(palace);
  const xung = getXungChieuPalace(chart, chiIdx);
  const th1 = chart.palaces[mod12(chiIdx + 4)];
  const th2 = chart.palaces[mod12(chiIdx + 8)];
  const prevChi = mod12(chiIdx - 1);
  const nextChi = mod12(chiIdx + 1);
  const isActiveDV = ln.activeDaiVan.chiIdx === chiIdx;
  const luuStars = ln.starsByChi[chiIdx] || [];
  const essayObj = essays.find((e) => e.chiIdx === chiIdx);

  const catStars = palace.phuTinh.filter((s) => s.group !== 'Tràng Sinh' && s.polarity !== 'hung');
  const hungStars = palace.phuTinh.filter((s) => s.group !== 'Tràng Sinh' && s.polarity === 'hung');

  // Extract 2-3 clear sentences from essay
  const rawEssay = essayObj ? essayObj.essay : '';
  const sentences = rawEssay.split(/(?<=\.)\s+/).filter(Boolean);
  const displayEssay = sentences.slice(0, 3).join(' ');

  const lnTags = [];
  if (isActiveDV) lnTags.push(`Đang Đại hạn ${ln.viewYear} (${palace.daiVan.startAge}–${palace.daiVan.endAge} tuổi)`);
  if (ln.tieuVanChi === chiIdx) lnTags.push(`Tiểu hạn năm ${ln.viewYear}`);
  if (ln.luuThaiTueChi === chiIdx) lnTags.push(`Lưu Thái Tuế năm ${ln.viewYear}`);
  if (ln.luuNguyetChi === chiIdx) lnTags.push(`Lưu Nguyệt Tháng ${ln.viewMonth} ÂL`);

  return `
    <section class="palace-detail-panel" id="tuvi-palace-detail-panel" aria-label="Chi tiết cung ${escapeHtml(palace.name)}">
      <div class="pdp-head">
        <div>
          <div class="pdp-kicker">PHÓNG TO CUNG ĐANG CHỌN · CHẠM CUNG TRÊN LÁ SỐ ĐỂ ĐỔI</div>
          <h3 class="pdp-title">
            Cung ${escapeHtml(palace.name)}
            <span class="pdp-canchi">(${escapeHtml(palace.canChi)})</span>
          </h3>
        </div>
        <div class="pdp-head-right">
          <span class="pdp-verdict-pill verdict-${verdict.level}">
            <i class="v-dot" aria-hidden="true"></i>
            <strong>${escapeHtml(verdict.label)}</strong>
            <span class="tabular">(${verdict.score >= 0 ? '+' : ''}${verdict.score} điểm · ${verdict.catCount} cát / ${verdict.hungCount} hung)</span>
          </span>
          <div class="pdp-nav-btns">
            <button type="button" class="btn btn-subtle btn-sm" data-select-palace="${prevChi}" title="Cung ${escapeHtml(chart.palaces[prevChi].name)}">← ${escapeHtml(chart.palaces[prevChi].name)}</button>
            <button type="button" class="btn btn-subtle btn-sm" data-select-palace="${nextChi}" title="Cung ${escapeHtml(chart.palaces[nextChi].name)}">${escapeHtml(chart.palaces[nextChi].name)} →</button>
          </div>
        </div>
      </div>

      <div class="pdp-badges-row">
        ${palace.isMenh ? '<span class="chip chip-crimson">Cung Mệnh</span>' : ''}
        ${palace.isThan ? '<span class="chip chip-gold">An Thân</span>' : ''}
        ${palace.tuan ? '<span class="p-tag p-tag-tuan">TUẦN KHÔNG</span>' : ''}
        ${palace.triet ? '<span class="p-tag p-tag-triet">TRIỆT LỘ</span>' : ''}
        <span class="chip">Đại vận: <strong>${palace.daiVan.startAge}–${palace.daiVan.endAge} tuổi</strong> (${palace.daiVan.startYear}–${palace.daiVan.endYear})</span>
        ${trangSinh ? `<span class="chip">Trường Sinh: <strong>${escapeHtml(trangSinh.name)}</strong></span>` : ''}
        ${lnTags.map((t) => `<span class="chip chip-gold">${escapeHtml(t)}</span>`).join('')}
      </div>

      <div class="pdp-tamhop-links">
        <span>Tam phương Tứ chính:</span>
        <button type="button" class="pdp-jump-pill" data-select-palace="${th1.chiIdx}">Tam hợp: ${escapeHtml(th1.name)} (${escapeHtml(th1.chiName)})</button>
        <button type="button" class="pdp-jump-pill" data-select-palace="${th2.chiIdx}">Tam hợp: ${escapeHtml(th2.name)} (${escapeHtml(th2.chiName)})</button>
        <button type="button" class="pdp-jump-pill" data-select-palace="${xung.chiIdx}">Xung chiếu: ${escapeHtml(xung.name)} (${escapeHtml(xung.chiName)})</button>
      </div>

      <div class="pdp-grid">
        <div class="pdp-block">
          <div class="pdp-block-label">Chính tinh (${palace.chinhTinh.length || 0})</div>
          ${
            palace.chinhTinh.length
              ? palace.chinhTinh
                  .map(
                    (s) => `
                  <div class="pdp-chinh-item">
                    <strong>${escapeHtml(s.name)}</strong>
                    <span class="pdp-br">(${s.brightness} · ${escapeHtml(BRIGHTNESS_LABEL[s.brightness] || s.brightness)})</span>
                    <span class="pdp-hanh">Hành ${escapeHtml(s.hanh)}</span>
                    <div class="pdp-star-note">${escapeHtml(s.short)}</div>
                  </div>`
                  )
                  .join('')
              : `<div class="pdp-vcd-box">
                  <strong>Vô Chính Diệu</strong> — không có Chính tinh tọa thủ, mượn chiếu từ cung <strong>${escapeHtml(xung.name)} (${escapeHtml(xung.chiName)})</strong>:
                  ${xung.chinhTinh.length ? escapeHtml(describeBrightness(xung.chinhTinh)) : 'các sao tam hợp'}.
                </div>`
          }
        </div>

        <div class="pdp-block">
          <div class="pdp-block-label">Phụ tinh · Cát tinh &amp; Tứ Hóa (${catStars.length})</div>
          <div class="pdp-star-chips">
            ${
              catStars.length
                ? catStars
                    .map(
                      (s) =>
                        `<span class="pdp-star-chip ${s.polarity === 'cat' ? 'cat' : ''} ${s.group === 'Tứ Hóa' ? 'tuhoa' : ''}" title="${escapeHtml(s.group)}: ${escapeHtml(s.short)}">${escapeHtml(s.name)}</span>`
                    )
                    .join('')
                : '<span class="pdp-empty">Không có cát/trung tinh phụ tinh</span>'
            }
          </div>
          <div class="pdp-block-label" style="margin-top:10px;">Hung / Sát tinh &amp; Hóa Kỵ (${hungStars.length})</div>
          <div class="pdp-star-chips">
            ${
              hungStars.length
                ? hungStars
                    .map(
                      (s) =>
                        `<span class="pdp-star-chip hung ${s.group === 'Tứ Hóa' ? 'tuhoa' : ''}" title="${escapeHtml(s.group)}: ${escapeHtml(s.short)}">${escapeHtml(s.name)}</span>`
                    )
                    .join('')
                : '<span class="pdp-empty">Không có hung/sát tinh phụ tinh</span>'
            }
          </div>
        </div>
      </div>

      <div class="pdp-luu-row">
        <div class="pdp-block-label" style="margin-bottom:5px;">Sao Lưu Niên năm ${ln.viewYear} (${escapeHtml(ln.yearCC.text)}) tại cung này:</div>
        <div class="pdp-star-chips">
          ${
            luuStars.length
              ? luuStars
                  .map(
                    (ls) =>
                      `<span class="star-luu ${ls.polarity === 'hung' ? 'hung' : ''}">${escapeHtml(ls.name)}</span>`
                  )
                  .join('')
              : `<span class="pdp-empty">Không có sao lưu niên đóng trực tiếp tại cung ${escapeHtml(palace.name)} trong năm ${ln.viewYear}.</span>`
          }
        </div>
      </div>

      <div class="pdp-reading-box">
        <div class="pdp-block-label" style="margin-bottom:4px;">Luận giải nhanh cung ${escapeHtml(palace.name)} (${escapeHtml(PALACE_META[palace.name].domain)})</div>
        <p class="pdp-reading-text">${escapeHtml(displayEssay)}</p>
      </div>
    </section>
  `;
}

function renderMonthCardHTML(m) {
  const badgeCls =
    m.tierKey === 'peak'
      ? 'chip-gold'
      : m.tierKey === 'good'
      ? 'chip-good'
      : m.tierKey === 'careful'
      ? 'chip-bad'
      : '';
  const calloutTag = m.isPeakCallout
    ? '<span class="vip-callout-tag peak">★ Tháng Vượng Khí</span>'
    : m.isCarefulCallout
    ? '<span class="vip-callout-tag careful">△ Cần Thận Trọng</span>'
    : '';
  return `
    <article class="vip-month-card ${m.isPeakCallout ? 'is-peak' : m.isCarefulCallout ? 'is-careful' : ''}">
      <div class="vip-month-head">
        <div>
          <div class="vip-month-title">Tháng ${m.month} Âm lịch · Cung ${escapeHtml(m.palaceName)} <span class="vip-month-cc">(${escapeHtml(m.canChi)})</span></div>
          <div class="vip-month-stars">${escapeHtml(m.chinhText)}${m.luuNames.length ? ` · Lưu tinh: ${escapeHtml(m.luuNames.slice(0, 3).join(', '))}` : ''}</div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center;justify-content:flex-end;">
          ${calloutTag}
          <span class="chip ${badgeCls}" style="font-size:11.5px;padding:2px 8px;">${escapeHtml(m.tierLabel)}</span>
        </div>
      </div>
      <p class="vip-month-body">${escapeHtml(m.summary)}</p>
      <div class="vip-month-tip"><strong>Gợi ý trọng tâm:</strong> ${escapeHtml(m.actionTip)}</div>
    </article>
  `;
}

// P0.3 — Thẻ Mã VIP hiển thị sau khi mở khóa: mã khôi phục + sao chép + tải .txt.
function renderVipCodeCardHTML(chart) {
  const st = loadVipState();
  const code =
    (st && st.code) ||
    encodeVipCode({
      birthDate: currentFormState.birthDate,
      calendarType: currentFormState.calendarType,
      hourIdx: currentFormState.hourIdx,
      gender: currentFormState.gender,
      viewYear: chart.luuNien.viewYear,
    });
  if (!code) return '';
  const expiry = `31/12/${chart.luuNien.viewYear}`;
  return `
    <div class="vip-code-card" style="text-align:left;">
      <div style="font-size:12.5px;font-weight:700;color:var(--crimson);margin-bottom:4px;">🔑 Mã VIP của bạn — giữ kỹ để khôi phục</div>
      <div class="vip-code-value">${escapeHtml(code)}</div>
      <div style="font-size:12.5px;color:var(--ink-muted);margin:6px 0 10px;line-height:1.5;">Đổi máy hoặc xóa trình duyệt? Chỉ cần nhập lại Mã VIP để khôi phục trọn bộ lá số trong 1 năm (hiệu lực tới ${expiry}).</div>
      <div class="btn-group" style="margin:0;">
        <button id="vip-copy-code-btn" class="btn btn-outline btn-sm" type="button">📋 Sao chép mã</button>
        <button id="vip-download-code-btn" class="btn btn-outline btn-sm" type="button">⬇ Tải Thẻ Mã VIP (.txt)</button>
      </div>
    </div>`;
}

function renderVipYearlySectionHTML(chart) {
  const vip = generateYearlyVipReport(chart);
  const firstMonth = vip.months[0];

  return `
    <section class="vip-shell section-gap" id="vip-yearly-section" aria-label="Tổng Quan Tử Vi 1 Năm — Gói VIP 50.000đ">
      <div class="vip-header-band">
        <div class="vip-header-left">
          <div class="vip-kicker">✦ PHIÊN BẢN CHUYÊN SÂU VIP · ỦNG HỘ NHÀ PHÁT TRIỂN</div>
          <h2 class="vip-title">Tổng Quan Tử Vi 1 Năm (${vip.viewYear} · ${escapeHtml(vip.yearCC.text)})</h2>
          <p class="vip-subtitle">
            Bản luận giải trọn năm thiết kế riêng cho <strong>${escapeHtml(chart.name)}</strong> (${vip.lunarAge} tuổi âm lịch) — phân tích đầy đủ bức tranh cả năm, 4 trụ cột Sự nghiệp · Tài chính · Tình cảm · Sức khỏe, các giai đoạn vượng khí và chi tiết từng tháng trong <strong>12 tháng âm lịch</strong>.
          </p>
        </div>

        <div class="vip-price-card">
          <div class="vip-price-tag">
            <span class="vip-price-amount tabular">50.000đ</span>
            <span class="vip-price-unit">/ trọn năm ${vip.viewYear}</span>
          </div>
          <div class="vip-support-note">
            Chi phí nhỏ để <strong>ủng hộ nhà phát triển</strong> duy trì Thiên Thư không quảng cáo rác &amp; nâng cấp kho lịch pháp Việt.
          </div>
          <div class="vip-cta-stack">
            ${
              vipPaidUnlocked
                ? `<span class="chip chip-gold" style="justify-content:center;padding:6px 12px;">✓ Đã mở khóa VIP — đang xem trọn bộ 1 năm</span>
                   <button id="vip-lock-demo-btn" class="btn btn-subtle btn-sm" style="width:100%;">Thu về giao diện giới thiệu 50.000đ</button>
                   ${renderVipCodeCardHTML(chart)}`
                : vipDemoUnlocked
                  ? `<span class="chip chip-gold" style="justify-content:center;padding:6px 12px;">📖 Đang xem thử miễn phí — Tháng 1 Âm lịch</span>
                     <button id="vip-lock-demo-btn" class="btn btn-subtle btn-sm" style="width:100%;">Thu về giao diện giới thiệu 50.000đ</button>`
                  : `<button id="vip-upgrade-btn" class="btn btn-gold" style="width:100%;">✦ Mở Khóa Bản VIP 1 Năm · 50.000đ</button>
                     <button id="vip-unlock-demo-btn" class="btn btn-outline-light btn-sm" style="width:100%;">📖 Đọc thử miễn phí</button>
                     <div class="vip-restore-row">
                       <input id="vip-restore-code" type="text" placeholder="Đã có Mã VIP? Nhập mã để khôi phục" autocomplete="off" spellcheck="false" />
                       <button id="vip-restore-btn" class="btn btn-outline btn-sm" type="button">Khôi phục</button>
                     </div>
                     <div style="font-size:11.5px;color:var(--ink-muted);">Đổi máy hoặc xóa trình duyệt? Chỉ cần nhập lại Mã VIP để khôi phục trọn bộ lá số trong 1 năm.</div>`
            }
          </div>
        </div>
      </div>

      <div class="vip-inner-body">
        <!-- Always-visible VIP Executive Highlights (Teaser & Summary) -->
        <div class="vip-headline-banner">
          <div class="vip-ornament-rule">${yinyangSvg('yinyang-ornament')}</div>
          <h3 class="vip-year-headline">${escapeHtml(vip.yearHeadline)}</h3>
          <p style="margin:8px 0 0;font-size:14.5px;color:var(--ink);">${escapeHtml(vip.yearStory[0])}</p>
        </div>

        <!-- Strongest & Careful Months Callout Strip -->
        <div class="vip-highlights-grid">
          <div class="vip-highlight-box peak">
            <div class="vip-hb-label">★ 3 Tháng Vượng Khí Nổi Bật (${vip.viewYear})</div>
            <div class="vip-hb-months">
              ${vip.strongestMonths
                .map((m) => `<span class="vip-pill-peak">Tháng ${m.month} ÂL · ${escapeHtml(m.palaceName)}</span>`)
                .join('')}
            </div>
            <p class="vip-hb-note">${escapeHtml(vip.luckyPeriods[0].note)}</p>
          </div>
          <div class="vip-highlight-box careful">
            <div class="vip-hb-label">△ 2 Tháng Cần Thận Trọng &amp; Giữ Nhịp</div>
            <div class="vip-hb-months">
              ${vip.carefulMonths
                .map((m) => `<span class="vip-pill-careful">Tháng ${m.month} ÂL · ${escapeHtml(m.palaceName)}</span>`)
                .join('')}
            </div>
            <p class="vip-hb-note">${escapeHtml(vip.luckyPeriods[1].note)}</p>
          </div>
        </div>

        <!-- 12-Month Energy Rhythm Bar -->
        <div class="vip-rhythm-card">
          <div class="vip-rhythm-head">
            <strong>Biểu Đồ Nhịp Vận 12 Tháng Âm Lịch Năm ${vip.viewYear}</strong>
            <span style="font-size:12.5px;color:var(--ink-muted);">Dựa trên Lưu Nguyệt, Chính tinh, Tứ Hóa và 13 Lưu tinh thực tế</span>
          </div>
          <div class="vip-rhythm-bars tabular" aria-label="Nhịp vận 12 tháng âm lịch">
            ${vip.months
              .map(
                (m) => `
              <div class="vip-bar-col ${m.isPeakCallout ? 'peak' : m.isCarefulCallout ? 'careful' : ''}" title="Tháng ${m.month} ÂL · Cung ${escapeHtml(m.palaceName)} (${escapeHtml(m.tierLabel)})">
                <div class="vip-bar-track">
                  <div class="vip-bar-fill" style="height:${m.momentum}%;"></div>
                </div>
                <div class="vip-bar-label">T${m.month}</div>
              </div>`
              )
              .join('')}
          </div>
        </div>

        ${
          vipPaidUnlocked
            ? `
          <!-- FULL UNLOCKED VIP CONTENT (paid unlock 50.000đ only) -->
          <div class="vip-story-block">
            <h3 class="vip-section-heading">I. Bức Tranh Toàn Cảnh Năm ${vip.viewYear} (${escapeHtml(vip.yearCC.text)})</h3>
            ${vip.yearStory.slice(1).map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
          </div>

          <div class="vip-ornament-rule"><span>❖</span></div>

          <div>
            <h3 class="vip-section-heading">II. 4 Trụ Cột Chuyên Sâu Trong Năm ${vip.viewYear}</h3>
            <div class="vip-themes-grid">
              ${vip.themes
                .map(
                  (t) => `
                <article class="vip-theme-card">
                  <h4>${t.icon} ${escapeHtml(t.title)}</h4>
                  <p>${escapeHtml(t.body)}</p>
                </article>`
                )
                .join('')}
            </div>
          </div>

          <div class="vip-ornament-rule"><span>✦</span></div>

          <div>
            <h3 class="vip-section-heading">III. Luận Giải Chi Tiết Từng Tháng (Đủ 12 Tháng Âm Lịch)</h3>
            <p style="margin:0 0 14px;font-size:13.5px;color:var(--ink-muted);">
              Mỗi tháng được tính theo cung Lưu Nguyệt thực tế của năm ${vip.viewYear}, nêu rõ sao thủ chiếu, tháng vượng khí (★) và tháng cần chậm chắc (△).
            </p>
            <div class="vip-months-grid">
              ${vip.months.map(renderMonthCardHTML).join('')}
            </div>
          </div>
        `
            : `
          <!-- FREE TEASER PREVIEW + LUXURY UPGRADE GATE -->
          <div class="vip-preview-sample">
            <div class="vip-sample-label">📖 Đọc thử miễn phí — Tháng 1 Âm lịch, trích đúng từ bản Tổng Quan 1 Năm (50.000đ)</div>
            ${renderMonthCardHTML(firstMonth)}
            <p style="margin:10px 0 0;font-size:13.5px;color:var(--ink-muted);">Muốn xem đủ 12 tháng + 4 chương chuyên sâu? Mở khóa VIP 50.000đ — xem ngay, không chờ.</p>
          </div>

          <div class="vip-gate-panel">
            <div class="vip-gate-blur-preview" aria-hidden="true">
              <div class="vip-themes-grid">
                ${vip.themes
                  .slice(0, 2)
                  .map(
                    (t) => `
                  <div class="vip-theme-card">
                    <h4>${t.icon} ${escapeHtml(t.title)}</h4>
                    <p>${escapeHtml(t.body.slice(0, 145))}…</p>
                  </div>`
                  )
                  .join('')}
              </div>
            </div>

            <div class="vip-gate-overlay">
              <div class="vip-gate-box">
                <div class="vip-kicker" style="color:var(--gold-deep);">✦ NÂNG CẤP TỔNG QUAN 1 NĂM · 50.000Đ</div>
                <h3 style="margin:4px 0 8px;font-size:21px;">Mở Khóa Trọn Bộ Bản Luận Giải Năm ${vip.viewYear}</h3>
                <ul class="vip-benefits-list">
                  <li><strong>Bức tranh toàn cảnh năm ${vip.viewYear}</strong> theo Đại hạn, Tiểu hạn &amp; Lưu Tứ Hóa</li>
                  <li><strong>4 chương chuyên sâu cả năm:</strong> Sự nghiệp, Tài chính, Tình cảm &amp; Sức khỏe</li>
                  <li><strong>Chi tiết đủ 12 tháng âm lịch</strong> (Tháng 1 → Tháng 12) kèm gợi ý hành động từng tháng</li>
                  <li><strong>Ủng hộ nhà phát triển (50.000đ):</strong> giúp Thiên Thư giữ miễn phí lá số 109 sao &amp; không quảng cáo làm phiền</li>
                </ul>
                <div class="btn-group" style="justify-content:center;margin-top:14px;">
                  <button id="vip-upgrade-btn-bottom" class="btn btn-primary btn-lg">✦ Mở Khóa VIP · 50.000đ</button>
                  <button id="vip-unlock-demo-btn-bottom" class="btn btn-gold">📖 Đọc thử miễn phí</button>
                </div>
              </div>
            </div>
          </div>
        `
        }
      </div>
    </section>
  `;
}

function renderLegendAndFormulaHTML() {
  return `
    <div class="tuvi-legend-card" id="tuvi-legend-section">
      <div class="tuvi-legend-grid">
        <div>
          <h4 class="tuvi-subhead">Chú Giải Ký Hiệu Trên Lá Số</h4>
          <ul class="tuvi-legend-list">
            <li><strong>Độ sáng Chính tinh:</strong> <code>(M)</code> Miếu địa · <code>(V)</code> Vượng địa · <code>(Đ)</code> Đắc địa · <code>(B)</code> Bình hòa · <code>(H)</code> Hãm địa.</li>
            <li><strong>Tiền tố <code>L.</code>:</strong> Sao lưu niên (lưu tinh chạy theo năm xem hạn, vd. <em>L.Thái Tuế, L.Hóa Lộc</em>).</li>
            <li><strong>Bố cục 2 cột phụ tinh:</strong> <span style="color:#195634;font-weight:600;">Cột trái = Cát tinh</span> (sao tốt &amp; trung tính) · <span style="color:#8f1d24;font-weight:600;">Cột phải = Hung/Sát tinh</span>.</li>
            <li><strong>Chân ô cung:</strong> Vòng <strong>Trường Sinh</strong> (<em>Tràng Sinh → Dưỡng</em>) cùng các thẻ <code>THÂN</code>, <code>TUẦN</code>, <code>TRIỆT</code> và thẻ lưu niên (<code>ĐẠI HẠN</code>, <code>TIỂU HẠN</code>, <code>L.TUẾ</code>, <code>TH.x</code>).</li>
            <li><strong>Ô viền vàng kim:</strong> Cung <strong>Đại hạn hiện tại</strong> của năm đang xem.</li>
          </ul>
        </div>
        <div class="tuvi-formula-box">
          <h4 class="tuvi-subhead">Công Thức Chấm Nhãn Nhận Định Cung (Minh Bạch)</h4>
          <p style="margin:0 0 8px;font-size:13.5px;">
            Mỗi cung được chấm điểm trực tiếp từ các sao phụ tinh &amp; Tứ Hóa thực tế đóng tại cung đó (không tính vòng Trường Sinh ở chân ô):
          </p>
          <ul class="tuvi-legend-list" style="margin-bottom:8px;">
            <li><strong>+1 điểm</strong> cho mỗi <strong>Cát tinh</strong> phụ tinh &amp; <strong>Hóa Lộc, Hóa Quyền, Hóa Khoa</strong>.</li>
            <li><strong>−1 điểm</strong> cho mỗi <strong>Hung / Sát tinh</strong> phụ tinh &amp; <strong>Hóa Kỵ</strong>.</li>
          </ul>
          <div class="tuvi-verdict-legend-pills">
            <span class="palace-verdict verdict-good"><i class="v-dot"></i>Điểm ≥ 2: <strong>Thuận lợi</strong></span>
            <span class="palace-verdict verdict-mid"><i class="v-dot"></i>Điểm 0 đến 1: <strong>Trung bình</strong></span>
            <span class="palace-verdict verdict-bad"><i class="v-dot"></i>Điểm ≤ −1: <strong>Cần lưu ý</strong></span>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderLuuNienAgeTableHTML(chart) {
  const rows = buildLuuNienAgeTable(chart, 13, 60);
  return `
    <div class="tuvi-table-card" id="tuvi-luunien-age-table">
      <div class="tuvi-table-head">
        <div>
          <h3 style="margin:0;font-size:18px;">Bảng Lưu Niên Theo Tuổi (13 – 60 Tuổi Âm Lịch)</h3>
          <p style="margin:3px 0 0;font-size:13px;color:var(--ink-muted);">
            Bấm vào bất kỳ năm nào để chuyển nhanh lá số sang năm hạn đó. Hàng màu vàng nhạt là năm đang xem (<strong>${chart.luuNien.viewYear}</strong>).
          </p>
        </div>
        <button type="button" class="btn btn-subtle btn-sm" id="tuvi-luunien-expand-btn">
          ${luuNienTableExpanded ? 'Thu gọn bảng' : 'Mở rộng đủ 13–60 tuổi'}
        </button>
      </div>
      <div class="luunien-table-wrap ${luuNienTableExpanded ? 'is-expanded' : ''}">
        <table class="luunien-table tabular">
          <thead>
            <tr>
              <th>Tuổi</th>
              <th>Năm DL (Can Chi)</th>
              <th>Đại hạn</th>
              <th>Tiểu hạn</th>
              <th>Lưu Thái Tuế</th>
              <th>L.Hóa Lộc / L.Hóa Kỵ</th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (r) => `
              <tr class="${r.isCurrent ? 'is-current-year' : ''}" data-jump-year="${r.year}" title="Bấm để xem hạn năm ${r.year}">
                <td><strong>${r.age}</strong></td>
                <td>${r.year} <span class="ln-cc">(${escapeHtml(r.yearCC)})</span></td>
                <td>${escapeHtml(r.daiVan)}</td>
                <td>${escapeHtml(r.tieuVan)}</td>
                <td>${escapeHtml(r.luuThaiTue)}</td>
                <td><span class="ln-loc">Lộc: ${escapeHtml(r.luuLoc)}</span> · <span class="ln-ky">Kỵ: ${escapeHtml(r.luuKy)}</span></td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderLearnToReadSectionHTML() {
  const chinhEntries = Object.entries(CHINH_TINH_META);
  return `
    <section class="reading-box section-gap learn-guide-card" id="tuvi-learn-guide" aria-label="Hướng dẫn tự đọc lá số Tử Vi miễn phí">
      <div class="reading-badge">📖 Miễn Phí Trọn Đời · Tự Đọc Lá Số Tử Vi Cho Người Mới</div>
      <h2 style="font-size:22px;margin-bottom:6px;">Hướng Dẫn Đọc Lá Số Trong 5 Bước &amp; Tra Cứu Nhanh</h2>
      <p style="margin:0 0 14px;font-size:13.5px;color:var(--ink-muted);">
        Bạn không cần thuộc lòng sách cổ vẫn có thể tự nắm bắt ý chính trên lá số của mình qua 5 bước cơ bản, bảng 14 Chính tinh, ý nghĩa 12 cung và mục hỏi đáp dưới đây.
      </p>

      <div class="learn-steps-grid">
        <div class="learn-step-card">
          <div class="learn-step-num">Bước 1</div>
          <h4>Đọc Thiên Bàn ở giữa</h4>
          <p>Xem Âm Dương (Nam/Nữ), Bản Mệnh Nạp Âm, Ngũ Hành Cục, vị trí Mệnh – Thân và chiều chạy Đại hạn (Thuận hay Nghịch).</p>
        </div>
        <div class="learn-step-card">
          <div class="learn-step-num">Bước 2</div>
          <h4>Xem Tam hợp Mệnh – Tài – Quan</h4>
          <p>Chạm vào cung Mệnh để thấy bộ Tam hợp (Mệnh – Tài Bạch – Quan Lộc) cùng cung Thiên Di xung chiếu — đây là trục xương sống của cả lá số.</p>
        </div>
        <div class="learn-step-card">
          <div class="learn-step-num">Bước 3</div>
          <h4>Xem 14 Chính tinh &amp; Độ sáng</h4>
          <p>Chính tinh ở thế Miếu (M), Vượng (V), Đắc (Đ) phát huy mạnh ưu điểm; thế Bình (B) ổn định; thế Hãm (H) đòi hỏi rèn luyện bền bỉ hơn.</p>
        </div>
        <div class="learn-step-card">
          <div class="learn-step-num">Bước 4</div>
          <h4>Đối chiếu Tứ Hóa, Cát/Sát &amp; Tuần/Triệt</h4>
          <p>Tứ Hóa (Lộc – Quyền – Khoa – Kỵ) chỉ rõ điểm sáng và điểm cần lưu tâm; Lục Cát trợ lực, Lục Sát tạo thử thách, Tuần/Triệt làm chậm nhịp ban đầu.</p>
        </div>
        <div class="learn-step-card">
          <div class="learn-step-num">Bước 5</div>
          <h4>Xem Đại hạn 10 năm &amp; Vận năm</h4>
          <p>Đối chiếu ô viền vàng kim (Đại hạn hiện tại), Tiểu hạn, Lưu Thái Tuế và Lưu Tứ Hóa để nắm nhịp chuyển biến của từng năm.</p>
        </div>
      </div>

      <details class="learn-accordion" open>
        <summary>Ý nghĩa 14 Chính tinh trên lá số</summary>
        <div class="learn-ref-grid">
          ${chinhEntries
            .map(
              ([name, meta]) => `
            <div class="learn-ref-item">
              <div class="learn-ref-title"><strong>${escapeHtml(name)}</strong> <span class="learn-hanh">Hành ${escapeHtml(meta.hanh)}</span></div>
              <p>${escapeHtml(meta.short)}</p>
            </div>`
            )
            .join('')}
        </div>
      </details>

      <details class="learn-accordion">
        <summary>Ý nghĩa 12 Cung trên bàn lá số</summary>
        <div class="learn-ref-grid">
          ${PALACE_NAMES.map(
            (name) => `
            <div class="learn-ref-item">
              <div class="learn-ref-title"><strong>Cung ${escapeHtml(name)}</strong></div>
              <p>${escapeHtml(PALACE_META[name].domain)}.</p>
            </div>`
          ).join('')}
        </div>
      </details>

      <details class="learn-accordion">
        <summary>Câu hỏi thường gặp (FAQ) khi xem Tử Vi</summary>
        <div class="learn-faq-list">
          <div class="learn-faq-item">
            <strong>1. “Mệnh Vô Chính Diệu” là gì? Có phải là lá số xấu không?</strong>
            <p>Vô Chính Diệu nghĩa là cung Mệnh không có sao nào trong 14 Chính tinh tọa thủ, khi đó sẽ mượn năng lượng Chính tinh từ cung Thiên Di xung chiếu. Cổ thư không coi đây là xấu: người Mệnh Vô Chính Diệu thường linh hoạt, dễ thích nghi và phát huy rất tốt khi chọn đúng môi trường, đồng đội và có Cát tinh hoặc Tuần/Triệt nâng đỡ.</p>
          </div>
          <div class="learn-faq-item">
            <strong>2. Nếu không nhớ chắc hoặc sai giờ sinh thì ảnh hưởng thế nào?</strong>
            <p>Giờ sinh quyết định vị trí cung Mệnh, cung Thân và kéo theo toàn bộ 12 cung lẫn nhiều sao quan trọng (Văn Xương, Văn Khúc, Địa Không, Địa Kiếp, Hỏa/Linh Tinh…). Nếu chỉ nhớ khoảng giờ (vd. gần ranh giới 2 canh giờ), bạn nên lập thử 2 lá số liền kề, đối chiếu các cung Phụ Mẫu, Huynh Đệ, diện mạo và các dấu mốc quá khứ — hoặc nhập thêm <em>Nơi sinh + Giờ đồng hồ</em> để hiệu chỉnh giờ mặt trời thật.</p>
          </div>
          <div class="learn-faq-item">
            <strong>3. Gặp Tuần Không hoặc Triệt Lộ tại cung Mệnh hay cung khác có đáng lo không?</strong>
            <p>Tuần và Triệt mang tính “ngăn – mở” hai chiều: nếu cung có nhiều sao sáng đẹp, Tuần/Triệt làm giai đoạn đầu hơi chậm lại để thử bản lĩnh; ngược lại, nếu cung có nhiều Sát tinh hoặc sao Hãm địa, Tuần/Triệt lại giúp giảm bớt độ gắt và hóa giải phần nào bất lợi.</p>
          </div>
          <div class="learn-faq-item">
            <strong>4. Lá số 109 sao trên Thiên Thư có miễn phí trọn đời không?</strong>
            <p>Có. Toàn bộ lá số 109 sao, Tứ Hóa, Tuần/Triệt, Đại hạn / Tiểu hạn / Lưu niên, bảng Lưu niên 13–60 tuổi, bình giải 12 cung, tải ảnh PNG 1600×1860 và lưu Hồ Sơ cục bộ đều <strong>miễn phí trọn đời</strong>, không cần tạo tài khoản. Gói VIP “Tổng Quan 1 Năm” (50.000đ) chỉ là phần mở rộng chi tiết 12 tháng âm lịch tùy chọn nhằm ủng hộ nhà phát triển.</p>
          </div>
        </div>
      </details>
    </section>
  `;
}

function renderMethodTransparencyHTML() {
  return `
    <section class="facts-box section-gap method-transparency-card" id="tuvi-method-transparency" aria-label="Minh bạch phương pháp và nguồn tài liệu">
      <div class="facts-badge" style="margin-bottom:8px;">◈ Minh Bạch Phương Pháp An Sao &amp; Nguồn Sách</div>
      <h3 style="margin:0 0 10px;font-size:19px;">Chuẩn Nam Phái · Nguồn Tài Liệu &amp; Quy Ước Lịch Pháp</h3>
      <div class="method-grid">
        <div class="method-item">
          <strong>Trường phái áp dụng</strong>
          <p>Áp dụng hệ thống <strong>Tử Vi Đẩu Số Nam Phái</strong> phổ biến tại Việt Nam: an đủ <strong>109 sao</strong> — <strong>14 Chính tinh</strong> (Tử Vi, Thiên Cơ, Thái Dương, Vũ Khúc, Thiên Đồng, Liêm Trinh, Thiên Phủ, Thái Âm, Tham Lang, Cự Môn, Thiên Tướng, Thiên Lương, Thất Sát, Phá Quân) + <strong>95 Phụ tinh</strong>, Tứ Hóa theo Thiên Can năm sinh, Tuần Không, Triệt Lộ, Đại hạn 10 năm theo Ngũ Hành Cục, Tiểu hạn theo Tam hợp năm sinh và 13 sao Lưu niên.</p>
        </div>
        <div class="method-item">
          <strong>Nguồn sách tham khảo</strong>
          <p>Đối chiếu quy tắc an sao và ý nghĩa sao từ các tài liệu kinh điển: <em>Tử Vi Đẩu Số Tân Biên</em> (Vân Đằng Thái Thứ Lang), <em>Tử Vi Hàm Số</em> (Nguyễn Phát Lộc), <em>Tử Vi Đẩu Số Toàn Thư</em> (La Hồng Tiên) và thuật toán lịch thiên văn Việt Nam (Hồ Ngọc Đức, GMT+7).</p>
        </div>
        <div class="method-item">
          <strong>Xử lý giờ địa phương &amp; tháng nhuận</strong>
          <p>Mặc định dùng 12 canh giờ theo múi giờ Việt Nam (UTC+7, kinh tuyến 105°Đ). Khi nhập thêm <em>Nơi sinh + Giờ đồng hồ</em>, hệ thống tự tính hiệu chỉnh kinh độ và Phương trình thời gian (Equation of Time) ra giờ mặt trời thật (lưu ý miền Nam trước 1975 dùng UTC+8). Với ngày thuộc <strong>tháng nhuận âm lịch</strong>, Thiên Bàn ghi rõ <code>(Nhuận)</code> và giữ nguyên tháng âm lịch gốc theo phép tính Nam Phái phổ biến.</p>
        </div>
      </div>
      <div class="method-disclaimer-line">
        <strong>Lưu ý quan trọng:</strong> Kết quả chỉ mang tính tham khảo, chiêm nghiệm văn hóa dân gian — không thay thế tư vấn y tế, tài chính hay pháp lý.
      </div>
    </section>
  `;
}

function renderChartSectionHTML(chart) {
  const ln = chart.luuNien;
  const chapters = generateFiveChapters(chart);
  const essays = generatePalaceEssays(chart);
  const transitReading = generateTransitReading(chart);
  const vanNam = generateVanNamSentences(chart);
  const birthYear = chart.lunar.year;

  const yearOptions = [];
  for (let y = birthYear; y <= birthYear + 95; y++) {
    yearOptions.push(
      `<option value="${y}" ${y === ln.viewYear ? 'selected' : ''}>Năm ${y} (${y - birthYear + 1} tuổi âm)</option>`
    );
  }

  const overviewChapter = chapters[0];
  const fourTasteChapters = chapters.slice(1);

  // Data for "Tổng quan" tab
  const menhPalace = chart.palaces[chart.menhIdx];
  const thanPalace = chart.palaces[chart.thanIdx];
  const tamHopMenh = getTamHopPalaces(chart, chart.menhIdx);
  const tamHopChinhList = tamHopMenh.flatMap((p) => p.chinhTinh.map((s) => `${s.name} (${s.brightness})`));
  const tptcMenh = computeTamPhuongTuChinh(chart, chart.menhIdx);
  const menhPrimary = menhPalace.chinhTinh[0] || getXungChieuPalace(chart, chart.menhIdx).chinhTinh[0];
  const tamHopSentence = menhPrimary && CHINH_TINH_META[menhPrimary.name]
    ? `Bộ sao Tam hợp Mệnh – Tài – Quan (${tamHopChinhList.length ? tamHopChinhList.join(', ') : 'thế Vô Chính Diệu linh hoạt'}) lấy ${menhPrimary.name} làm trục chính, nổi bật với khí chất ${CHINH_TINH_META[menhPrimary.name].trait}.`
    : `Bộ sao Tam hợp Mệnh – Tài – Quan tạo nên nền tảng linh hoạt, dễ thích nghi và phát huy rõ nét khi chọn đúng môi trường đồng điệu.`;

  const gridClasses = [
    'tuvi-grid-4x4',
    chartBwMode ? 'is-bw-mode' : '',
    !chartFitToScreen ? 'is-expanded-mobile' : '',
  ]
    .filter(Boolean)
    .join(' ');

  let tabContentHTML = '';
  if (activeTuViTab === 'banlaso') {
    tabContentHTML = `
      ${renderLegendAndFormulaHTML()}
      ${renderLuuNienAgeTableHTML(chart)}
      ${renderLearnToReadSectionHTML()}
      ${renderMethodTransparencyHTML()}
    `;
  } else if (activeTuViTab === 'tongquan') {
    tabContentHTML = `
      <section class="reading-box section-gap" aria-label="Tổng quan lá số miễn phí">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
          <div class="reading-badge" style="margin:0;">✦ Miễn Phí · Tổng Quan Mệnh – Thân – Tam Phương Tứ Chính &amp; Tứ Hóa</div>
          <a href="#vip-yearly-section" class="btn btn-gold btn-sm" id="jump-to-vip-btn">★ Xem Gói VIP 1 Năm (50.000đ) ↓</a>
        </div>

        <div class="tongquan-summary-grid">
          <div class="tq-card">
            <div class="tq-kicker">Bộ sao Tam hợp Mệnh (Mệnh · Tài · Quan)</div>
            <div class="tq-stars-line">
              ${
                tamHopChinhList.length
                  ? tamHopChinhList.map((st) => `<span class="chip chip-crimson">${escapeHtml(st)}</span>`).join('')
                  : '<span class="chip">Vô Chính Diệu</span>'
              }
            </div>
            <p class="tq-body">${escapeHtml(tamHopSentence)}</p>
          </div>

          <div class="tq-card">
            <div class="tq-kicker">Điểm Tam Phương Tứ Chính (Cung Mệnh)</div>
            <div class="tq-score-head">
              <span class="pdp-verdict-pill verdict-${tptcMenh.level}">
                <i class="v-dot" aria-hidden="true"></i>
                <strong>${escapeHtml(tptcMenh.label)}</strong>
                <span class="tabular">(Tổng ${tptcMenh.totalScore >= 0 ? '+' : ''}${tptcMenh.totalScore} điểm · TB ${tptcMenh.avgScore >= 0 ? '+' : ''}${tptcMenh.avgScore}/cung)</span>
              </span>
            </div>
            <div class="tq-tptc-list tabular">
              ${tptcMenh.items
                .map(
                  (it) => `
                <div class="tq-tptc-row">
                  <span><strong>${escapeHtml(it.palace.name)}</strong> (${escapeHtml(it.role)})</span>
                  <span class="palace-verdict verdict-${it.verdict.level}"><i class="v-dot"></i>${it.verdict.score >= 0 ? '+' : ''}${it.verdict.score} · ${escapeHtml(it.verdict.label)}</span>
                </div>`
                )
                .join('')}
            </div>
          </div>

          <div class="tq-card">
            <div class="tq-kicker">Cung Mệnh &amp; Cung Thân</div>
            <div class="tq-mt-item">
              <strong>Cung Mệnh tại ${escapeHtml(menhPalace.canChi)}:</strong>
              ${menhPalace.chinhTinh.length ? escapeHtml(describeBrightness(menhPalace.chinhTinh)) : `Vô Chính Diệu (chiếu từ ${escapeHtml(getXungChieuPalace(chart, chart.menhIdx).name)})`}.
            </div>
            <div class="tq-mt-item" style="margin-top:6px;">
              <strong>Cung Thân cư ${escapeHtml(thanPalace.name)} (${escapeHtml(thanPalace.canChi)}):</strong>
              ${thanPalace.chinhTinh.length ? escapeHtml(describeBrightness(thanPalace.chinhTinh)) : 'Vô Chính Diệu'} — trung vận gắn nhiều với ${escapeHtml(PALACE_META[thanPalace.name].domain.toLowerCase())}.
            </div>
          </div>

          <div class="tq-card">
            <div class="tq-kicker">Tứ Hóa Năm Sinh (Can ${escapeHtml(chart.pillars.year.can)})</div>
            <div class="tq-tuhoa-grid">
              <div><strong style="color:#8E6B2E;">Hóa Lộc:</strong> ${escapeHtml(chart.tuHoa.loc.target)} → <strong>Cung ${escapeHtml(chart.tuHoa.loc.palace)}</strong> (${escapeHtml(chart.tuHoa.loc.chiName)})</div>
              <div><strong style="color:#8E6B2E;">Hóa Quyền:</strong> ${escapeHtml(chart.tuHoa.quyen.target)} → <strong>Cung ${escapeHtml(chart.tuHoa.quyen.palace)}</strong> (${escapeHtml(chart.tuHoa.quyen.chiName)})</div>
              <div><strong style="color:#1E5B3A;">Hóa Khoa:</strong> ${escapeHtml(chart.tuHoa.khoa.target)} → <strong>Cung ${escapeHtml(chart.tuHoa.khoa.palace)}</strong> (${escapeHtml(chart.tuHoa.khoa.chiName)})</div>
              <div><strong style="color:#8F1D24;">Hóa Kỵ:</strong> ${escapeHtml(chart.tuHoa.ky.target)} → <strong>Cung ${escapeHtml(chart.tuHoa.ky.palace)}</strong> (${escapeHtml(chart.tuHoa.ky.chiName)})</div>
            </div>
          </div>
        </div>

        <h2 style="font-size:22px;margin:18px 0 8px;">Tổng Quan Mệnh Cục — ${escapeHtml(chart.name)}</h2>
        <p style="margin:0 0 14px;font-size:13.5px;color:var(--ink-muted);">
          Luận giải miễn phí đầy đủ từ cấu trúc 109 sao, Tứ Hóa, Mệnh/Thân/Cục và Tam Hợp thực tế trên lá số của bạn.
        </p>

        <article class="chapter-card" style="padding-top:4px;">
          <h3>${overviewChapter.icon} ${escapeHtml(overviewChapter.title)}</h3>
          ${overviewChapter.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
        </article>

        <div class="free-taste-grid">
          ${fourTasteChapters
            .map(
              (ch) => `
            <article class="free-taste-card">
              <h4>${ch.icon} ${escapeHtml(ch.title)}</h4>
              <p>${escapeHtml(ch.paragraphs[0])}</p>
              <p class="free-taste-sub">${escapeHtml(ch.paragraphs[1])}</p>
            </article>`
            )
            .join('')}
        </div>

        ${(() => {
          const mc = getMenhColorProfile(chart.banMenh.hanh, chart.banMenh.napAm);
          return `
          <div class="tuvi-menh-colors" id="tuvi-menh-colors">
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:6px;margin-bottom:8px;">
              <strong style="color:var(--crimson);font-size:14.5px;">✦ Màu Sắc Chủ Đạo Hợp Bản Mệnh (${escapeHtml(mc.napAm)} · Hành ${escapeHtml(mc.hanh)})</strong>
              <span style="font-size:12.5px;color:var(--ink-muted);">${mc.supportHanh} sinh ${mc.hanh} · ${mc.avoidHanh} khắc ${mc.hanh}</span>
            </div>
            <div class="tuvi-menh-swatches-row">
              <div class="tuvi-swatch-group">
                <span class="tuvi-sg-label">Tương sinh (${mc.supportHanh}):</span>
                ${mc.supportSwatches.map((s) => `<span class="color-mini-pill"><i style="background:${s.hex};"></i>${escapeHtml(s.name)}</span>`).join('')}
              </div>
              <div class="tuvi-swatch-group">
                <span class="tuvi-sg-label">Bản mệnh (${mc.hanh}):</span>
                ${mc.ownSwatches.map((s) => `<span class="color-mini-pill"><i style="background:${s.hex};"></i>${escapeHtml(s.name)}</span>`).join('')}
              </div>
              <div class="tuvi-swatch-group">
                <span class="tuvi-sg-label">Nên tiết chế (${mc.avoidHanh}):</span>
                ${mc.avoidSwatches.map((s) => `<span class="color-mini-pill avoid"><i style="background:${s.hex};"></i>${escapeHtml(s.name)}</span>`).join('')}
              </div>
            </div>
          </div>`;
        })()}
      </section>
    `;
  } else if (activeTuViTab === 'daihan') {
    tabContentHTML = `
      <section class="reading-box section-gap" id="tuvi-daihan-tab-section" aria-label="Danh sách 12 Đại hạn 10 năm">
        <div class="reading-badge">◈ Miễn Phí · 12 Chu Kỳ Đại Hạn (Mỗi Hạn 10 Năm)</div>
        <h2 style="font-size:22px;margin-bottom:6px;">Lộ Trình 12 Đại Hạn — ${escapeHtml(chart.name)}</h2>
        <p style="margin:0 0 14px;font-size:13.5px;color:var(--ink-muted);">
          Khởi Đại hạn từ <strong>${chart.cuc.number} tuổi</strong> (${chart.isThuan ? 'Thuận hành' : 'Nghịch hành'}). Bấm vào một Đại hạn để chuyển lá số và phóng to cung tương ứng.
        </p>
        <div class="daihan-list tabular">
          ${chart.daiVanList
            .map((dv) => {
              const p = chart.palaces[dv.chiIdx];
              const v = computePalaceVerdict(p);
              const isCur = dv.index === ln.activeDaiVan.index;
              const chinhStr = p.chinhTinh.length
                ? p.chinhTinh.map((s) => `${s.name} (${s.brightness})`).join(', ')
                : 'Vô Chính Diệu';
              return `
              <button type="button" class="daihan-row ${isCur ? 'is-current' : ''}" data-dv-year="${dv.startYear}" data-dv-chi="${dv.chiIdx}">
                <div class="dh-age-col">
                  <strong>${dv.startAge} – ${dv.endAge} tuổi</strong>
                  <span>${dv.startYear} – ${dv.endYear}</span>
                </div>
                <div class="dh-palace-col">
                  <div class="dh-palace-title">
                    Cung ${escapeHtml(dv.palaceName)} <span class="dh-canchi">(${escapeHtml(p.canChi)})</span>
                    ${isCur ? '<span class="chip chip-gold" style="padding:1px 7px;font-size:11px;margin-left:6px;">★ Đại hạn hiện tại</span>' : ''}
                  </div>
                  <div class="dh-stars">${escapeHtml(chinhStr)} · Trọng tâm: ${escapeHtml(PALACE_META[dv.palaceName].domain)}</div>
                </div>
                <div class="dh-verdict-col">
                  <span class="palace-verdict verdict-${v.level}"><i class="v-dot"></i>${escapeHtml(v.label)} (${v.score >= 0 ? '+' : ''}${v.score})</span>
                </div>
              </button>`;
            })
            .join('')}
        </div>
      </section>
    `;
  } else if (activeTuViTab === 'vannam') {
    tabContentHTML = `
      <section class="reading-box section-gap" id="tuvi-vannam-tab-section" aria-label="Vận năm hiện tại">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
          <div class="reading-badge" style="margin:0;">✦ Miễn Phí · Vận Năm ${ln.viewYear} (${escapeHtml(ln.yearCC.text)} · ${ln.lunarAge} Tuổi Âm)</div>
          <a href="#vip-yearly-section" class="btn btn-gold btn-sm">★ Xem chi tiết 12 tháng VIP (50.000đ) ↓</a>
        </div>
        <h2 style="font-size:22px;margin-bottom:12px;">Tổng Kết Vận Năm ${ln.viewYear}</h2>

        <div class="vannam-grid">
          <article class="vannam-card">
            <div class="vannam-label">1. Tiểu Hạn · Cung ${escapeHtml(ln.tieuVanPalace)} (${escapeHtml(DIA_CHI[ln.tieuVanChi])})</div>
            <p>${escapeHtml(vanNam.tieuHan)}</p>
          </article>
          <article class="vannam-card">
            <div class="vannam-label">2. Lưu Thái Tuế · Cung ${escapeHtml(ln.luuThaiTuePalace)} (${escapeHtml(DIA_CHI[ln.luuThaiTueChi])})</div>
            <p>${escapeHtml(vanNam.luuThaiTue)}</p>
          </article>
          <article class="vannam-card">
            <div class="vannam-label">3. Lưu Tứ Hóa · Can ${escapeHtml(ln.yearCC.can)}</div>
            <div class="tq-tuhoa-grid" style="margin-bottom:8px;">
              <div><strong style="color:#8E6B2E;">L.Hóa Lộc:</strong> ${escapeHtml(ln.luuTuHoa.loc.target)} → <strong>${escapeHtml(ln.luuTuHoa.loc.palace || '—')}</strong></div>
              <div><strong style="color:#8E6B2E;">L.Hóa Quyền:</strong> ${escapeHtml(ln.luuTuHoa.quyen.target)} → <strong>${escapeHtml(ln.luuTuHoa.quyen.palace || '—')}</strong></div>
              <div><strong style="color:#1E5B3A;">L.Hóa Khoa:</strong> ${escapeHtml(ln.luuTuHoa.khoa.target)} → <strong>${escapeHtml(ln.luuTuHoa.khoa.palace || '—')}</strong></div>
              <div><strong style="color:#8F1D24;">L.Hóa Kỵ:</strong> ${escapeHtml(ln.luuTuHoa.ky.target)} → <strong>${escapeHtml(ln.luuTuHoa.ky.palace || '—')}</strong></div>
            </div>
            <p>${escapeHtml(vanNam.luuTuHoa)}</p>
          </article>
        </div>

        <div class="free-transit-note" style="margin-top:14px;">
          <div style="font-size:12.5px;font-weight:700;color:var(--crimson);letter-spacing:0.04em;text-transform:uppercase;margin-bottom:5px;">
            Bối cảnh Đại hạn &amp; Lưu Nguyệt Tháng ${ln.viewMonth} Âm lịch
          </div>
          <p style="margin:0 0 6px;font-size:14px;">${escapeHtml(transitReading.dvText)}</p>
          <p style="margin:0;font-size:14px;">${escapeHtml(transitReading.monthText)}</p>
        </div>
      </section>
    `;
  } else {
    // '12cung'
    tabContentHTML = `
      <section class="reading-box section-gap" id="palace-essays-section" aria-label="Tóm tắt chi tiết 12 cung">
        <div class="reading-badge">◈ Miễn Phí · Bình Giải Từng Cung Theo Sao Thực Tế (12 Cung)</div>
        <h2 style="font-size:22px;margin-bottom:6px;">Bình Giải 12 Cung Trên Lá Số</h2>
        <p style="margin:0 0 14px;font-size:13.5px;color:var(--ink-muted);">
          Mỗi cung được bình giải riêng dựa trên Chính tinh, Tứ Hóa, Cát/Sát tinh và Tuần/Triệt thực sự an tại cung đó. Chạm vào bất kỳ cung nào trên bàn đồ 4×4 để làm nổi bật.
        </p>
        <div class="palace-essays-grid">
          ${essays
            .map((es) => {
              const v = computePalaceVerdict(chart.palaces[es.chiIdx]);
              return `
            <article class="palace-essay-card ${selectedPalaceChi === es.chiIdx ? 'highlighted' : ''}" id="essay-palace-${es.chiIdx}">
              <div class="palace-essay-head">
                <h4>Cung ${escapeHtml(es.palaceName)} <span style="font-weight:400;color:var(--ink-muted);font-size:14px;">(${escapeHtml(es.canChi)})</span></h4>
                <div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;">
                  <span class="palace-verdict verdict-${v.level}"><i class="v-dot"></i>${escapeHtml(v.label)} (${v.score >= 0 ? '+' : ''}${v.score})</span>
                  ${es.isMenh ? '<span class="chip chip-crimson" style="padding:2px 7px;font-size:11.5px;">Mệnh</span>' : ''}
                  ${es.isThan ? '<span class="chip chip-gold" style="padding:2px 7px;font-size:11.5px;">An Thân</span>' : ''}
                </div>
              </div>
              <div class="palace-essay-stars">
                ${
                  es.keyStars.length
                    ? es.keyStars.map((st) => `<span class="chip" style="padding:2px 7px;font-size:12px;">${escapeHtml(st)}</span>`).join('')
                    : '<span class="chip" style="padding:2px 7px;font-size:12px;">Vô Chính Diệu</span>'
                }
              </div>
              <p style="margin:0;font-size:14.5px;">${escapeHtml(es.essay)}</p>
            </article>`;
            })
            .join('')}
        </div>
      </section>
    `;
  }

  return `
    <!-- ================= PART 1: FACTS / CALCULATION (FREE FOR LIFE) ================= -->
    <section class="facts-box section-gap" id="tuvi-facts-section" aria-label="Dữ liệu lá số Tử Vi">
      <div class="chart-toolbar">
        <div>
          <div class="facts-badge" style="margin-bottom:4px;">◈ Miễn Phí Trọn Đời · Lá Số Tử Vi 109 Sao &amp; Luận Giải Cơ Bản</div>
          <div style="font-size:13.5px;color:var(--facts-accent);">
            Đầy đủ <strong>${chart.totalStars} sao</strong> (14 Chính tinh · 95 Phụ tinh) + Tứ Hóa + Tuần/Triệt + Đại hạn / Tiểu hạn / Lưu niên — <strong>không cần tài khoản</strong>.
          </div>
        </div>
        <div class="btn-group">
          <button id="tuvi-export-png-btn" class="btn btn-primary btn-sm">🖼 Tải ảnh PNG</button>
          <button id="tuvi-share-link-btn" class="btn btn-outline btn-sm">🔗 Sao chép link</button>
          <button id="tuvi-save-profile-btn" class="btn btn-gold btn-sm">💾 Lưu vào Hồ Sơ</button>
        </div>
      </div>

      <!-- Summary Facts Table -->
      <div class="facts-kv-grid facts-kv-grid-4 tabular" style="margin-bottom:14px;">
        <div class="kv-item">
          <div class="kv-label">Đương số &amp; Âm Dương</div>
          <div class="kv-val">${escapeHtml(chart.name)} (${chart.amDuongLabel})</div>
        </div>
        <div class="kv-item">
          <div class="kv-label">Bản Mệnh · Cục</div>
          <div class="kv-val">${chart.banMenh.napAm} · ${chart.cuc.name}</div>
        </div>
        <div class="kv-item">
          <div class="kv-label">Mệnh · Thân</div>
          <div class="kv-val">Mệnh ${chart.menhChi} · Thân cư ${chart.thanPalaceName} (${chart.thanChi})</div>
        </div>
        <div class="kv-item">
          <div class="kv-label">Khởi Đại Hạn</div>
          <div class="kv-val">Từ ${chart.cuc.number} tuổi · ${chart.isThuan ? 'Thuận hành' : 'Nghịch hành'}</div>
        </div>
      </div>

      <!-- Đại Hạn / Tiểu Hạn / Lưu Niên Controls -->
      <div class="transit-control-panel">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;">
          <strong style="color:var(--crimson);font-size:14.5px;">Chu Kỳ Đại Hạn (10 năm) · Tiểu Hạn · Lưu Niên · Lưu Nguyệt</strong>
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">
            <label style="font-size:13px;font-weight:600;">Năm xem:
              <select id="tuvi-view-year" style="padding:5px 8px;border-radius:5px;border:1px solid var(--facts-border);margin-left:4px;">
                ${yearOptions.join('')}
              </select>
            </label>
            <label style="font-size:13px;font-weight:600;">Tháng ÂL:
              <select id="tuvi-view-month" style="padding:5px 8px;border-radius:5px;border:1px solid var(--facts-border);margin-left:4px;">
                ${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}" ${ln.viewMonth === i + 1 ? 'selected' : ''}>Tháng ${i + 1}</option>`).join('')}
              </select>
            </label>
          </div>
        </div>

        <div class="daivan-bar" role="tablist" aria-label="Chọn chu kỳ Đại Hạn 10 năm">
          ${chart.daiVanList
            .map(
              (dv) => `
            <button class="dv-btn ${dv.index === ln.activeDaiVan.index ? 'active' : ''}" data-dv-year="${dv.startYear}" data-dv-chi="${dv.chiIdx}">
              <strong>${dv.startAge}–${dv.endAge} tuổi</strong>
              <span>${escapeHtml(dv.palaceName)} (${dv.chiName} · ${dv.startYear}–${dv.endYear})</span>
            </button>`
            )
            .join('')}
        </div>

        <div style="margin-top:8px;font-size:13px;color:var(--facts-accent);display:flex;flex-wrap:wrap;gap:10px;">
          <span><strong>Năm ${ln.viewYear} (${ln.yearCC.text} · ${ln.lunarAge} tuổi âm):</strong></span>
          <span>Đại hạn: <strong>${ln.activeDaiVan.palaceName} (${ln.activeDaiVan.startAge}–${ln.activeDaiVan.endAge})</strong></span>
          <span>· Tiểu hạn: <strong>${ln.tieuVanPalace} (${DIA_CHI[ln.tieuVanChi]})</strong></span>
          <span>· Lưu Thái Tuế: <strong>${ln.luuThaiTuePalace}</strong></span>
          <span>· Lưu Nguyệt T${ln.viewMonth}: <strong>${ln.luuNguyetPalace}</strong></span>
        </div>
      </div>

      <!-- 4 Chart Display Toggles -->
      <div class="tuvi-toggles-bar" aria-label="Tùy chọn hiển thị trên bàn lá số">
        <label class="tuvi-switch">
          <input type="checkbox" id="tuvi-toggle-phutinh" ${showPhuTinh ? 'checked' : ''} />
          <span>Phụ tinh</span>
        </label>
        <label class="tuvi-switch">
          <input type="checkbox" id="tuvi-toggle-luunien" ${showLuuNienOverlay ? 'checked' : ''} />
          <span>Sao lưu năm</span>
        </label>
        <label class="tuvi-switch">
          <input type="checkbox" id="tuvi-toggle-tamhop" ${showTamHopLines ? 'checked' : ''} />
          <span>Đường Tam hợp</span>
        </label>
        <label class="tuvi-switch">
          <input type="checkbox" id="tuvi-toggle-bw" ${chartBwMode ? 'checked' : ''} />
          <span>Lá số đen trắng</span>
        </label>
      </div>

      <!-- Chart View Mode & Scroll Hint -->
      <div class="chart-scroll-hint">
        <span class="mobile-only-hint">${chartFitToScreen ? 'Chạm vào bất kỳ cung nào để phóng to đủ sao &amp; luận giải bên dưới (hỗ trợ chụm 2 ngón phóng to).' : '↔ Vuốt ngang để xem trọn 4×4 (đủ 109 sao) hoặc chạm cung để phóng to chi tiết bên dưới.'}</span>
        <div class="btn-group" style="margin-left:auto;">
          <button class="btn btn-sm ${chartViewMode === 'grid' ? 'btn-primary' : 'btn-subtle'}" id="tuvi-mode-grid">Bàn đồ 4×4</button>
          <button class="btn btn-sm ${chartViewMode === 'list' ? 'btn-primary' : 'btn-subtle'}" id="tuvi-mode-list">Danh sách 12 cung</button>${chartViewMode === 'grid' ? '<button class="btn btn-sm btn-subtle" id="tuvi-fit-toggle">' + (chartFitToScreen ? '🔍 Xem cỡ lớn' : '↔ Vừa màn hình') + '</button>' : ''}
        </div>
      </div>

      ${
        chartViewMode === 'grid'
          ? `
        <div class="chart-frame-outer">
          <div class="chart-scroll-wrap">
            <div class="${gridClasses}" id="tuvi-grid-4x4">
              ${GRID_4X4_POSITIONS.map((g) => renderPalaceCellHTML(chart, g.chi)).join('')}
              ${renderTamHopSvgOverlay(selectedPalaceChi)}

              <!-- Center 2x2 Thiên Bàn -->
              <div class="thien-ban">
                <div>
                  <div class="thien-ban-title">
                    <div class="thien-ban-kicker" style="display:flex;align-items:center;justify-content:center;gap:7px;">
                      <span>✦</span> ${yinyangSvg('yinyang-sm')} <span>THIÊN BÀN · LÁ SỐ TỬ VI</span> <span>✦</span>
                    </div>
                    <h3>${escapeHtml(chart.name)}</h3>
                    <div class="thien-ban-sub">${chart.amDuongLabel} · ${chart.cuc.name} · ${chart.banMenh.napAm}</div>
                  </div>
                  <table class="thien-ban-table tabular">
                    <tr><th>Dương lịch</th><td>${formatDateVN(chart.solar.day, chart.solar.month, chart.solar.year)}</td></tr>
                    <tr><th>Âm lịch</th><td>${formatDateVN(chart.lunar.day, chart.lunar.month, chart.lunar.year)}${chart.lunar.leap ? ' (Nhuận)' : ''} · Năm <strong>${chart.pillars.year.text}</strong></td></tr>
                    <tr><th>Giờ sinh</th><td><strong>${escapeHtml(chart.hourInfo.label)}</strong> (${chart.pillars.hour.text})</td></tr>
                    ${chart.solarCorrection ? `<tr><th>Giờ mặt trời thật</th><td><strong>${formatClockMinutes(chart.solarCorrection.solarMinutes)}</strong> · đã hiệu chỉnh <strong>${chart.solarCorrection.totalMinutes >= 0 ? '+' : ''}${chart.solarCorrection.totalMinutes} phút</strong> so với đồng hồ ${escapeHtml(chart.solarCorrection.clockTime)} — Nơi sinh: ${escapeHtml(chart.solarCorrection.capital)}, ${escapeHtml(chart.solarCorrection.province)} (${chart.solarCorrection.lon}°Đ): kinh độ ${fmtSignedMinutes(chart.solarCorrection.lonMinutes)} · phương trình thời gian ${fmtSignedMinutes(chart.solarCorrection.eotMinutes)}</td></tr>` : ''}
                    <tr><th>Tháng / Ngày</th><td>Tháng ${chart.pillars.month.text} · Ngày ${chart.pillars.day.text}</td></tr>
                    <tr><th>Mệnh / Thân</th><td>Mệnh <strong>${chart.menhChi}</strong> · Thân cư <strong>${chart.thanPalaceName}</strong> (${chart.thanChi})</td></tr>
                    <tr><th>Cục &amp; Đại hạn</th><td><strong>${chart.cuc.name}</strong> · Khởi Đại hạn <strong>${chart.cuc.number} tuổi</strong> (${chart.isThuan ? 'Thuận' : 'Nghịch'})</td></tr>
                    <tr><th>Tuần / Triệt</th><td>Tuần (<strong>${chart.tuanPair.join('–')}</strong>) · Triệt (<strong>${chart.trietPair.join('–')}</strong>)</td></tr>
                    <tr><th>Hạn ${ln.viewYear}</th><td>${ln.lunarAge} tuổi âm · ĐH ${ln.activeDaiVan.palaceName} · TH ${ln.tieuVanPalace}</td></tr>
                  </table>
                </div>

                <div>
                  <div class="thien-ban-tuhoa">
                    <div><strong style="color:#8E6B2E;">Hóa Lộc:</strong> ${chart.tuHoa.loc.target} (${chart.tuHoa.loc.palace})</div>
                    <div><strong style="color:#8E6B2E;">Hóa Quyền:</strong> ${chart.tuHoa.quyen.target} (${chart.tuHoa.quyen.palace})</div>
                    <div><strong style="color:#1E5B3A;">Hóa Khoa:</strong> ${chart.tuHoa.khoa.target} (${chart.tuHoa.khoa.palace})</div>
                    <div><strong style="color:#8F1D24;">Hóa Kỵ:</strong> ${chart.tuHoa.ky.target} (${chart.tuHoa.ky.palace})</div>
                  </div>
                  <div style="text-align:center;font-size:11.5px;color:var(--ink-soft);margin-top:8px;">
                    Thiên Thư v3.10.0 · ${chart.totalStars} sao đầy đủ · Chỉ mang tính tham khảo
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>`
          : `
        <div class="palace-list-mobile">
          ${[...chart.palaces]
            .sort((a, b) => a.palaceOrder - b.palaceOrder)
            .map((p) => renderPalaceCellHTML(chart, p.chiIdx))
            .join('')}
        </div>`
      }

      <!-- ================= ENLARGED PALACE DETAIL PANEL (TOP PRIORITY) ================= -->
      ${renderPalaceDetailPanelHTML(chart, essays)}
    </section>

    <!-- ================= 5 MAIN TABS RIGHT UNDER THE CHART ================= -->
    <nav class="tuvi-main-tabs" role="tablist" aria-label="Các mục xem lá số Tử Vi">
      <button type="button" role="tab" aria-selected="${activeTuViTab === 'banlaso'}" class="${activeTuViTab === 'banlaso' ? 'active' : ''}" data-tuvi-tab="banlaso">Bàn lá số</button>
      <button type="button" role="tab" aria-selected="${activeTuViTab === 'tongquan'}" class="${activeTuViTab === 'tongquan' ? 'active' : ''}" data-tuvi-tab="tongquan">Tổng quan</button>
      <button type="button" role="tab" aria-selected="${activeTuViTab === 'daihan'}" class="${activeTuViTab === 'daihan' ? 'active' : ''}" data-tuvi-tab="daihan">Đại hạn</button>
      <button type="button" role="tab" aria-selected="${activeTuViTab === 'vannam'}" class="${activeTuViTab === 'vannam' ? 'active' : ''}" data-tuvi-tab="vannam">Vận năm</button>
      <button type="button" role="tab" aria-selected="${activeTuViTab === '12cung'}" class="${activeTuViTab === '12cung' ? 'active' : ''}" data-tuvi-tab="12cung">12 cung</button>
    </nav>

    <div id="tuvi-tab-panel" role="tabpanel">
      ${tabContentHTML}
    </div>

    <!-- ================= PAID VIP TIER — 50,000 VND 1-YEAR OVERVIEW (OPTIONAL) ================= -->
    ${renderVipYearlySectionHTML(chart)}

    <div class="disclaimer-strip">${DISCLAIMER_SHORT}</div>
  `;
}


// Thanh toán gói VIP qua SePay (12/12): tạo mã đơn -> hiện QR -> hỏi trạng
// thái mỗi 5 giây -> tiền về (webhook SePay) thì mở khóa. KHÔNG mở khóa
// miễn phí nữa — chỉ xem thử Tháng 1 là demo.
const THIENTHU_PAY_API = 'https://cheezy-hoantien-api.cheezyonground.workers.dev';
function startThienThuPayment(body, pkg, year, onPaid) {
  const img = body.querySelector('#vip-qr-img');
  const statusEl = body.querySelector('#vip-pay-status');
  const checkBtn = body.querySelector('#modal-vip-check-pay');
  let code = null;
  let timer = null;
  let stopped = false;
  const setStatus = (t) => { if (statusEl) statusEl.textContent = t; };
  const stop = () => { stopped = true; if (timer) { clearInterval(timer); timer = null; } };
  const check = async (manual) => {
    if (!code || stopped) return;
    try {
      const r = await fetch(THIENTHU_PAY_API + '/api/thienthu/order-status?code=' + encodeURIComponent(code));
      const d = await r.json();
      if (d && d.ok && d.paid) {
        stop();
        setStatus('Đã nhận được thanh toán — đang mở khóa…');
        onPaid();
        return;
      }
      if (manual) setStatus('Chưa thấy giao dịch cho mã ' + code + '. Bạn chuyển khoản đúng 50.000đ kèm nội dung ' + code + ' rồi bấm kiểm tra lại nhé (tiền thường về trong 1 phút).');
    } catch (e) {
      if (manual) setStatus('Chưa kiểm tra được, bạn thử lại sau ít giây nhé.');
    }
  };
  (async () => {
    try {
      const r = await fetch(THIENTHU_PAY_API + '/api/thienthu/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ package: pkg, year }),
      });
      const d = await r.json();
      if (!d || !d.ok) throw new Error('order failed');
      code = d.code;
      if (img) img.src = d.qr_url;
      setStatus('Quét QR hoặc chuyển khoản 50.000đ với nội dung: ' + code + ' — hệ thống tự mở khóa khi tiền về.');
      timer = setInterval(() => check(false), 5000);
      setTimeout(stop, 15 * 60 * 1000);
    } catch (e) {
      setStatus('Chưa tạo được mã thanh toán, bạn đóng hộp thoại rồi mở lại giúp mình nhé.');
    }
  })();
  if (checkBtn) checkBtn.addEventListener('click', () => check(true));
}

function openVipSupportModal(chart, onUnlockDemo) {
  const modal = document.getElementById('export-modal');
  const titleEl = document.getElementById('export-modal-title');
  const body = document.getElementById('export-modal-body');
  if (!modal || !body) return;
  if (titleEl) titleEl.textContent = `Mở Khóa Tổng Quan Tử Vi 1 Năm (${chart.luuNien.viewYear})`;

  body.innerHTML = `
    <div class="vip-modal-banner">
      <div class="vip-kicker" style="color:var(--gold-light);">✦ GÓI VIP ỦNG HỘ NHÀ PHÁT TRIỂN</div>
      <div style="font-family:var(--font-serif);font-size:26px;font-weight:700;color:#FFF8EC;margin:4px 0;">50.000đ / trọn năm ${chart.luuNien.viewYear}</div>
      <div style="font-size:13.5px;color:rgba(255,248,236,0.9);">
        Dành cho lá số <strong>${escapeHtml(chart.name)}</strong> (${chart.pillars.year.text} · ${chart.cuc.name})
      </div>
    </div>

    <div style="margin-top:14px;font-size:14px;line-height:1.6;">
      <p style="margin:0 0 10px;">
        <strong>Thiên Thư</strong> giữ hoàn toàn miễn phí lá số 109 sao, lịch vạn niên, giải mã giấc mơ và các công cụ văn hóa dân gian. Gói <strong>Tổng Quan 1 Năm (50.000đ)</strong> là phần mở rộng chuyên sâu giúp bạn có góc nhìn chi tiết đủ 12 tháng âm lịch, đồng thời <strong>ủng hộ nhà phát triển</strong> duy trì ứng dụng sạch, không quảng cáo phiền nhiễu.
      </p>
      <div class="facts-box" style="padding:12px;margin-bottom:12px;">
        <div style="font-size:12.5px;font-weight:700;color:var(--crimson);margin-bottom:6px;">Thông tin ủng hộ &amp; kích hoạt gói VIP (50.000đ):</div>
        <div style="font-size:13.5px;">• <strong>Gói:</strong> Tổng Quan Tử Vi 1 Năm (${chart.luuNien.viewYear}) — <strong>50.000 VNĐ</strong></div>
        <div style="font-size:13.5px;">• <strong>Nội dung chuyển khoản:</strong> <code>THIENTHU VIP ${chart.luuNien.viewYear}</code></div>
        <div style="font-size:12.5px;color:var(--ink-muted);margin-top:4px;">Quét mã QR bên dưới để chuyển khoản đúng <strong>50.000đ</strong> kèm nội dung trên. Hệ thống tự nhận diện giao dịch và mở khóa ngay khi tiền về — bạn nhận thêm <strong>Mã VIP</strong> để khôi phục lá số khi đổi máy.</div>
      </div>
      <div style="text-align:center;margin:10px 0;">
        <img id="vip-qr-img" alt="Mã QR chuyển khoản 50.000đ" style="width:220px;height:220px;border-radius:12px;border:1px solid var(--border,#ddd);background:#fff;" />
        <div id="vip-pay-status" style="font-size:13px;color:var(--ink-muted);margin-top:8px;">Đang tạo mã thanh toán…</div>
      </div>
      <div class="btn-group" style="justify-content:flex-end;">
        <button id="modal-vip-check-pay" class="btn btn-gold">Tôi đã chuyển khoản — Kiểm tra &amp; mở khóa</button>
      </div>
    </div>
  `;

  modal.classList.add('open');
  startThienThuPayment(body, 'tuvi', chart.luuNien.viewYear, () => {
    modal.classList.remove('open');
    onUnlockDemo();
  });
}

function renderTuViView(container, app) {
  const profiles = loadProfiles();

  // P0.4 — lá số đang xem có trùng với một hồ sơ đã lưu không (so theo dữ liệu sinh)?
  const viewingSavedProfile =
    profiles.find(
      (p) =>
        p.birthDate === currentFormState.birthDate &&
        (p.calendarType || 'solar') === (currentFormState.calendarType || 'solar') &&
        Number(p.hourIdx) === Number(currentFormState.hourIdx) &&
        p.gender === currentFormState.gender,
    ) || null;
  const tuviFormCollapsed = !!viewingSavedProfile && !tuviFormManuallyExpanded;

  // Auto-render chart on first open so users immediately experience the VIP 109-star chart
  if (!currentChart) {
    buildChartFromState();
  }

  container.innerHTML = `
    <div class="page-header-bar">
      <div>
        <div class="editorial-kicker">✦ TỬ VI ĐẨU SỐ CỔ TRUYỀN · NAM PHÁI · MIỄN PHÍ TRỌN ĐỜI ✦</div>
        <h1 class="page-title">Lập Lá Số Tử Vi 109 Sao Miễn Phí</h1>
        <p class="page-subtitle">Miễn phí trọn đời đủ 14 Chính tinh, 95 Phụ tinh, Tứ Hóa, Tuần/Triệt, Đại hạn / Tiểu hạn / Lưu niên &amp; luận giải cơ bản — không cần tài khoản. Gói VIP Tổng Quan 1 Năm (50.000đ) tùy chọn.</p>
      </div>
      <button class="inline-back-btn" data-nav="home">← Trang chủ</button>
    </div>

    ${profiles.length
      ? `
    <div class="saved-chart-bar" id="tuvi-saved-bar">
      <div class="saved-chart-info">
        📂 <strong>Đang xem: ${escapeHtml(currentChart ? currentChart.name : currentFormState.name || 'Đương số')}</strong>
        ${viewingSavedProfile ? `<span style="color:var(--ink-muted);"> · Hồ sơ đã lưu (${escapeHtml(viewingSavedProfile.relation)})</span>` : `<span style="color:var(--ink-muted);"> · chưa lưu vào Hồ sơ</span>`}
      </div>
      <div class="btn-group" style="margin:0;">
        <select id="tuvi-profile-picker" aria-label="Đổi hồ sơ">
          <option value="">— Đổi hồ sơ —</option>
          ${profiles.map((p) => `<option value="${escapeHtml(p.id)}" ${viewingSavedProfile && viewingSavedProfile.id === p.id ? 'selected' : ''}>${escapeHtml(p.name)} (${escapeHtml(p.relation)})</option>`).join('')}
        </select>
        <button type="button" id="tuvi-new-chart-btn" class="btn btn-outline btn-sm">+ Lập lá số mới</button>
      </div>
    </div>`
      : ''}

    <section class="card vip-form-card ${tuviFormCollapsed ? 'tuvi-form-collapsed' : ''}" id="tuvi-form-card">
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px;">
        <h2 style="font-size:19px;margin:0;">Thông Tin An Sao Lá Số</h2>
        <div class="btn-group">
          <button type="button" id="tuvi-load-sample1995-btn" class="btn btn-outline btn-sm">✦ Mẫu 15/03/1995 (Tý)</button>
          <button type="button" id="tuvi-load-sample-btn" class="btn btn-gold btn-sm">✦ Xem lá số mẫu (1992)</button>
          ${tuviFormCollapsed
            ? `<button type="button" id="tuvi-toggle-form-btn" class="btn btn-outline btn-sm">✎ Sửa thông tin lá số</button>`
            : `<button type="button" id="tuvi-toggle-form-btn" class="btn btn-subtle btn-sm">▾ Thu gọn form</button>`}
        </div>
      </div>

      <div class="tuvi-form-body">
      <form id="tuvi-form">
        <div class="form-grid form-grid-4">
          <div class="field" style="grid-column:span 2 / auto;">
            <label for="tv-name">Tên / Biệt danh</label>
            <input id="tv-name" name="name" type="text" value="${escapeHtml(currentFormState.name)}" required placeholder="Nhập họ tên..." />
          </div>
          <div class="field">
            <label for="tv-gender">Giới tính</label>
            <select id="tv-gender" name="gender">
              <option value="nam" ${currentFormState.gender === 'nam' ? 'selected' : ''}>Nam</option>
              <option value="nu" ${currentFormState.gender === 'nu' ? 'selected' : ''}>Nữ</option>
            </select>
          </div>
          <div class="field">
            <label>Loại lịch</label>
            <div class="seg-toggle" role="group" aria-label="Loại lịch">
              <button type="button" data-cal="solar" class="${currentFormState.calendarType === 'solar' ? 'active' : ''}">Dương lịch</button>
              <button type="button" data-cal="lunar" class="${currentFormState.calendarType === 'lunar' ? 'active' : ''}">Âm lịch</button>
            </div>
            <input type="hidden" id="tv-cal" name="calendarType" value="${escapeHtml(currentFormState.calendarType || 'solar')}" />
            <div style="font-size:11.5px;color:var(--ink-muted);">Mặc định: Dương lịch — đa số chỉ nhớ ngày Dương.</div>
          </div>
          <div class="field" style="grid-column:span 2 / auto;">
            <label for="tv-date">Ngày sinh</label>
            <input id="tv-date" name="birthDate" type="date" value="${escapeHtml(currentFormState.birthDate)}" required min="1905-01-01" max="${getTodayLocal().iso}" />
            <div class="cal-preview" id="tv-cal-preview" aria-live="polite"></div>
          </div>
          <div class="field" style="grid-column:span 2 / auto;">
            <label for="tv-hour">Giờ sinh (12 canh giờ)</label>
            <select id="tv-hour" name="hourIdx">
              ${CANH_GIO.map(
                (g) => `<option value="${g.idx}" ${Number(currentFormState.hourIdx) === g.idx ? 'selected' : ''}>${escapeHtml(g.label)}</option>`
              ).join('')}
            </select>
          </div>
          <div class="field">
            <label for="tv-view-year-input">Năm xem hạn</label>
            <input id="tv-view-year-input" name="viewYear" type="number" min="1920" max="2100" value="${currentFormState.viewYear}" />
          </div>
          <div class="field" style="justify-content:flex-end;">
            <button type="submit" id="tuvi-submit-btn" class="btn btn-primary" style="width:100%;">✦ Lập Lá Số</button>
          </div>
          <details style="grid-column:1 / -1;">
            <summary style="cursor:pointer;font-size:13px;font-weight:600;color:var(--crimson);">Hiệu chỉnh giờ mặt trời thật (tùy chọn)</summary>
            <div class="form-grid form-grid-4" style="margin-top:10px;">
              <div class="field" style="grid-column:span 2 / auto;">
                <label for="tv-clocktime">Giờ sinh theo đồng hồ</label>
                <input id="tv-clocktime" name="clockTime" type="time" value="${escapeHtml(currentFormState.clockTime || '')}" />
                <div style="font-size:11.5px;color:var(--ink-muted);margin-top:4px;">Giờ:phút trên giấy khai sinh (vd. 07:20). Chỉ dùng khi đã chọn Nơi sinh.</div>
              </div>
              <div class="field" style="grid-column:span 2 / auto;">
                <label for="tv-birthplace">Nơi sinh — hiệu chỉnh giờ mặt trời thật</label>
                <select id="tv-birthplace" name="birthplace">
                  <option value="">— Không hiệu chỉnh (dùng canh giờ đã chọn) —</option>
                  ${BIRTHPLACE_TABLE.map(
                    (p) => `<option value="${p.code}" ${currentFormState.birthplace === p.code ? 'selected' : ''}>${escapeHtml(p.province)} (${escapeHtml(p.capital)})</option>`
                  ).join('')}
                </select>
                <div id="tv-solar-hint" style="font-size:11.5px;color:var(--ink-muted);margin-top:4px;"></div>
                <div style="font-size:11px;color:var(--ink-muted);margin-top:2px;">Áp dụng múi giờ UTC+7 (kinh tuyến 105°Đ). Người sinh ở miền Nam trước 1975 dùng UTC+8 nên kết quả có thể lệch 1 giờ.</div>
              </div>
            </div>
          </details>
        </div>
      </form>
      </div>
      <p class="tuvi-form-note" style="margin:12px 0 0;font-size:12.5px;color:var(--ink-muted);line-height:1.6;">✓ Thuật toán an sao <strong>Tử Vi Đẩu Số Nam Phái</strong>: an đủ <strong>109 sao — 14 Chính tinh</strong> (Tử Vi, Thiên Cơ, Thái Dương, Vũ Khúc, Thiên Đồng, Liêm Trinh, Thiên Phủ, Thái Âm, Tham Lang, Cự Môn, Thiên Tướng, Thiên Lương, Thất Sát, Phá Quân) + 95 Phụ tinh, Tứ Hóa, Tuần/Triệt. Đã kiểm chứng đủ 14/14 chính tinh trên nhiều lá số mẫu. Xem chi tiết ở mục “Minh bạch phương pháp” bên dưới lá số.</p>
    </section>

    <div id="tuvi-result-mount">
      ${renderChartSectionHTML(currentChart)}
    </div>
  `;

  function rerenderChartMount() {
    const mount = container.querySelector('#tuvi-result-mount');
    if (!mount || !currentChart) return;
    mount.innerHTML = renderChartSectionHTML(currentChart);
    bindChartEvents();
  }

  // Mobile: co bản đồ 4x4 vừa màn hình (zoom = chiều rộng khung / chiều rộng tự nhiên 700px).
  // Reset zoom trước khi đo để tránh đo sai sau lần zoom trước.
  function applyChartFit() {
    const grid = document.querySelector('#tuvi-grid-4x4');
    const wrap = grid ? grid.closest('.chart-scroll-wrap') : null;
    if (!grid || !wrap) return;
    grid.style.zoom = '';
    if (chartViewMode !== 'grid' || !chartFitToScreen || window.innerWidth >= 960) return;
    const natural = grid.scrollWidth || 700;
    const avail = wrap.clientWidth || 0;
    if (avail > 0 && natural > avail) grid.style.zoom = String(avail / natural);
  }

  function bindChartEvents() {
    const mount = container.querySelector('#tuvi-result-mount');
    if (!mount || !currentChart) return;

    // Click palace cell -> highlight Tam Hợp + open/update enlarged detail panel + highlight essay
    mount.querySelectorAll('[data-palace-chi]').forEach((el) => {
      const selectPalace = () => {
        selectedPalaceChi = Number(el.dataset.palaceChi);
        rerenderChartMount();
        const essayCard = mount.querySelector(`#essay-palace-${selectedPalaceChi}`);
        if (essayCard) essayCard.classList.add('highlighted');
        const detailPanel = mount.querySelector('#tuvi-palace-detail-panel');
        if (detailPanel && window.innerWidth < 960) {
          detailPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      };
      el.addEventListener('click', selectPalace);
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectPalace();
        }
      });
    });

    // Quick palace navigation inside enlarged detail panel
    mount.querySelectorAll('[data-select-palace]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedPalaceChi = Number(btn.dataset.selectPalace);
        rerenderChartMount();
      });
    });

    // 5 main tabs right under the chart
    mount.querySelectorAll('[data-tuvi-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTuViTab = btn.dataset.tuviTab || 'banlaso';
        rerenderChartMount();
      });
    });

    // Lưu niên 13-60 age table row jump & expand/collapse
    mount.querySelectorAll('[data-jump-year]').forEach((tr) => {
      tr.addEventListener('click', () => {
        const yr = Number(tr.dataset.jumpYear);
        if (!Number.isFinite(yr)) return;
        currentFormState.viewYear = yr;
        currentChart.luuNien = computeLuuNien(currentChart, yr, currentFormState.viewMonth);
        const yearInput = container.querySelector('#tv-view-year-input');
        if (yearInput) yearInput.value = yr;
        rerenderChartMount();
        showToast(`Đã chuyển lá số sang năm ${yr} (${currentChart.luuNien.yearCC.text}).`);
      });
    });

    mount.querySelector('#tuvi-luunien-expand-btn')?.addEventListener('click', () => {
      luuNienTableExpanded = !luuNienTableExpanded;
      rerenderChartMount();
    });

    // Click Đại Hạn decade button (both top bar and Đại hạn tab list)
    mount.querySelectorAll('[data-dv-year]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const yr = Number(btn.dataset.dvYear);
        currentFormState.viewYear = yr;
        currentChart.luuNien = computeLuuNien(currentChart, yr, currentFormState.viewMonth);
        selectedPalaceChi = Number(btn.dataset.dvChi);
        const yearInput = container.querySelector('#tv-view-year-input');
        if (yearInput) yearInput.value = yr;
        rerenderChartMount();
        showToast(`Đã chuyển sang Đại hạn từ năm ${yr}.`);
      });
    });

    mount.querySelector('#tuvi-view-year')?.addEventListener('change', (e) => {
      const yr = Number(e.target.value);
      currentFormState.viewYear = yr;
      currentChart.luuNien = computeLuuNien(currentChart, yr, currentFormState.viewMonth);
      const yearInput = container.querySelector('#tv-view-year-input');
      if (yearInput) yearInput.value = yr;
      rerenderChartMount();
    });

    mount.querySelector('#tuvi-view-month')?.addEventListener('change', (e) => {
      const m = Number(e.target.value);
      currentFormState.viewMonth = m;
      currentChart.luuNien = computeLuuNien(currentChart, currentFormState.viewYear, m);
      rerenderChartMount();
    });

    // 4 chart display toggles
    mount.querySelector('#tuvi-toggle-phutinh')?.addEventListener('change', (e) => {
      showPhuTinh = e.target.checked;
      rerenderChartMount();
    });

    mount.querySelector('#tuvi-toggle-luunien')?.addEventListener('change', (e) => {
      showLuuNienOverlay = e.target.checked;
      rerenderChartMount();
    });

    mount.querySelector('#tuvi-toggle-tamhop')?.addEventListener('change', (e) => {
      showTamHopLines = e.target.checked;
      rerenderChartMount();
    });

    mount.querySelector('#tuvi-toggle-bw')?.addEventListener('change', (e) => {
      chartBwMode = e.target.checked;
      rerenderChartMount();
    });

    mount.querySelector('#tuvi-mode-grid')?.addEventListener('click', () => {
      chartViewMode = 'grid';
      rerenderChartMount();
    });

    mount.querySelector('#tuvi-mode-list')?.addEventListener('click', () => {
      chartViewMode = 'list';
      rerenderChartMount();
    });

    mount.querySelector('#tuvi-fit-toggle')?.addEventListener('click', () => {
      chartFitToScreen = !chartFitToScreen;
      rerenderChartMount();
    });
    applyChartFit();

    // Two-finger pinch-zoom on the 4x4 chart (non-intrusive: ignores single-finger taps, does not affect PNG export)
    const chartWrap = mount.querySelector('.chart-scroll-wrap');
    const chartGrid = mount.querySelector('#tuvi-grid-4x4');
    if (chartWrap && chartGrid && !chartWrap.dataset.pinchBound) {
      chartWrap.dataset.pinchBound = '1';
      let pinchStartDist = 0;
      let pinchBaseZoom = 1;
      let pinchStartZoom = 1;
      const touchDist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);

      chartWrap.addEventListener(
        'touchstart',
        (e) => {
          if (e.touches.length === 2) {
            pinchStartDist = touchDist(e.touches);
            const cur = parseFloat(chartGrid.style.zoom);
            if (!pinchStartDist) return;
            if (!chartGrid.dataset.baseZoom) {
              chartGrid.dataset.baseZoom = String(Number.isFinite(cur) && cur > 0 ? cur : 1);
            }
            pinchBaseZoom = parseFloat(chartGrid.dataset.baseZoom) || 1;
            pinchStartZoom = Number.isFinite(cur) && cur > 0 ? cur : pinchBaseZoom;
          }
        },
        { passive: true }
      );

      chartWrap.addEventListener(
        'touchmove',
        (e) => {
          if (e.touches.length === 2 && pinchStartDist > 0) {
            e.preventDefault();
            const d = touchDist(e.touches);
            const nextZoom = Math.min(pinchBaseZoom * 2.4, Math.max(pinchBaseZoom, pinchStartZoom * (d / pinchStartDist)));
            chartGrid.style.zoom = String(nextZoom);
          }
        },
        { passive: false }
      );

      chartWrap.addEventListener(
        'touchend',
        (e) => {
          if (e.touches.length < 2) {
            pinchStartDist = 0;
          }
        },
        { passive: true }
      );
    }

    if (!window.__tuviFitResizeBound) {
      window.__tuviFitResizeBound = true;
      let __tuviFitTimer = null;
      window.addEventListener('resize', () => {
        if (__tuviFitTimer) clearTimeout(__tuviFitTimer);
        __tuviFitTimer = setTimeout(applyChartFit, 120);
      });
    }

    // VIP Upgrade & Demo controls — demo CHỈ xem thử Tháng 1, trọn bộ chỉ mở qua modal 50.000đ
    const triggerPaidUnlock = () => {
      vipPaidUnlocked = true;
      // P0.3 — cấp Mã VIP + lưu localStorage để khôi phục khi đổi máy / xóa trình duyệt.
      const code = encodeVipCode({
        birthDate: currentFormState.birthDate,
        calendarType: currentFormState.calendarType,
        hourIdx: currentFormState.hourIdx,
        gender: currentFormState.gender,
        viewYear: currentChart.luuNien.viewYear,
      });
      if (code) {
        saveVipState({
          code,
          viewYear: currentChart.luuNien.viewYear,
          birthDate: currentFormState.birthDate,
          calendarType: currentFormState.calendarType,
          hourIdx: currentFormState.hourIdx,
          gender: currentFormState.gender,
          name: currentChart.name,
          unlockedAt: new Date().toISOString(),
        });
      }
      rerenderChartMount();
      showToast('Đã mở khóa trọn bộ Tổng Quan Tử Vi 1 Năm (VIP). Mã VIP của bạn nằm ở thẻ Mã VIP bên dưới — nhớ lưu lại nhé.');
    };
    const triggerDemoPreview = () => {
      vipDemoUnlocked = true;
      rerenderChartMount();
      showToast('Đang xem thử miễn phí — Tháng 1 Âm lịch. Mở khóa VIP 50.000đ để xem đủ 12 tháng.');
      document.querySelector('.vip-preview-sample')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    const triggerUpgradeModal = () => openVipSupportModal(currentChart, triggerPaidUnlock);

    mount.querySelector('#vip-upgrade-btn')?.addEventListener('click', triggerUpgradeModal);
    mount.querySelector('#vip-upgrade-btn-bottom')?.addEventListener('click', triggerUpgradeModal);
    mount.querySelector('#vip-unlock-demo-btn')?.addEventListener('click', triggerDemoPreview);
    mount.querySelector('#vip-unlock-demo-btn-bottom')?.addEventListener('click', triggerDemoPreview);
    mount.querySelector('#vip-lock-demo-btn')?.addEventListener('click', () => {
      vipDemoUnlocked = false;
      vipPaidUnlocked = false;
      rerenderChartMount();
    });

    // Export PNG
    mount.querySelector('#tuvi-export-png-btn')?.addEventListener('click', () => {
      try {
        const { dataUrl, filename } = downloadChartPNG(currentChart, { showLuuNien: showLuuNienOverlay });
        const modal = document.getElementById('export-modal');
        const titleEl = document.getElementById('export-modal-title');
        const body = document.getElementById('export-modal-body');
        if (titleEl) titleEl.textContent = 'Xuất ảnh Lá Số & Chia Sẻ';
        if (modal && body) {
          body.innerHTML = `
            <p style="margin:0 0 8px;font-size:14px;">Đã tạo và tải xuống ảnh lá số <strong>${escapeHtml(filename)}</strong> (độ phân giải cao 1600×1860px, kèm tên <strong>Thiên Thư</strong> và ghi chú tham khảo).</p>
            <img class="export-preview" src="${dataUrl}" alt="Ảnh xuất Lá Số Tử Vi Thiên Thư" />
            <div class="btn-group">
              <a class="btn btn-primary btn-sm" href="${dataUrl}" download="${escapeHtml(filename)}">⬇ Tải lại PNG</a>
            </div>
          `;
          modal.classList.add('open');
        }
        showToast('Đã xuất ảnh lá số PNG thành công!');
      } catch (err) {
        console.error(err);
        showToast('Không thể xuất ảnh PNG trên trình duyệt này.', 'error');
      }
    });

    // Share link
    mount.querySelector('#tuvi-share-link-btn')?.addEventListener('click', async () => {
      const url = buildShareUrl(currentFormState);
      let copied = false;
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(url);
          copied = true;
        }
      } catch {
        copied = false;
      }
      const modal = document.getElementById('export-modal');
      const titleEl = document.getElementById('export-modal-title');
      const body = document.getElementById('export-modal-body');
      if (titleEl) titleEl.textContent = 'Chia Sẻ Liên Kết Lá Số';
      if (modal && body) {
        body.innerHTML = `
          <p style="margin:0 0 8px;font-size:14px;">${copied ? '✅ Đã sao chép liên kết chia sẻ lá số vào bộ nhớ tạm!' : 'Sao chép liên kết bên dưới để chia sẻ lá số này:'}</p>
          <input type="text" readonly value="${escapeHtml(url)}" style="width:100%;padding:9px;border:1px solid var(--paper-border);border-radius:6px;background:#fff;font-size:13px;" onclick="this.select()" />
          <p style="margin:8px 0 0;font-size:12.5px;color:var(--ink-muted);">Liên kết chỉ chứa tham số ngày/giờ sinh để trình duyệt người nhận tự tính toán, không lưu dữ liệu trên máy chủ.</p>
        `;
        modal.classList.add('open');
      }
      showToast(copied ? 'Đã sao chép liên kết chia sẻ!' : 'Đã tạo liên kết chia sẻ.');
    });

    // Save current chart to Hồ Sơ Gia Đình
    mount.querySelector('#tuvi-save-profile-btn')?.addEventListener('click', () => {
      const saved = upsertProfile({
        name: currentFormState.name,
        relation: 'Bản thân',
        birthDate: currentFormState.birthDate,
        calendarType: currentFormState.calendarType,
        hourIdx: currentFormState.hourIdx,
        gender: currentFormState.gender,
        notes: `Đã lưu từ lá số Tử Vi (${currentChart.pillars.year.text})`,
      });
      setActiveProfileId(saved.id);
      app.updateHeaderProfile();
      showToast(`Đã lưu "${saved.name}" vào Hồ Sơ Gia Đình!`);
    });

    // P0.3 — Mã VIP trong khu vực VIP: sao chép / tải thẻ / khôi phục bằng mã
    mount.querySelector('#vip-copy-code-btn')?.addEventListener('click', async () => {
      const code = loadVipState()?.code || '';
      if (!code) return;
      const ok = await copyTextToClipboard(code);
      showToast(ok ? 'Đã sao chép Mã VIP.' : `Mã VIP của bạn: ${code}`);
    });
    mount.querySelector('#vip-download-code-btn')?.addEventListener('click', () => downloadVipCodeCard());
    mount.querySelector('#vip-restore-btn')?.addEventListener('click', () => {
      const raw = mount.querySelector('#vip-restore-code')?.value || '';
      if (!raw.trim()) {
        showToast('Bạn nhập Mã VIP vào ô trước nhé.');
        return;
      }
      const r = restoreFromVipCode(raw, currentFormState.name || currentChart?.name || '');
      if (!r.ok) {
        showToast(r.error);
        return;
      }
      if (r.vipActive) vipPaidUnlocked = true;
      setTuViIncomingData({
        birthDate: r.data.birthDate,
        calendarType: r.data.calendarType,
        hourIdx: r.data.hourIdx,
        gender: r.data.gender,
        name: r.profile.name,
        viewYear: r.viewYear,
      });
      tuviFormManuallyExpanded = false;
      renderTuViView(container, app);
      showToast(
        r.vipActive
          ? `Đã khôi phục lá số "${r.profile.name}" + VIP năm ${r.viewYear}.`
          : `Đã khôi phục lá số "${r.profile.name}". Mã VIP năm ${r.viewYear} đã hết hạn nên chỉ khôi phục lá số (không mở VIP).`,
      );
    });
  }

  // Form submission
  container.querySelector('#tuvi-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    currentFormState = {
      name: String(fd.get('name') || 'Đương số').trim(),
      birthDate: String(fd.get('birthDate')),
      calendarType: String(fd.get('calendarType') || 'solar'),
      hourIdx: Number(fd.get('hourIdx')),
      clockTime: String(fd.get('clockTime') || '').trim(),
      birthplace: String(fd.get('birthplace') || '').trim(),
      gender: String(fd.get('gender') || 'nam'),
      viewYear: Number(fd.get('viewYear')) || 2026,
      viewMonth: currentFormState.viewMonth || 1,
    };
    if (currentFormState.birthDate && currentFormState.birthDate > getTodayLocal().iso) { showToast('Ngày sinh không được là ngày trong tương lai. Vui lòng chọn lại ngày sinh.'); return; }
    buildChartFromState();
    rerenderChartMount();
    showToast(`Đã lập lá số ${currentChart.totalStars} sao cho ${currentChart.name}.`);
  });

  // Live preview: hiệu chỉnh giờ mặt trời thật khi đổi Nơi sinh / Giờ đồng hồ / Ngày sinh
  const updateSolarHint = () => {
    const hint = container.querySelector('#tv-solar-hint');
    if (!hint) return;
    const bpCode = container.querySelector('#tv-birthplace')?.value || '';
    const clockStr = container.querySelector('#tv-clocktime')?.value || '';
    const bp = BIRTHPLACE_BY_CODE[bpCode] || null;
    const clockMin = parseClockTime(clockStr);
    const hourSel = container.querySelector('#tv-hour');
    if (!bp) {
      hint.textContent = 'Chưa chọn nơi sinh — lá số dùng đúng canh giờ đã chọn.';
      return;
    }
    if (clockMin === null) {
      hint.textContent = 'Đã chọn nơi sinh — nhập thêm giờ sinh theo đồng hồ để hiệu chỉnh.';
      return;
    }
    const parsed = parseISODate(container.querySelector('#tv-date')?.value || '');
    let solarForEoT = parsed;
    if (parsed && container.querySelector('#tv-cal')?.value === 'lunar') {
      const s = convertLunar2Solar(parsed.day, parsed.month, parsed.year, false, 7);
      if (s) solarForEoT = s;
    }
    if (!solarForEoT) {
      hint.textContent = '';
      return;
    }
    const corr = computeSolarCorrection({ clockMinutes: clockMin, lon: bp.lon, solar: solarForEoT });
    if (hourSel) hourSel.value = String(corr.solarChiIdx);
    hint.textContent = `Giờ mặt trời thật: ${formatClockMinutes(corr.solarMinutes)} (${CANH_GIO[corr.solarChiIdx].chi}) — đã hiệu chỉnh ${corr.totalMinutes >= 0 ? '+' : ''}${corr.totalMinutes} phút (kinh độ ${fmtSignedMinutes(corr.lonMinutes)} · phương trình thời gian ${fmtSignedMinutes(corr.eotMinutes)}).`;
  };
  container.querySelector('#tuvi-form')?.addEventListener('input', updateSolarHint);
  container.querySelector('#tuvi-form')?.addEventListener('change', updateSolarHint);
  updateSolarHint();

  // Load 1995 Sample Chart button
  container.querySelector('#tuvi-load-sample1995-btn')?.addEventListener('click', () => {
    setTuViIncomingData(SAMPLE_CHART_1995);
    renderTuViView(container, app);
    showToast('Đã nạp lá số mẫu 15/03/1995 (Giờ Tý).');
  });

  // Load 1992 Sample Chart button
  container.querySelector('#tuvi-load-sample-btn')?.addEventListener('click', () => {
    setTuViIncomingData(SAMPLE_CHART_DATA);
    renderTuViView(container, app);
    showToast('Đã nạp lá số mẫu 1992 đầy đủ 109 sao & Tứ Hóa.');
  });

  // Profile Picker dropdown
  container.querySelector('#tuvi-profile-picker')?.addEventListener('change', (e) => {
    const id = e.target.value;
    if (!id) return;
    const pf = loadProfiles().find((p) => p.id === id);
    if (pf) {
      tuviFormManuallyExpanded = false; // P0.4: hồ sơ đã lưu vừa nạp → form thu gọn lại
      setTuViIncomingData(pf);
      renderTuViView(container, app);
      showToast(`Đã tải hồ sơ "${pf.name}".`);
    }
  });

  // P0.2 — công tắc Dương/Âm lịch + quy đổi trực tiếp dưới ô ngày sinh
  // (dùng sẵn convertSolar2Lunar / convertLunar2Solar của app, không viết lại)
  const updateCalPreview = () => {
    const prev = container.querySelector('#tv-cal-preview');
    if (!prev) return;
    const dateVal = container.querySelector('#tv-date')?.value || '';
    const cal = container.querySelector('#tv-cal')?.value || 'solar';
    const parsed = parseISODate(dateVal);
    if (!parsed) {
      prev.innerHTML = 'Chọn ngày sinh để xem quy đổi Dương – Âm ngay tại đây.';
      return;
    }
    if (cal === 'solar') {
      const l = convertSolar2Lunar(parsed.day, parsed.month, parsed.year, 7);
      const cc = getCanChiYear(l.year);
      prev.innerHTML = `Âm lịch tương ứng: <strong>${formatDateVN(l.day, l.month, l.year)}${l.leap ? ' (Nhuận)' : ''}</strong> · Năm <strong>${escapeHtml(cc.text)}</strong> (${escapeHtml(cc.napAm)}).`;
    } else {
      const s = convertLunar2Solar(parsed.day, parsed.month, parsed.year, false, 7);
      if (!s) {
        prev.innerHTML = 'Ngày âm lịch này không hợp lệ (kiểm tra lại tháng/ngày).';
        return;
      }
      prev.innerHTML = `Dương lịch tương ứng: <strong>${formatDateVN(s.day, s.month, s.year)}</strong>.`;
    }
  };
  const segToggle = container.querySelector('.seg-toggle');
  if (segToggle && !segToggle.dataset.bound) {
    segToggle.dataset.bound = '1';
    segToggle.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-cal]');
      if (!btn) return;
      const hidden = container.querySelector('#tv-cal');
      if (hidden) hidden.value = btn.dataset.cal;
      segToggle.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b === btn));
      updateCalPreview();
      updateSolarHint();
    });
  }
  const tuviFormEl = container.querySelector('#tuvi-form');
  if (tuviFormEl && !tuviFormEl.dataset.calPreviewBound) {
    tuviFormEl.dataset.calPreviewBound = '1';
    tuviFormEl.addEventListener('input', updateCalPreview);
    tuviFormEl.addEventListener('change', updateCalPreview);
  }
  updateCalPreview();

  // P0.4 — thu gọn / mở form lập lá số
  const toggleFormBtn = container.querySelector('#tuvi-toggle-form-btn');
  if (toggleFormBtn && !toggleFormBtn.dataset.bound) {
    toggleFormBtn.dataset.bound = '1';
    toggleFormBtn.addEventListener('click', () => {
      const card = container.querySelector('#tuvi-form-card');
      const collapsed = card?.classList.toggle('tuvi-form-collapsed');
      tuviFormManuallyExpanded = !collapsed;
      toggleFormBtn.textContent = collapsed ? '✎ Sửa thông tin lá số' : '▾ Thu gọn form';
    });
  }

  // P0.4 — lập lá số mới: dọn sạch tên + ngày, giữ mặc định Dương lịch, mở form
  const newChartBtn = container.querySelector('#tuvi-new-chart-btn');
  if (newChartBtn && !newChartBtn.dataset.bound) {
    newChartBtn.dataset.bound = '1';
    newChartBtn.addEventListener('click', () => {
      tuviFormManuallyExpanded = true;
      currentFormState = {
        name: '',
        birthDate: '',
        calendarType: 'solar',
        hourIdx: 0,
        clockTime: '',
        birthplace: '',
        gender: 'nam',
        viewYear: currentFormState.viewYear || 2026,
        viewMonth: currentFormState.viewMonth || 1,
      };
      renderTuViView(container, app);
      container.querySelector('#tv-name')?.focus();
    });
  }

  bindChartEvents();
}

// ===== views-divination.js =====
// Thiên Thư v3.0 — Views for Xem Ngày Tốt, Giải Mã Giấc Mơ, Lịch/Can Chi, Tarot 78, Kinh Dịch 64, Tương Hợp Đôi, and Khác Hub








// ==========================================================================
// 1. XEM NGÀY TỐT VIEW
// ==========================================================================
let goodDayState = {
  profileId: '',
  birthYear: 1992,
  taskId: 'khai_truong',
  startDate: getTodayLocal().iso,
  rangeDays: 30,
  onlyGood: false,
  results: null,
};

function setGoodDayProfileId(id) {
  const pf = loadProfiles().find((p) => p.id === id);
  if (pf) {
    const parsed = parseISODate(pf.birthDate);
    goodDayState.profileId = pf.id;
    if (parsed) goodDayState.birthYear = parsed.year;
    goodDayState.results = null;
  }
}



// Results (Top 3 + detail list) of the Ngày Tốt view, rendered on its own so
// a date change only updates this block — the form (incl. the date control)
// is never destroyed, so its values and focus survive every change (v3.9.0 fix).
function goodDayResultsHTML() {
  const results = goodDayState.results || [];
  const displayed = goodDayState.onlyGood ? results.filter((r) => r.score >= 65) : results;
  const topDays = [...results].sort((a, b) => b.score - a.score).slice(0, 3);
  return `    <!-- Top 3 Summary -->
    <section class="facts-box section-gap">
      <div class="facts-badge">◈ Tóm tắt tính toán · Top 3 ngày điểm cao nhất trong ${goodDayState.rangeDays} ngày tới</div>
      <div class="facts-kv-grid facts-kv-grid-3 tabular">
        ${topDays
          .map(
            (r) => `
          <div class="kv-item">
            <div class="kv-label">${WEEKDAY_VN[r.info.solar.weekday]} · ${formatDateVN(r.info.solar.day, r.info.solar.month, r.info.solar.year)}</div>
            <div class="kv-val" style="color:var(--good);">${r.score}/100 · ${r.tier.label}</div>
            <div style="font-size:12.5px;color:var(--ink-muted);margin-top:2px;">
              ÂL ${r.info.lunar.day}/${r.info.lunar.month} · ${r.info.dayCC.text} · Trực ${r.info.truc.name}
            </div>
          </div>`
          )
          .join('')}
      </div>
    </section>

    <!-- Detailed Day List: FACTS column visibly separated from INTERPRETATION column -->
    <section class="section-gap">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <h2 style="font-size:20px;margin:0;">Chi Tiết ${displayed.length} / ${results.length} Ngày</h2>
        <span style="font-size:13px;color:var(--ink-muted);">Tuổi xem: <strong>${results[0]?.personCC.text}</strong> (${results[0]?.personCC.napAm})</span>
      </div>

      ${
        displayed.length === 0
          ? `<div class="card">Không có ngày nào đạt ngưỡng ≥ 65 điểm trong khoảng này. Hãy tắt bộ lọc hoặc mở rộng sang 30 / 90 ngày.</div>`
          : `<div style="display:flex;flex-direction:column;gap:12px;">
              ${displayed
                .map(
                  (r) => `
                <article class="day-score-card">
                  <!-- LEFT: FACTS / CALCULATION -->
                  <div class="facts-box" style="padding:12px;">
                    <div class="facts-badge" style="margin-bottom:8px;">◈ Dữ liệu &amp; Điểm lịch pháp</div>
                    <div style="display:flex;align-items:center;gap:12px;">
                      <div class="score-circle score-${r.tier.key} tabular">${r.score}</div>
                      <div>
                        <div style="font-weight:700;font-size:16px;">
                          ${WEEKDAY_VN[r.info.solar.weekday]}, ${formatDateVN(r.info.solar.day, r.info.solar.month, r.info.solar.year)}
                        </div>
                        <div style="font-size:13px;color:var(--ink-muted);">
                          Âm lịch: <strong>${r.info.lunar.day}/${r.info.lunar.month}/${r.info.lunar.year}</strong> · Ngày <strong>${r.info.dayCC.text}</strong> (${r.info.dayCC.napAm}) · Trực <strong>${r.info.truc.name}</strong>
                        </div>
                      </div>
                    </div>
                    <div class="rule-list tabular">
                      ${r.rules
                        .map(
                          (rl) =>
                            `<span class="rule-pill ${rl.kind}">${escapeHtml(rl.label)} (${rl.delta >= 0 ? '+' : ''}${rl.delta})</span>`
                        )
                        .join('')}
                    </div>
                    <div style="margin-top:9px;font-size:12.5px;color:var(--good);">
                      <strong>Giờ Hoàng Đạo:</strong> ${r.hoangDaoHours.map((h) => `${h.chi} (${h.range.replace(' – ', '–')})`).join(' · ')}
                    </div>
                  </div>

                  <!-- RIGHT: INTERPRETATION -->
                  <div class="reading-box" style="padding:12px;display:flex;flex-direction:column;justify-content:space-between;">
                    <div>
                      <div class="reading-badge" style="margin-bottom:8px;">✦ Luận giải tham khảo · ${escapeHtml(r.tier.label)}</div>
                      <p style="margin:0 0 8px;font-size:14px;">${escapeHtml(r.interpretation)}</p>
                    </div>
                    <div style="font-size:12.5px;color:var(--ink-muted);border-top:1px solid var(--gold-border);padding-top:7px;">
                      Sao ${r.info.tu.name}: ${escapeHtml(r.info.tu.desc)}
                    </div>
                  </div>
                </article>`
                )
                .join('')}
            </div>`
      }
    </section>`;
}

function refreshGoodDayResults(container) {
  const el = container.querySelector('#gd-results');
  if (!el) return false;
  el.innerHTML = goodDayResultsHTML();
  return true;
}

function renderGoodDayView(container) {
  const profiles = loadProfiles();
  if (!goodDayState.profileId && profiles.length) {
    const act = getActiveProfile();
    if (act) {
      goodDayState.profileId = act.id;
      const p = parseISODate(act.birthDate);
      if (p) goodDayState.birthYear = p.year;
    }
  }

  // Compute initial results automatically for immediate usefulness
  if (!goodDayState.results) {
    const sd = parseISODate(goodDayState.startDate) || getTodayLocal();
    goodDayState.results = scoreDateRange(
      new Date(sd.year, sd.month - 1, sd.day),
      goodDayState.rangeDays,
      goodDayState.birthYear,
      goodDayState.taskId
    );
  }


  container.innerHTML = `
    <div class="page-header-bar">
      <div>
        <div class="editorial-kicker">✦ LỊCH VẠN NIÊN &amp; CHỌN NGÀY HOÀNG ĐẠO ✦</div>
        <h1 class="page-title">Xem Ngày Tốt Hoàng Đạo · Chấm Điểm Lịch Pháp</h1>
        <p class="page-subtitle">Tra cứu xem ngày tốt cưới hỏi, khai trương, xây nhà, xuất hành trong 7 / 30 / 90 ngày — tách bạch bảng điểm lịch pháp &amp; 6 giờ Hoàng Đạo với luận giải tham khảo.</p>
      </div>
      <button class="inline-back-btn" data-nav="home">← Trang chủ</button>
    </div>

    <section class="card">
      <form id="goodday-form">
        <div class="form-grid form-grid-4">
          <div class="field">
            <label for="gd-profile">Người xem (từ Hồ Sơ Gia Đình)</label>
            <select id="gd-profile" name="profileId">
              <option value="">— Tự nhập năm sinh —</option>
              ${profiles
                .map((p) => {
                  const y = parseISODate(p.birthDate)?.year || '';
                  return `<option value="${escapeHtml(p.id)}" ${p.id === goodDayState.profileId ? 'selected' : ''}>${escapeHtml(p.name)} (${y})</option>`;
                })
                .join('')}
            </select>
          </div>
          <div class="field">
            <label for="gd-year">Năm sinh người xem</label>
            <input id="gd-year" name="birthYear" type="number" min="1920" max="${new Date().getFullYear()}" value="${goodDayState.birthYear}" required />
          </div>
          <div class="field">
            <label for="gd-task">Việc cần làm</label>
            <select id="gd-task" name="taskId">
              ${GOOD_DAY_TASKS.map(
                (t) => `<option value="${t.id}" ${t.id === goodDayState.taskId ? 'selected' : ''}>${escapeHtml(t.label)}</option>`
              ).join('')}
            </select>
          </div>
          <div class="field">
            <label for="gd-d">Bắt đầu từ ngày</label>
            ${lvDateControlHTML('gd', goodDayState.startDate, 'startDate')}
          </div>
        </div>

        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-top:14px;">
          <div class="btn-group" role="group" aria-label="Chọn khoảng ngày">
            <span style="font-size:13.5px;font-weight:600;align-self:center;color:var(--crimson);">Khoảng thời gian:</span>
            ${[7, 30, 90]
              .map(
                (d) =>
                  `<button type="button" class="btn btn-sm ${goodDayState.rangeDays === d ? 'btn-primary' : 'btn-subtle'}" data-gd-range="${d}">${d} ngày</button>`
              )
              .join('')}
          </div>
          <div class="btn-group">
            <label style="font-size:13.5px;display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
              <input type="checkbox" id="gd-only-good" ${goodDayState.onlyGood ? 'checked' : ''} /> Chỉ hiện ngày đẹp (≥ 65đ)
            </label>
            <button type="submit" id="gd-submit-btn" class="btn btn-primary">📅 Tính Điểm Ngày Tốt</button>
          </div>
        </div>
      </form>
    </section>

    <div id="gd-results">${goodDayResultsHTML()}</div>
    <div class="disclaimer-strip">${DISCLAIMER_SHORT}</div>
  `;

  const syncFormInputs = () => {
    const form = container.querySelector('#goodday-form');
    if (!form) return;
    const fd = new FormData(form);
    goodDayState.birthYear = Number(fd.get('birthYear')) || goodDayState.birthYear;
    goodDayState.taskId = String(fd.get('taskId') || goodDayState.taskId);
    goodDayState.startDate = String(fd.get('startDate') || goodDayState.startDate);
  };

  // Recompute + update only the results block — the form (incl. the date
  // control) is never destroyed, so its values and focus survive (v3.9.0 fix).
  const recompute = () => {
    const sd = parseISODate(goodDayState.startDate) || getTodayLocal();
    goodDayState.results = scoreDateRange(
      new Date(sd.year, sd.month - 1, sd.day),
      goodDayState.rangeDays,
      goodDayState.birthYear,
      goodDayState.taskId
    );
    if (!refreshGoodDayResults(container)) renderGoodDayView(container);
  };

  container.querySelector('#gd-profile')?.addEventListener('change', (e) => {
    syncFormInputs();
    const id = e.target.value;
    goodDayState.profileId = id;
    if (id) {
      const pf = loadProfiles().find((p) => p.id === id);
      const y = parseISODate(pf?.birthDate)?.year;
      if (y) {
        goodDayState.birthYear = y;
        // No full re-render anymore: sync the birth-year field directly.
        const yEl = container.querySelector('#gd-year');
        if (yEl) yEl.value = String(y);
      }
    }
    recompute();
  });

  container.querySelector('#gd-task')?.addEventListener('change', () => {
    syncFormInputs();
    recompute();
  });

  // Date control: sync (reads the hidden startDate) + recompute results only.
  lvBindDateControl(container.querySelector('[data-lv-date="gd"]'), () => {
    syncFormInputs();
    recompute();
  });

  container.querySelectorAll('[data-gd-range]').forEach((btn) => {
    btn.addEventListener('click', () => {
      syncFormInputs();
      goodDayState.rangeDays = Number(btn.dataset.gdRange);
      recompute();
    });
  });

  container.querySelector('#gd-only-good')?.addEventListener('change', (e) => {
    goodDayState.onlyGood = e.target.checked;
    refreshGoodDayResults(container);
  });

  container.querySelector('#goodday-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    syncFormInputs();
    if (goodDayState.birthYear > new Date().getFullYear()) { showToast('Năm sinh không được lớn hơn năm nay. Vui lòng nhập lại năm sinh.'); return; }
    recompute();
    showToast(`Đã chấm điểm ${goodDayState.rangeDays} ngày theo lịch pháp.`);
  });
}

// ==========================================================================
// 2. GIẢI MÃ GIẤC MƠ VIEW (Diacritic-insensitive search + 4-step recall)
// ==========================================================================
let dreamState = {
  query: '',
  theme: 'all',
  recallOpen: true,
};

function getFilteredDreams() {
  const normQ = removeDiacritics(dreamState.query);
  return DREAMS_DATA.filter((d) => {
    if (dreamState.theme !== 'all' && d.theme !== dreamState.theme) return false;
    if (!normQ) return true;
    const hay = removeDiacritics(`${d.title} ${d.aliases} ${d.folk} ${d.reflect}`);
    return hay.includes(normQ);
  }).sort((a, b) => {
    if (!normQ) return 0;
    const ta = removeDiacritics(a.title);
    const tb = removeDiacritics(b.title);
    const scoreOf = (t, al) => {
      if (t === normQ) return 4;
      if (t.startsWith(normQ)) return 3;
      if (t.includes(normQ)) return 2;
      if (removeDiacritics(al).includes(normQ)) return 1;
      return 0;
    };
    return scoreOf(tb, b.aliases) - scoreOf(ta, a.aliases);
  });
}

function renderDreamResultsMarkup(filtered, themeLabelMap) {
  if (filtered.length === 0) {
    return `<div class="card" style="text-align:center;padding:24px;color:var(--ink-muted);">
      Chưa tìm thấy biểu tượng khớp với "<strong>${escapeHtml(dreamState.query)}</strong>". Hãy thử một từ ngắn hơn (ví dụ: <em>ran</em>, <em>nuoc</em>, <em>nha</em>, <em>vang</em>) hoặc chọn chủ đề phía trên.
    </div>`;
  }
  return `<div class="dream-grid">
    ${filtered
      .map(
        (d) => `
      <article class="reading-box" style="padding:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
          <h3 style="margin:0;font-size:18px;">${escapeHtml(d.title)}</h3>
          <span class="chip chip-gold" style="font-size:11.5px;padding:2px 8px;">${escapeHtml(themeLabelMap[d.theme] || '')}</span>
        </div>
        <p style="margin:0 0 8px;font-size:14px;"><strong>Sổ mơ dân gian:</strong> ${escapeHtml(d.folk)}</p>
        <p style="margin:0;font-size:13.5px;color:var(--ink-muted);border-top:1px dashed var(--gold-border);padding-top:7px;">
          <strong>Góc nhìn chiêm nghiệm:</strong> ${escapeHtml(d.reflect)}
        </p>
      </article>`
      )
      .join('')}
  </div>`;
}

function renderDreamsView(container) {
  const filtered = getFilteredDreams();
  const themeLabelMap = Object.fromEntries(DREAM_THEMES.map((t) => [t.id, t.label]));

  container.innerHTML = `
    <div class="page-header-bar">
      <div>
        <h1 class="page-title">Giải Mã Giấc Mơ · Sổ Mơ Dân Gian</h1>
        <p class="page-subtitle">Tra cứu ${DREAMS_DATA.length} biểu tượng giấc mơ theo chủ đề (gõ không dấu vẫn tìm chính xác, ví dụ: <em>ran</em>, <em>rung rang</em>, <em>nuoc lu</em>).</p>
      </div>
      <button class="inline-back-btn" data-nav="home">← Trang chủ</button>
    </div>

    <!-- Search + Theme Filter -->
    <section class="card">
      <div class="field">
        <label for="dream-search-input">Tìm biểu tượng trong giấc mơ (hỗ trợ gõ không dấu)</label>
        <div style="display:flex;gap:8px;">
          <input id="dream-search-input" type="search" value="${escapeHtml(dreamState.query)}" placeholder="Nhập từ khóa: ran, rung rang, nuoc lu, vang, bay, nguoi yeu cu..." autocomplete="off" />
          <button id="dream-clear-btn" class="btn btn-subtle" style="display:${dreamState.query ? 'inline-flex' : 'none'};">Xóa</button>
        </div>
      </div>

      <div class="theme-pills" role="tablist" aria-label="Lọc theo chủ đề giấc mơ">
        ${DREAM_THEMES.map(
          (t) =>
            `<button class="theme-pill ${dreamState.theme === t.id ? 'active' : ''}" data-dream-theme="${t.id}">${escapeHtml(t.label)}</button>`
        ).join('')}
      </div>
      <div id="dream-count-label" style="font-size:13px;color:var(--ink-muted);">
        Tìm thấy <strong>${filtered.length}</strong> biểu tượng phù hợp${dreamState.query ? ` cho "${escapeHtml(dreamState.query)}"` : ''}.
      </div>
    </section>

    <!-- 4-Step Dream Recall Guide -->
    <section class="facts-box section-gap" aria-label="Phương pháp nhớ và ghi nhận giấc mơ 4 bước">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
        <div class="facts-badge" style="margin:0;">◈ Phương Pháp Gợi Nhớ &amp; Chiêm Nghiệm Giấc Mơ 4 Bước</div>
        <button id="toggle-recall-guide" class="btn btn-subtle btn-sm">${dreamState.recallOpen ? 'Thu gọn' : 'Mở hướng dẫn 4 bước'}</button>
      </div>
      ${
        dreamState.recallOpen
          ? `
        <p style="margin:8px 0 10px;font-size:13.5px;color:var(--ink-muted);">
          Trước khi tra sổ mơ dân gian, hãy tự ghi nhận nhanh 4 bước sau ngay khi vừa thức giấc để hiểu giấc mơ trọn vẹn hơn:
        </p>
        <div class="facts-kv-grid facts-kv-grid-4">
          ${FOUR_STEP_RECALL.map(
            (s) => `
            <div class="kv-item">
              <div class="kv-label">${escapeHtml(s.title)}</div>
              <div style="font-weight:600;font-size:13.5px;margin-top:3px;">${escapeHtml(s.prompt)}</div>
              <div style="font-size:12px;color:var(--ink-muted);margin-top:4px;">${escapeHtml(s.hint)}</div>
            </div>`
          ).join('')}
        </div>`
          : ''
      }
    </section>

    <!-- Results Grid (updated in-place without replacing input node, Vietnamese IME safe) -->
    <section id="dream-results-mount" class="section-gap">
      ${renderDreamResultsMarkup(filtered, themeLabelMap)}
    </section>

    <div class="disclaimer-strip">${DISCLAIMER_SHORT}</div>
  `;

  const updateResultsInPlace = () => {
    const list = getFilteredDreams();
    const mount = container.querySelector('#dream-results-mount');
    const countEl = container.querySelector('#dream-count-label');
    const clearBtn = container.querySelector('#dream-clear-btn');
    if (mount) mount.innerHTML = renderDreamResultsMarkup(list, themeLabelMap);
    if (countEl) {
      countEl.innerHTML = `Tìm thấy <strong>${list.length}</strong> biểu tượng phù hợp${dreamState.query ? ` cho "${escapeHtml(dreamState.query)}"` : ''}.`;
    }
    if (clearBtn) clearBtn.style.display = dreamState.query ? 'inline-flex' : 'none';
  };

  const input = container.querySelector('#dream-search-input');
  input?.addEventListener('input', (e) => {
    dreamState.query = e.target.value;
    updateResultsInPlace();
  });

  container.querySelector('#dream-clear-btn')?.addEventListener('click', () => {
    dreamState.query = '';
    if (input) {
      input.value = '';
      input.focus();
    }
    updateResultsInPlace();
  });

  container.querySelectorAll('[data-dream-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dreamState.theme = btn.dataset.dreamTheme;
      renderDreamsView(container);
    });
  });

  container.querySelector('#toggle-recall-guide')?.addEventListener('click', () => {
    dreamState.recallOpen = !dreamState.recallOpen;
    renderDreamsView(container);
  });
}

// ==========================================================================
// 3. LỊCH / CAN CHI & 60 HOA GIÁP (v2 feature preserved & upgraded)
// ==========================================================================
let lichState = {
  dateIso: getTodayLocal().iso,
  hgFilter: '',
  hgHanh: 'all',
};

// Facts body of the Lịch Âm view, rendered on its own so a date change only
// updates this block — the date control itself is never destroyed, so its
// value and focus survive every change (v3.9.0 fix for the lost picker
// value + lost focus on the native date input).
function lichFactsHTML(parsed, info) {
  return `
      ${(parsed.year < 1900 || parsed.year > 2100) ? `<p style="margin:0 0 10px;color:#8a6d1a;font-size:13px;">⚠️ Lịch âm chỉ chính xác trong khoảng 1900–2100. Kết quả cho năm ${parsed.year} chỉ mang tính tham khảo.</p>` : ''}

      <div class="facts-kv-grid facts-kv-grid-4 tabular">
        <div class="kv-item">
          <div class="kv-label">Dương lịch</div>
          <div class="kv-val">${WEEKDAY_VN[info.solar.weekday]}, ${formatDateVN(info.solar.day, info.solar.month, info.solar.year)}</div>
        </div>
        <div class="kv-item">
          <div class="kv-label">Âm lịch (GMT+7)</div>
          <div class="kv-val">${info.lunar.day}/${info.lunar.month}/${info.lunar.year}${info.lunar.leap ? ' (Nhuận)' : ''}</div>
        </div>
        <div class="kv-item">
          <div class="kv-label">Julian Day Number</div>
          <div class="kv-val">JDN ${info.jd}</div>
        </div>
        <div class="kv-item">
          <div class="kv-label">Tiết Khí</div>
          <div class="kv-val">${info.tietKhi}</div>
        </div>
        <div class="kv-item">
          <div class="kv-label">Năm · Tháng Can Chi</div>
          <div class="kv-val">${info.yearCC.text} · ${info.monthCC.text}</div>
        </div>
        <div class="kv-item">
          <div class="kv-label">Trụ Ngày (Day Pillar)</div>
          <div class="kv-val">${info.dayCC.text} (${info.dayCC.napAm})</div>
        </div>
        <div class="kv-item">
          <div class="kv-label">Trực · Hoàng/Hắc Đạo</div>
          <div class="kv-val">Trực ${info.truc.name} · ${info.hoangDao.name}</div>
        </div>
        <div class="kv-item">
          <div class="kv-label">Nhị Thập Bát Tú</div>
          <div class="kv-val">Sao ${info.tu.name} (${info.tu.rating})</div>
        </div>
      </div>

      <div style="margin-top:12px;">
        <strong style="font-size:13px;color:var(--good);">Giờ Hoàng Đạo trong ngày:</strong>
        <div class="hours-grid tabular">
          ${info.gioHoangDao
            .filter((g) => g.isHoangDao)
            .map((h) => `<div class="hour-pill hd"><strong>Giờ ${h.chi}</strong><span>${h.range}</span></div>`)
            .join('')}
        </div>
      </div>`;
}

function updateLichFacts(container) {
  const el = container.querySelector('#lich-facts-body');
  if (!el) return false;
  const parsed = parseISODate(lichState.dateIso) || getTodayLocal();
  const info = getFullDayInfo(parsed.day, parsed.month, parsed.year);
  el.innerHTML = lichFactsHTML(parsed, info);
  return true;
}

function renderLichView(container) {
  const parsed = parseISODate(lichState.dateIso) || getTodayLocal();
  const info = getFullDayInfo(parsed.day, parsed.month, parsed.year);

  const normF = removeDiacritics(lichState.hgFilter);
  const hoaGiapFiltered = HOA_GIAP_60.filter((item) => {
    if (lichState.hgHanh !== 'all' && item.hanh !== lichState.hgHanh) return false;
    if (!normF) return true;
    return removeDiacritics(`${item.name} ${item.napAm} ${item.hanh} ${item.meaning}`).includes(normF);
  });

  container.innerHTML = `
    <div class="page-header-bar">
      <div>
        <div class="editorial-kicker">✦ LỊCH ÂM HÔM NAY · ĐỔI NGÀY DƯƠNG SANG ÂM (GMT+7) ✦</div>
        <h1 class="page-title">Lịch Âm Hôm Nay · Lịch Vạn Niên &amp; 60 Hoa Giáp</h1>
        <p class="page-subtitle">Đổi ngày Dương – Âm lịch chính xác, xem ngày Hoàng Đạo, 6 Giờ Hoàng Đạo, Julian Day Number (JDN) và tra cứu trọn bộ 60 Hoa Giáp Nạp Âm.</p>
      </div>
      <button class="inline-back-btn" data-nav="home">← Trang chủ</button>
    </div>

    <section class="facts-box">
      <div class="facts-badge">◈ Dữ liệu lịch pháp · Đổi lịch &amp; Trụ Ngày (JDN)</div>
      <div style="display:flex;flex-wrap:wrap;align-items:flex-end;gap:12px;margin-bottom:14px;">
        <div class="field" style="max-width:340px;">
          <label for="lich-d">Chọn ngày Dương lịch</label>
          ${lvDateControlHTML('lich', lichState.dateIso)}
        </div>
        <button id="lich-today-btn" class="btn btn-subtle btn-sm">Về hôm nay</button>
      </div>
      <div id="lich-facts-body">${lichFactsHTML(parsed, info)}</div>
    </section>

    <section class="card section-gap">
      <h2 style="font-size:20px;margin-bottom:10px;">Bảng Tra Cứu 60 Hoa Giáp &amp; Nạp Âm</h2>
      <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:12px;">
        <input id="hg-search" type="search" value="${escapeHtml(lichState.hgFilter)}" placeholder="Tìm Can Chi hoặc Nạp Âm (vd: nham than, hai trung kim)..." style="flex:1;min-width:220px;padding:8px 11px;border:1px solid var(--paper-border);border-radius:6px;" />
        <div class="btn-group">
          <button class="btn btn-sm ${lichState.hgHanh === 'all' ? 'btn-primary' : 'btn-subtle'}" data-hg-hanh="all">Tất cả (60)</button>
          ${NGU_HANH_LIST.map(
            (h) => `<button class="btn btn-sm ${lichState.hgHanh === h ? 'btn-primary' : 'btn-subtle'}" data-hg-hanh="${h}">${h}</button>`
          ).join('')}
        </div>
      </div>

      <div class="data-table-wrap tabular">
        <table class="data-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Can Chi</th>
              <th>Nạp Âm</th>
              <th>Hành</th>
              <th>Ý nghĩa văn hóa</th>
            </tr>
          </thead>
          <tbody>
            ${hoaGiapFiltered
              .map(
                (item) => `
              <tr>
                <td>${item.index + 1}</td>
                <td><strong>${escapeHtml(item.name)}</strong></td>
                <td>${escapeHtml(item.napAm)}</td>
                <td><span class="chip chip-gold" style="padding:1px 7px;font-size:12px;">${item.hanh}</span></td>
                <td>${escapeHtml(item.meaning)}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </section>

    <div class="disclaimer-strip">${DISCLAIMER_SHORT}</div>
  `;

  // Date control: only the facts body updates — the control itself is never
  // destroyed, so its value and focus survive every change (v3.9.0 fix).
  lvBindDateControl(container.querySelector('[data-lv-date="lich"]'), (iso) => {
    lichState.dateIso = iso;
    updateLichFacts(container);
  });

  container.querySelector('#lich-today-btn')?.addEventListener('click', () => {
    lichState.dateIso = getTodayLocal().iso;
    lvDateControlSet(container.querySelector('[data-lv-date="lich"]'), lichState.dateIso);
    updateLichFacts(container);
  });

  container.querySelector('#hg-search')?.addEventListener('input', (e) => {
    const pos = e.target.selectionStart;
    lichState.hgFilter = e.target.value;
    renderLichView(container);
    const el = container.querySelector('#hg-search');
    if (el) {
      el.focus();
      el.setSelectionRange(pos, pos);
    }
  });

  container.querySelectorAll('[data-hg-hanh]').forEach((btn) => {
    btn.addEventListener('click', () => {
      lichState.hgHanh = btn.dataset.hgHanh;
      renderLichView(container);
    });
  });
}

// ==========================================================================
// 4. TAROT 78 LÁ + REVERSED + LOVE SPREAD VIEW (Linked with Tương Hợp Đôi)
// ==========================================================================
let tarotState = {
  spread: '3_time', // '1_quick' | '3_love' | '3_time' | '3_topic'
  allowReversed: true,
  question: '',
  coupleContext: null, // { p1Name, p2Name, score, level }
  drawn: [],
};

const SPREAD_LABELS = {
  '1_quick': ['Thông Điệp Hiện Tại'],
  '3_love': ['1. Cảm Xúc Của Bạn', '2. Cảm Xúc Của Người Ấy', '3. Xu Hướng & Lời Khuyên Hai Bạn'],
  '3_time': ['1. Quá Khứ / Nền Tảng', '2. Hiện Tại', '3. Xu Hướng Sắp Tới'],
  '3_topic': ['1. Bản Thân / Nội Tâm', '2. Bối Cảnh / Thử Thách', '3. Gợi Ý Hành Động'],
};

function drawTarotCards(count, allowReversed) {
  const pool = [...TAROT_DECK];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count).map((card) => ({
    card,
    reversed: allowReversed ? Math.random() < 0.38 : false,
  }));
}

function openTarotLovePreset(coupleInfo) {
  tarotState.spread = '3_love';
  tarotState.allowReversed = true;
  tarotState.coupleContext = coupleInfo || null;
  tarotState.question = coupleInfo
    ? `Nhịp tình cảm và điều cần vun đắp giữa ${coupleInfo.p1Name} & ${coupleInfo.p2Name}?`
    : 'Thông điệp tình cảm dành cho mối quan hệ của chúng tôi hiện tại?';
  tarotState.drawn = drawTarotCards(3, true);
}

function renderTarotView(container) {
  const labels = SPREAD_LABELS[tarotState.spread] || SPREAD_LABELS['3_time'];
  const isLove = tarotState.spread === '3_love';

  container.innerHTML = `
    <div class="page-header-bar">
      <div>
        <div class="editorial-kicker">${isLove ? '✦ TAROT TÌNH CẢM · KẾT NỐI CẢM XÚC HAI NGƯỜI ✦' : '✦ TAROT 78 LÁ · CHIÊM NGHIỆM NỘI TÂM ✦'}</div>
        <h1 class="page-title">${isLove ? 'Tarot Tình Cảm · 3 Lá Mối Quan Hệ' : 'Tarot 78 Lá · Xuôi & Ngược'}</h1>
        <p class="page-subtitle">Trọn bộ 78 lá (22 Ẩn Chính + 56 Ẩn Phụ) giúp chiêm nghiệm tình cảm, công việc và góc nhìn mới.</p>
      </div>
      <div class="btn-group">
        ${tarotState.coupleContext ? `<button class="inline-back-btn" data-nav="tuonghop">← Về Tương Hợp Đôi</button>` : ''}
        <button class="inline-back-btn" data-nav="home">← Trang chủ</button>
      </div>
    </div>

    ${
      tarotState.coupleContext
        ? `
      <div class="tarot-couple-banner" id="tarot-couple-banner">
        <div>
          <strong>✿ Tiếp nối từ Tương Hợp Đôi:</strong>
          ${escapeHtml(tarotState.coupleContext.p1Name)} (${escapeHtml(tarotState.coupleContext.p1CC)}) &amp; ${escapeHtml(tarotState.coupleContext.p2Name)} (${escapeHtml(tarotState.coupleContext.p2CC)}) · <em>${escapeHtml(tarotState.coupleContext.level)}</em>
        </div>
        <button id="tarot-clear-couple" class="btn btn-subtle btn-sm">Đổi chủ đề khác</button>
      </div>`
        : ''
    }

    <section class="card">
      <div class="form-grid form-grid-3">
        <div class="field">
          <label for="tarot-spread">Kiểu trải bài</label>
          <select id="tarot-spread">
            <option value="3_love" ${tarotState.spread === '3_love' ? 'selected' : ''}>3 Lá Tình Cảm — Bạn · Người ấy · Xu hướng hai bạn</option>
            <option value="1_quick" ${tarotState.spread === '1_quick' ? 'selected' : ''}>1 Lá — Thông điệp nhanh</option>
            <option value="3_time" ${tarotState.spread === '3_time' ? 'selected' : ''}>3 Lá — Quá khứ · Hiện tại · Xu hướng</option>
            <option value="3_topic" ${tarotState.spread === '3_topic' ? 'selected' : ''}>3 Lá — Nội tâm · Thử thách · Gợi ý</option>
          </select>
        </div>
        <div class="field">
          <label for="tarot-question">Câu hỏi chiêm nghiệm (tùy chọn)</label>
          <input id="tarot-question" type="text" value="${escapeHtml(tarotState.question)}" placeholder="Ví dụ: Điều cần vun đắp cho mối quan hệ này?" />
        </div>
        <div class="field" style="justify-content:flex-end;">
          <label style="display:inline-flex;align-items:center;gap:6px;margin-bottom:6px;cursor:pointer;">
            <input type="checkbox" id="tarot-allow-rev" ${tarotState.allowReversed ? 'checked' : ''} /> Bao gồm lá bài chiều Ngược (Reversed)
          </label>
          <button id="tarot-draw-btn" class="btn btn-primary">◈ ${isLove ? 'Xáo Lại & Rút 3 Lá Tình Cảm' : 'Xáo Bộ 78 Lá & Rút Bài'}</button>
        </div>
      </div>
    </section>

    ${
      tarotState.drawn.length
        ? `
      <section class="reading-box section-gap">
        <div class="reading-badge">✦ ${isLove ? 'Trải bài Tarot Tình Cảm' : 'Kết quả trải bài'} (${tarotState.drawn.length} / 78 lá)</div>
        ${tarotState.question ? `<p style="margin:0 0 10px;"><strong>Câu hỏi:</strong> <em>"${escapeHtml(tarotState.question)}"</em></p>` : ''}
        <div class="tarot-stage">
          ${tarotState.drawn
            .map(
              (item, idx) => `
            <div>
              <div style="font-weight:700;font-size:13.5px;color:var(--crimson);margin-bottom:6px;text-align:center;">${escapeHtml(labels[idx] || `Lá ${idx + 1}`)}</div>
              <div class="tarot-card-visual tarot-card-with-img ${item.reversed ? 'reversed' : ''}">
                <img class="tarot-card-img" src="${tarotImageFile(item.card)}" alt="${escapeHtml(item.card.vn)}" loading="lazy" />
                <div>
                  <div style="font-size:11.5px;color:var(--gold-light);text-transform:uppercase;">
                    ${escapeHtml(item.card.arcana)}
                  </div>
                  <div class="serif" style="font-size:19px;font-weight:700;color:#fff8e7;">${escapeHtml(item.card.vn)}</div>
                  <div style="font-size:12px;color:var(--gold-light);">${escapeHtml(item.card.en)}</div>
                  <div style="margin-top:6px;">
                    <span class="chip ${item.reversed ? 'chip-crimson' : 'chip-gold'}" style="font-size:11.5px;padding:2px 8px;">${item.reversed ? 'Chiều Ngược' : 'Chiều Xuôi'}</span>
                  </div>
                </div>
              </div>
              <div class="card" style="margin-top:10px;padding:12px;">
                <div style="font-size:12px;font-weight:700;color:var(--gold-deep);margin-bottom:4px;">${escapeHtml(item.card.keywords)}</div>
                <p style="margin:0;font-size:14px;">${escapeHtml(item.reversed ? item.card.reversed : item.card.upright)}</p>
              </div>
            </div>`
            )
            .join('')}
        </div>
      </section>`
        : `
      <div class="card section-gap" style="text-align:center;padding:28px;color:var(--ink-muted);">
        Hít thở sâu, nghĩ về câu hỏi của bạn rồi nhấn <strong>Xáo Bộ 78 Lá &amp; Rút Bài</strong>.
      </div>`
    }

    <div class="disclaimer-strip">${DISCLAIMER_SHORT}</div>
  `;

  container.querySelector('#tarot-clear-couple')?.addEventListener('click', () => {
    tarotState.coupleContext = null;
    tarotState.question = '';
    renderTarotView(container);
  });

  container.querySelector('#tarot-spread')?.addEventListener('change', (e) => {
    tarotState.spread = e.target.value;
    tarotState.drawn = [];
    renderTarotView(container);
  });

  container.querySelector('#tarot-allow-rev')?.addEventListener('change', (e) => {
    tarotState.allowReversed = e.target.checked;
  });

  container.querySelector('#tarot-question')?.addEventListener('input', (e) => {
    tarotState.question = e.target.value;
  });

  container.querySelector('#tarot-draw-btn')?.addEventListener('click', () => {
    const count = tarotState.spread === '1_quick' ? 1 : 3;
    tarotState.drawn = drawTarotCards(count, tarotState.allowReversed);
    renderTarotView(container);
  });
}

// ==========================================================================
// 5. KINH DỊCH 64 QUẺ (3-coin casting + 64 King Wen Lookup)
// ==========================================================================
let ichingState = {
  tab: 'cast', // 'cast' | 'browse'
  throws: [], // up to 6 casts from Hào 1 (bottom) to Hào 6 (top)
  question: '',
  search: '',
};

function renderIChingView(container) {
  const complete = ichingState.throws.length === 6;
  let primaryHex = null;
  let transformedHex = null;
  let changingLines = [];

  if (complete) {
    const primBin = ichingState.throws.map((t) => (t.isYang ? '1' : '0')).join('');
    const transBin = ichingState.throws
      .map((t) => (t.isChanging ? (t.isYang ? '0' : '1') : t.isYang ? '1' : '0'))
      .join('');
    primaryHex = findHexagramByBinary(primBin);
    changingLines = ichingState.throws.map((t, i) => (t.isChanging ? i : -1)).filter((i) => i >= 0);
    if (changingLines.length > 0) {
      transformedHex = findHexagramByBinary(transBin);
    }
  }

  const normS = removeDiacritics(ichingState.search);
  const hexFiltered = HEXAGRAMS_64.filter((h) => {
    if (!normS) return true;
    return removeDiacritics(`${h.number} ${h.name} ${h.shortName} ${h.summary}`).includes(normS);
  });

  container.innerHTML = `
    <div class="page-header-bar">
      <div>
        <h1 class="page-title">Kinh Dịch 64 Quẻ · Gieo 3 Đồng Xu</h1>
        <p class="page-subtitle">Gieo 6 hào bằng phép 3 đồng xu cổ truyền để lập Quẻ Chủ – Hào Động – Quẻ Biến, hoặc tra cứu trọn 64 quẻ theo thứ tự Văn Vương.</p>
      </div>
      <button class="inline-back-btn" data-nav="home">← Trang chủ</button>
    </div>

    <div class="sub-tabs">
      <button class="${ichingState.tab === 'cast' ? 'active' : ''}" data-ic-tab="cast">Gieo Quẻ 3 Đồng Xu</button>
      <button class="${ichingState.tab === 'browse' ? 'active' : ''}" data-ic-tab="browse">Tra Cứu 64 Quẻ (Văn Vương)</button>
    </div>

    ${
      ichingState.tab === 'cast'
        ? `
      <section class="card">
        <div class="form-grid form-grid-2">
          <div class="field">
            <label for="ic-question">Điều bạn muốn chiêm nghiệm (tùy chọn)</label>
            <input id="ic-question" type="text" value="${escapeHtml(ichingState.question)}" placeholder="Ví dụ: Hướng đi cho kế hoạch sắp tới..." />
          </div>
          <div class="field" style="justify-content:flex-end;">
            <div class="btn-group">
              <button id="ic-cast-one" class="btn btn-primary" ${complete ? 'disabled' : ''}>
                🪙 Gieo Hào ${Math.min(6, ichingState.throws.length + 1)} / 6
              </button>
              <button id="ic-cast-all" class="btn btn-gold">⚡ Gieo Nhanh 6 Hào</button>
              <button id="ic-reset" class="btn btn-subtle">Gieo lại</button>
            </div>
          </div>
        </div>

        ${
          ichingState.throws.length > 0
            ? `
          <div class="facts-box section-gap">
            <div class="facts-badge">◈ Dữ liệu 6 hào đã gieo (từ Hào 1 dưới lên Hào 6 trên)</div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;align-items:center;">
              <div class="hexagram-lines" aria-label="Hình quẻ">
                ${ichingState.throws
                  .map(
                    (t) =>
                      `<div class="hex-line ${t.isYang ? 'yang' : 'yin'} ${t.isChanging ? 'changing' : ''}">${t.isChanging ? '<span class="hao-dot">○</span>' : ''}</div>`
                  )
                  .join('')}
              </div>
              <div class="tabular" style="font-size:13.5px;">
                ${ichingState.throws
                  .map(
                    (t, idx) =>
                      `<div><strong>Hào ${idx + 1}:</strong> [${t.coins.map((c) => (c === 3 ? 'Ngửa' : 'Sấp')).join(' · ')}] = <strong>${t.sum}</strong> → ${escapeHtml(t.label)}</div>`
                  )
                  .reverse()
                  .join('')}
              </div>
            </div>
          </div>`
            : `<p style="margin:14px 0 0;color:var(--ink-muted);font-size:14px;">Nhấn <strong>Gieo Hào 1 / 6</strong> lần lượt 6 lần (từ dưới lên trên) hoặc chọn <strong>Gieo Nhanh 6 Hào</strong>.</p>`
        }
      </section>

      ${
        primaryHex
          ? `
        <section class="reading-box section-gap">
          <div class="reading-badge">✦ Luận giải Quẻ Chủ${transformedHex ? ' → Quẻ Biến' : ''}</div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;">
            <div>
              <div style="font-size:44px;line-height:1;color:var(--crimson);">${primaryHex.symbol}</div>
              <h2 style="margin:6px 0 4px;">Quẻ #${primaryHex.number}: ${escapeHtml(primaryHex.name)}</h2>
              <div style="font-size:13px;color:var(--gold-deep);font-weight:600;margin-bottom:8px;">
                Thượng quái: ${primaryHex.upper.symbol} ${primaryHex.upper.name} (${primaryHex.upper.nature}) · Hạ quái: ${primaryHex.lower.symbol} ${primaryHex.lower.name} (${primaryHex.lower.nature})
              </div>
              <p style="margin:0 0 8px;"><strong>Chủ đề:</strong> ${escapeHtml(primaryHex.summary)}</p>
              <p style="margin:0 0 8px;"><strong>Thoán từ (Ý quẻ):</strong> ${escapeHtml(primaryHex.judgment)}</p>
              <p style="margin:0;"><strong>Đại Tượng:</strong> ${escapeHtml(primaryHex.image)}</p>
            </div>

            ${
              transformedHex
                ? `
              <div style="border-left:1.5px solid var(--gold-border);padding-left:16px;">
                <div style="font-size:44px;line-height:1;color:var(--gold-deep);">${transformedHex.symbol}</div>
                <h3 style="margin:6px 0 4px;">Quẻ Biến #${transformedHex.number}: ${escapeHtml(transformedHex.name)}</h3>
                <div style="font-size:13px;color:var(--ink-muted);margin-bottom:8px;">
                  Hào động: ${changingLines.map((i) => `Hào ${i + 1}`).join(', ')}
                </div>
                <p style="margin:0 0 8px;"><strong>Xu hướng chuyển hóa:</strong> ${escapeHtml(transformedHex.summary)}</p>
                <p style="margin:0 0 10px;">${escapeHtml(transformedHex.judgment)}</p>
                <div style="background:rgba(201,162,39,0.12);padding:10px;border-radius:6px;font-size:13.5px;">
                  <strong>Gợi ý theo Hào Động:</strong>
                  ${changingLines.map((i) => `<div style="margin-top:5px;">• ${escapeHtml(HAO_POSITION_GUIDANCE[i])}</div>`).join('')}
                </div>
              </div>`
                : `
              <div style="border-left:1.5px solid var(--gold-border);padding-left:16px;">
                <h3 style="margin-top:0;">Quẻ Tĩnh (Không có hào động)</h3>
                <p>Cả 6 hào đều ở thế tĩnh (7 hoặc 8), cho thấy tình huống tương đối ổn định — hãy lấy trọn ý <strong>Thoán từ</strong> và <strong>Đại Tượng</strong> của Quẻ Chủ làm kim chỉ nam chiêm nghiệm.</p>
              </div>`
            }
          </div>
        </section>`
          : ''
      }
    `
        : `
      <section class="card">
        <div class="field" style="margin-bottom:12px;">
          <label for="ic-search">Tìm trong 64 quẻ Kinh Dịch (số 1–64 hoặc tên quẻ không dấu)</label>
          <input id="ic-search" type="search" value="${escapeHtml(ichingState.search)}" placeholder="Ví dụ: thai, khiem, can, 11, phong..." />
        </div>
        <div class="dream-grid">
          ${hexFiltered
            .map(
              (h) => `
            <article class="reading-box" style="padding:12px;">
              <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;">
                <span style="font-size:32px;line-height:1;color:var(--crimson);">${h.symbol}</span>
                <div>
                  <h3 style="margin:0;font-size:16.5px;">#${h.number}. ${escapeHtml(h.name)}</h3>
                  <div style="font-size:12px;color:var(--gold-deep);">${h.upper.name} (${h.upper.nature}) trên · ${h.lower.name} (${h.lower.nature}) dưới</div>
                </div>
              </div>
              <p style="margin:0 0 5px;font-size:13.5px;"><strong>${escapeHtml(h.summary)}</strong></p>
              <p style="margin:0;font-size:13px;color:var(--ink-muted);">${escapeHtml(h.judgment)}</p>
            </article>`
            )
            .join('')}
        </div>
      </section>
    `
    }

    <div class="disclaimer-strip">${DISCLAIMER_SHORT}</div>
  `;

  container.querySelectorAll('[data-ic-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ichingState.tab = btn.dataset.icTab;
      renderIChingView(container);
    });
  });

  container.querySelector('#ic-question')?.addEventListener('input', (e) => {
    ichingState.question = e.target.value;
  });

  container.querySelector('#ic-cast-one')?.addEventListener('click', () => {
    if (ichingState.throws.length < 6) {
      ichingState.throws.push(castThreeCoins());
      renderIChingView(container);
    }
  });

  container.querySelector('#ic-cast-all')?.addEventListener('click', () => {
    ichingState.throws = Array.from({ length: 6 }, () => castThreeCoins());
    renderIChingView(container);
  });

  container.querySelector('#ic-reset')?.addEventListener('click', () => {
    ichingState.throws = [];
    renderIChingView(container);
  });

  container.querySelector('#ic-search')?.addEventListener('input', (e) => {
    const pos = e.target.selectionStart;
    ichingState.search = e.target.value;
    renderIChingView(container);
    const el = container.querySelector('#ic-search');
    if (el) {
      el.focus();
      el.setSelectionRange(pos, pos);
    }
  });
}

// ==========================================================================
// 6. TƯƠNG HỢP ĐÔI VIEW (Two Birth Dates + Warm Reading + Tarot Love Flow)
// ==========================================================================
let compatState = {
  p1Name: 'Bạn',
  p1Date: '1992-08-15',
  p1Gender: 'nam',
  p2Name: 'Người ấy',
  p2Date: '1994-11-22',
  p2Gender: 'nu',
  result: null,
};

function renderCompatibilityView(container, app) {
  const profiles = loadProfiles();
  if (!compatState.result) {
    compatState.result = evaluateCompatibility(
      { name: compatState.p1Name, birthDate: compatState.p1Date, gender: compatState.p1Gender },
      { name: compatState.p2Name, birthDate: compatState.p2Date, gender: compatState.p2Gender }
    );
  }
  const r = compatState.result;

  container.innerHTML = `
    <div class="page-header-bar">
      <div>
        <div class="editorial-kicker">✦ TƯƠNG HỢP ĐÔI · CAN CHI · NẠP ÂM &amp; TAROT TÌNH CẢM ✦</div>
        <h1 class="page-title">Tương Hợp Đôi · Xem Duyên Hai Người</h1>
        <p class="page-subtitle">Nhập ngày sinh của bạn và người ấy (hoặc chọn từ Hồ Sơ Gia Đình) để xem điểm mạnh chung, điều cần lưu ý, sắc màu hài hòa và rút tiếp Tarot tình cảm.</p>
      </div>
      <button class="inline-back-btn" data-nav="home">← Trang chủ</button>
    </div>

    <section class="card vip-form-card">
      <form id="compat-form">
        <div class="form-grid form-grid-2">
          <div style="padding:14px;border:1px solid var(--gold-border);border-radius:9px;background:#FFFDF9;">
            <h3 style="font-size:17px;margin-bottom:10px;">Thông Tin Của Bạn</h3>
            ${
              profiles.length
                ? `<div class="field" style="margin-bottom:8px;">
                    <label for="c-p1-pf">Chọn nhanh từ Hồ Sơ Gia Đình</label>
                    <select id="c-p1-pf">
                      <option value="">— Tự nhập ngày sinh —</option>
                      ${profiles.map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)} (${escapeHtml(p.birthDate)})</option>`).join('')}
                    </select>
                  </div>`
                : ''
            }
            <div class="form-grid form-grid-3">
              <div class="field">
                <label for="c-p1-name">Tên</label>
                <input id="c-p1-name" name="p1Name" value="${escapeHtml(compatState.p1Name)}" placeholder="Tên của bạn" />
              </div>
              <div class="field">
                <label for="c-p1-date">Ngày sinh (DL)</label>
                <input id="c-p1-date" name="p1Date" type="date" min="1920-01-01" max="${getTodayLocal().iso}" value="${escapeHtml(compatState.p1Date)}" required />
              </div>
              <div class="field">
                <label for="c-p1-gender">Giới tính</label>
                <select id="c-p1-gender" name="p1Gender">
                  <option value="nam" ${compatState.p1Gender === 'nam' ? 'selected' : ''}>Nam</option>
                  <option value="nu" ${compatState.p1Gender === 'nu' ? 'selected' : ''}>Nữ</option>
                </select>
              </div>
            </div>
          </div>

          <div style="padding:14px;border:1px solid var(--gold-border);border-radius:9px;background:#FFFDF9;">
            <h3 style="font-size:17px;margin-bottom:10px;">Thông Tin Người Ấy</h3>
            ${
              profiles.length
                ? `<div class="field" style="margin-bottom:8px;">
                    <label for="c-p2-pf">Chọn nhanh từ Hồ Sơ Gia Đình</label>
                    <select id="c-p2-pf">
                      <option value="">— Tự nhập ngày sinh —</option>
                      ${profiles.map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)} (${escapeHtml(p.birthDate)})</option>`).join('')}
                    </select>
                  </div>`
                : ''
            }
            <div class="form-grid form-grid-3">
              <div class="field">
                <label for="c-p2-name">Tên</label>
                <input id="c-p2-name" name="p2Name" value="${escapeHtml(compatState.p2Name)}" placeholder="Tên người ấy" />
              </div>
              <div class="field">
                <label for="c-p2-date">Ngày sinh (DL)</label>
                <input id="c-p2-date" name="p2Date" type="date" min="1920-01-01" max="${getTodayLocal().iso}" value="${escapeHtml(compatState.p2Date)}" required />
              </div>
              <div class="field">
                <label for="c-p2-gender">Giới tính</label>
                <select id="c-p2-gender" name="p2Gender">
                  <option value="nam" ${compatState.p2Gender === 'nam' ? 'selected' : ''}>Nam</option>
                  <option value="nu" ${compatState.p2Gender === 'nu' ? 'selected' : ''}>Nữ</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div style="margin-top:14px;">
          <button type="submit" id="compat-submit-btn" class="btn btn-primary">✿ Xem Tương Hợp Đôi Ngay</button>
        </div>
      </form>
    </section>

    <!-- FACTS Breakdown -->
    <section class="facts-box section-gap">
      <div class="facts-badge">◈ Dữ liệu đối chiếu Can Chi · Ngũ Hành Nạp Âm · Bát Trạch</div>
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:14px;margin-bottom:12px;">
        <div class="score-circle ${r.totalScore >= 75 ? 'score-great' : r.totalScore >= 60 ? 'score-good' : 'score-mid'} tabular">${r.totalScore}</div>
        <div>
          <div style="font-size:17px;font-weight:700;">
            ${escapeHtml(r.p1.name)} (${r.p1.cc.text} · ${r.p1.cc.napAm}) &amp; ${escapeHtml(r.p2.name)} (${r.p2.cc.text} · ${r.p2.cc.napAm})
          </div>
          <div style="font-size:13.5px;color:var(--facts-accent);">
            Chỉ số hài hòa lịch pháp dân gian: <strong>${r.totalScore}/100</strong>
            ${r.p1.lunar && r.p2.lunar ? ` · Âm lịch: ${r.p1.lunar.day}/${r.p1.lunar.month}/${r.p1.lunar.year} &amp; ${r.p2.lunar.day}/${r.p2.lunar.month}/${r.p2.lunar.year}` : ''}
          </div>
        </div>
      </div>

      <div class="data-table-wrap tabular">
        <table class="data-table">
          <thead>
            <tr>
              <th>Tiêu chí</th>
              <th>Kết quả đối chiếu</th>
              <th>Điểm thành phần</th>
            </tr>
          </thead>
          <tbody>
            ${r.breakdown
              .map(
                (b) => `
              <tr>
                <td><strong>${escapeHtml(b.criterion)}</strong></td>
                <td>${escapeHtml(b.detail)}</td>
                <td><span class="rule-pill ${b.kind}">${b.score} / ${b.max}</span></td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </section>

    <!-- WARM VIP INTERPRETATION: Strengths · Things to Watch · Lucky Aspects -->
    <section class="reading-box section-gap">
      <div class="reading-badge">✦ Luận giải tương hợp · ${escapeHtml(r.level)}</div>
      <p style="margin:0 0 14px;font-size:15px;">${escapeHtml(r.summary)}</p>

      <div class="compat-reading-grid">
        <article class="compat-insight-card strengths">
          <h3>✦ Điểm Mạnh Của Hai Bạn</h3>
          <ul>
            ${r.strengths.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}
          </ul>
        </article>

        <article class="compat-insight-card watch">
          <h3>◔ Điều Cần Lưu Ý &amp; Vun Đắp</h3>
          <ul>
            ${r.watchOut.map((w) => `<li>${escapeHtml(w)}</li>`).join('')}
          </ul>
        </article>

        <article class="compat-insight-card lucky">
          <h3>✿ Điểm Cát Lành &amp; Sắc Màu Chung</h3>
          <p style="margin:0 0 8px;font-size:14px;">${escapeHtml(r.luckyAspects.coupleTip)}</p>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
            ${r.luckyAspects.luckySwatches
              .map((s) => `<span class="color-mini-pill"><i style="background:${s.hex};"></i>${escapeHtml(s.name)} (${escapeHtml(r.luckyAspects.luckyHanh)})</span>`)
              .join('')}
          </div>
          ${r.luckyAspects.dayPillarNote ? `<p style="margin:0;font-size:13px;color:var(--ink-muted);">${escapeHtml(r.luckyAspects.dayPillarNote)}</p>` : ''}
        </article>
      </div>

      <!-- Natural Next Step Bridge -> Tarot Love Reading -->
      <div class="compat-tarot-bridge" id="compat-tarot-bridge">
        <div>
          <div class="editorial-kicker" style="margin-bottom:3px;">☾ BƯỚC TIẾP THEO GỢI Ý CHO HAI BẠN</div>
          <h3 style="margin:0 0 5px;font-size:19px;">Muốn lắng nghe thêm nhịp cảm xúc hiện tại?</h3>
          <p style="margin:0;font-size:14px;color:var(--ink-muted);">
            Lịch pháp Can Chi cho thấy nền tảng tương hợp lâu dài — bạn có thể rút ngay trải bài <strong>Tarot Tình Cảm 3 lá</strong> (<em>Cảm xúc của bạn · Cảm xúc của người ấy · Xu hướng hai bạn</em>) dành riêng cho ${escapeHtml(r.p1.name)} &amp; ${escapeHtml(r.p2.name)}.
          </p>
        </div>
        <button type="button" id="compat-to-tarot-love-btn" class="btn btn-gold btn-lg">
          ☾ Xem Tarot Về Tình Cảm →
        </button>
      </div>
    </section>

    <div class="disclaimer-strip">${DISCLAIMER_SHORT}</div>
  `;

  const applyProfile = (which, id) => {
    const pf = loadProfiles().find((p) => p.id === id);
    if (!pf) return;
    if (which === 1) {
      compatState.p1Name = pf.name;
      compatState.p1Date = pf.birthDate || compatState.p1Date;
      compatState.p1Gender = pf.gender;
    } else {
      compatState.p2Name = pf.name;
      compatState.p2Date = pf.birthDate || compatState.p2Date;
      compatState.p2Gender = pf.gender;
    }
    compatState.result = evaluateCompatibility(
      { name: compatState.p1Name, birthDate: compatState.p1Date, gender: compatState.p1Gender },
      { name: compatState.p2Name, birthDate: compatState.p2Date, gender: compatState.p2Gender }
    );
    renderCompatibilityView(container, app);
  };

  container.querySelector('#c-p1-pf')?.addEventListener('change', (e) => applyProfile(1, e.target.value));
  container.querySelector('#c-p2-pf')?.addEventListener('change', (e) => applyProfile(2, e.target.value));

  container.querySelector('#compat-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    compatState.p1Name = String(fd.get('p1Name') || 'Bạn').trim();
    compatState.p1Date = String(fd.get('p1Date') || '1992-08-15');
    compatState.p1Gender = String(fd.get('p1Gender') || 'nam');
    compatState.p2Name = String(fd.get('p2Name') || 'Người ấy').trim();
    compatState.p2Date = String(fd.get('p2Date') || '1994-11-22');
    compatState.p2Gender = String(fd.get('p2Gender') || 'nu');
    if (compatState.p1Date > getTodayLocal().iso || compatState.p2Date > getTodayLocal().iso) { showToast('Ngày sinh không được là ngày trong tương lai. Vui lòng chọn lại ngày sinh.'); return; }
    compatState.result = evaluateCompatibility(
      { name: compatState.p1Name, birthDate: compatState.p1Date, gender: compatState.p1Gender },
      { name: compatState.p2Name, birthDate: compatState.p2Date, gender: compatState.p2Gender }
    );
    renderCompatibilityView(container, app);
    showToast(`Đã đối chiếu tương hợp cho ${compatState.p1Name} & ${compatState.p2Name}.`);
  });

  container.querySelector('#compat-to-tarot-love-btn')?.addEventListener('click', () => {
    if (app && typeof app.openTarotLoveForCouple === 'function') {
      app.openTarotLoveForCouple({
        p1Name: r.p1.name,
        p2Name: r.p2.name,
        p1CC: r.p1.cc.text,
        p2CC: r.p2.cc.text,
        score: r.totalScore,
        level: r.level,
      });
    }
  });
}

// ==========================================================================
// 7. "KHÁC" HUB (Quick access to v2 tools on mobile sticky tab bar)
// ==========================================================================
function renderMoreHubView(container) {
  container.innerHTML = `
    <div class="page-header-bar">
      <div>
        <h1 class="page-title">Các Công Cụ Khác · Lịch &amp; Chiêm Bốc</h1>
        <p class="page-subtitle">Toàn bộ công cụ quen thuộc từ Thiên Thư v2 được giữ nguyên và nâng cấp giao diện.</p>
      </div>
      <button class="inline-back-btn" data-nav="home">← Trang chủ</button>
    </div>

    <div class="module-hub-grid" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr));">
      <button class="module-tile" data-nav="thansohoc">
        <span class="m-icon">✧</span>
        <span class="m-name">Thần Số Học</span>
        <span class="m-desc">Tra Số Chủ Đạo, Sứ Mệnh, Linh Hồn, ý nghĩa số 1–9 &amp; Tổng Quan 1 Năm VIP.</span>
      </button>
      <button class="module-tile" data-nav="lich">
        <span class="m-icon">☀</span>
        <span class="m-name">Lịch &amp; Can Chi</span>
        <span class="m-desc">Đổi Dương–Âm lịch, JDN, trụ ngày và bảng tra cứu 60 Hoa Giáp Nạp Âm.</span>
      </button>
      <button class="module-tile" data-nav="tarot">
        <span class="m-icon">◈</span>
        <span class="m-name">Tarot 78 Lá</span>
        <span class="m-desc">Đầy đủ 78 lá Ẩn Chính &amp; Ẩn Phụ kèm chiều Xuôi/Ngược &amp; trải bài Tình Cảm.</span>
      </button>
      <button class="module-tile" data-nav="kinhdich">
        <span class="m-icon">䷀</span>
        <span class="m-name">Kinh Dịch 64 Quẻ</span>
        <span class="m-desc">Gieo 3 đồng xu 6 hào, Quẻ Chủ – Hào Động – Quẻ Biến và tra 64 quẻ Văn Vương.</span>
      </button>
      <button class="module-tile" data-nav="tuonghop">
        <span class="m-icon">✿</span>
        <span class="m-name">Tương Hợp Đôi</span>
        <span class="m-desc">Nhập ngày sinh hai người xem điểm mạnh, lưu ý, sắc màu hòa hợp &amp; Tarot tình cảm.</span>
      </button>
    </div>

    <div class="disclaimer-strip">${DISCLAIMER_SHORT}</div>
  `;
}

// ===== views-numerology.js =====
// Thiên Thư v3.8 — Thần Số Học View (Free Core Profile + Paid VIP 50,000đ 1-Year Overview)



const NUM_BROWSE_KEYS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22, 33];

let numViewState = {
  name: 'Trần Thanh Mai',
  birthDate: '1995-03-15',
  viewYear: 2026,
  browseNumber: 6,
  initializedFromProfile: false,
};

let numVipDemoUnlocked = false; // Demo miễn phí: chỉ Tháng Cá Nhân 1 + 2 trụ cột đầu (mờ) — KHÔNG mở trọn bộ
let numVipPaidUnlocked = false; // Mở khóa trả phí 50.000đ qua modal ủng hộ — mở trọn bộ 12 tháng

function renderNumMonthCardHTML(m) {
  const badgeCls = m.momentum >= 84 ? 'chip-good' : m.momentum >= 68 ? 'chip-gold' : 'chip-bad';
  const calloutTag = m.isPeakCallout
    ? '<span class="vip-callout-tag peak">★ Tháng Đỉnh Cao</span>'
    : m.isCarefulCallout
    ? '<span class="vip-callout-tag careful">△ Cần Chậm Chắc</span>'
    : '';
  return `
    <article class="vip-month-card ${m.isPeakCallout ? 'is-peak' : m.isCarefulCallout ? 'is-careful' : ''}">
      <div class="vip-month-head">
        <div>
          <div class="vip-month-title">Tháng ${m.month} · Tháng Cá Nhân Số ${m.personalMonth}</div>
          <div class="vip-month-stars">Chủ đề: ${escapeHtml(m.tag)}</div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center;justify-content:flex-end;">
          ${calloutTag}
          <span class="chip ${badgeCls}" style="font-size:11.5px;padding:2px 8px;">${escapeHtml(m.tierLabel)}</span>
        </div>
      </div>
      <p class="vip-month-body">${escapeHtml(m.summary)}</p>
      <div class="vip-month-tip"><strong>Gợi ý hành động:</strong> ${escapeHtml(m.actionTip)}</div>
    </article>
  `;
}

function renderNumVipSectionHTML(profile) {
  const vip = generateNumerologyVipYearReport(profile);
  const firstMonth = vip.months[0];

  return `
    <section class="vip-shell section-gap" id="num-vip-yearly-section" aria-label="Tổng Quan Thần Số Học 1 Năm — Gói VIP 50.000đ">
      <div class="vip-header-band">
        <div class="vip-header-left">
          <div class="vip-kicker">✦ PHIÊN BẢN CHUYÊN SÂU VIP · ỦNG HỘ NHÀ PHÁT TRIỂN</div>
          <h2 class="vip-title">Tổng Quan Thần Số Học 1 Năm (${vip.viewYear} · Năm Cá Nhân Số ${vip.personalYear})</h2>
          <p class="vip-subtitle">
            Bản luận giải trọn năm thiết kế riêng cho <strong>${escapeHtml(profile.name)}</strong> (Số Chủ Đạo <strong>${profile.lifePath}</strong>) — phân tích đầy đủ vị trí trong <strong>Chu Kỳ 9 Năm</strong>, 4 trụ cột Sự nghiệp · Tài chính · Tình cảm · Sức khỏe và chi tiết từng tháng trong <strong>12 Tháng Cá Nhân</strong>.
          </p>
        </div>

        <div class="vip-price-card">
          <div class="vip-price-tag">
            <span class="vip-price-amount tabular">50.000đ</span>
            <span class="vip-price-unit">/ trọn năm ${vip.viewYear}</span>
          </div>
          <div class="vip-support-note">
            Chi phí nhỏ để <strong>ủng hộ nhà phát triển</strong> duy trì Thiên Thư miễn phí phần cốt lõi &amp; không quảng cáo làm phiền.
          </div>
          <div class="vip-cta-stack">
            ${
              numVipPaidUnlocked
                ? `<span class="chip chip-gold" style="justify-content:center;padding:6px 12px;">✓ Đã mở khóa VIP — đang xem trọn bộ 1 năm</span>
                   <button id="num-vip-lock-demo-btn" class="btn btn-subtle btn-sm" style="width:100%;">Thu về giao diện giới thiệu 50.000đ</button>`
                : numVipDemoUnlocked
                  ? `<span class="chip chip-gold" style="justify-content:center;padding:6px 12px;">📖 Đang xem thử miễn phí — Tháng Cá Nhân 1</span>
                     <button id="num-vip-lock-demo-btn" class="btn btn-subtle btn-sm" style="width:100%;">Thu về giao diện giới thiệu 50.000đ</button>`
                  : `<button id="num-vip-upgrade-btn" class="btn btn-gold" style="width:100%;">✦ Mở Khóa Bản VIP 1 Năm · 50.000đ</button>
                     <button id="num-vip-unlock-demo-btn" class="btn btn-outline-light btn-sm" style="width:100%;">📖 Đọc thử miễn phí</button>`
            }
          </div>
        </div>
      </div>

      <div class="vip-inner-body">
        <!-- Always-visible Executive Headline -->
        <div class="vip-headline-banner">
          <div class="vip-ornament-rule">${yinyangSvg('yinyang-ornament')}</div>
          <h3 class="vip-year-headline">${escapeHtml(vip.yearHeadline)}</h3>
          <p style="margin:8px 0 0;font-size:14.5px;color:var(--ink);">${escapeHtml(vip.yearStory[0])}</p>
        </div>

        <!-- 9-Year Personal Cycle Track (Always Visible) -->
        <div class="num-cycle-card">
          <div class="vip-rhythm-head">
            <strong>Bản Đồ Chu Kỳ 9 Năm Cá Nhân (${profile.nineYearCycle[0].year} – ${profile.nineYearCycle[8].year})</strong>
            <span style="font-size:12.5px;color:var(--ink-muted);">Bạn đang ở Năm Cá Nhân <strong>Số ${profile.personalYear}</strong> (${vip.viewYear})</span>
          </div>
          <div class="num-cycle-grid tabular" aria-label="Chu kỳ 9 năm cá nhân">
            ${profile.nineYearCycle
              .map(
                (c) => `
              <div class="num-cycle-step ${c.isCurrent ? 'is-current' : ''}">
                <div class="num-cycle-yr">${c.year}</div>
                <div class="num-cycle-num">${c.personalYear}</div>
                <div class="num-cycle-role">${escapeHtml(c.role)}</div>
              </div>`
              )
              .join('')}
          </div>
        </div>

        <!-- Strongest & Careful Months Callouts -->
        <div class="vip-highlights-grid">
          <div class="vip-highlight-box peak">
            <div class="vip-hb-label">★ 3 Tháng Đỉnh Cao Năng Lượng (${vip.viewYear})</div>
            <div class="vip-hb-months">
              ${vip.strongestMonths
                .map((m) => `<span class="vip-pill-peak">Tháng ${m.month} · TCN ${m.personalMonth}</span>`)
                .join('')}
            </div>
            <p class="vip-hb-note">${escapeHtml(vip.luckyPeriods[0].note)}</p>
          </div>
          <div class="vip-highlight-box careful">
            <div class="vip-hb-label">△ 2 Tháng Cần Chậm Chắc &amp; Dưỡng Sức</div>
            <div class="vip-hb-months">
              ${vip.carefulMonths
                .map((m) => `<span class="vip-pill-careful">Tháng ${m.month} · TCN ${m.personalMonth}</span>`)
                .join('')}
            </div>
            <p class="vip-hb-note">${escapeHtml(vip.luckyPeriods[1].note)}</p>
          </div>
        </div>

        <!-- 12-Month Energy Rhythm Bar -->
        <div class="vip-rhythm-card">
          <div class="vip-rhythm-head">
            <strong>Biểu Đồ Nhịp Năng Lượng 12 Tháng Năm ${vip.viewYear}</strong>
            <span style="font-size:12.5px;color:var(--ink-muted);">Tính từ Năm Cá Nhân ${vip.personalYear} kết hợp Số Chủ Đạo ${profile.lifePath}</span>
          </div>
          <div class="vip-rhythm-bars tabular" aria-label="Nhịp năng lượng 12 tháng">
            ${vip.months
              .map(
                (m) => `
              <div class="vip-bar-col ${m.isPeakCallout ? 'peak' : m.isCarefulCallout ? 'careful' : ''}" title="Tháng ${m.month} · Tháng Cá Nhân ${m.personalMonth} (${escapeHtml(m.tag)})">
                <div class="vip-bar-track">
                  <div class="vip-bar-fill" style="height:${m.momentum}%;"></div>
                </div>
                <div class="vip-bar-label">T${m.month}</div>
              </div>`
              )
              .join('')}
          </div>
        </div>

        ${
          numVipPaidUnlocked
            ? `
          <!-- FULL UNLOCKED VIP CONTENT (paid unlock 50.000đ only) -->
          <div class="vip-story-block">
            <h3 class="vip-section-heading">I. Toàn Cảnh Năm Cá Nhân Số ${vip.personalYear} (${vip.viewYear})</h3>
            ${vip.yearStory.slice(1).map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
          </div>

          <div class="vip-ornament-rule"><span>❖</span></div>

          <div>
            <h3 class="vip-section-heading">II. 4 Trụ Cột Chuyên Sâu Trong Năm ${vip.viewYear}</h3>
            <div class="vip-themes-grid">
              ${vip.themes
                .map(
                  (t) => `
                <article class="vip-theme-card">
                  <h4>${t.icon} ${escapeHtml(t.title)}</h4>
                  <p>${escapeHtml(t.body)}</p>
                </article>`
                )
                .join('')}
            </div>
          </div>

          <div class="vip-ornament-rule"><span>✦</span></div>

          <div>
            <h3 class="vip-section-heading">III. Luận Giải Chi Tiết Đủ 12 Tháng Cá Nhân (${vip.viewYear})</h3>
            <p style="margin:0 0 14px;font-size:13.5px;color:var(--ink-muted);">
              Mỗi tháng được tính theo Tháng Cá Nhân (TCN) của riêng bạn trong năm ${vip.viewYear}, đánh dấu rõ tháng đỉnh cao (★) và tháng nên chậm chắc (△).
            </p>
            <div class="vip-months-grid">
              ${vip.months.map(renderNumMonthCardHTML).join('')}
            </div>
          </div>
        `
            : `
          <!-- FREE TEASER SAMPLE + FROSTED UPGRADE GATE -->
          <div class="vip-preview-sample">
            <div class="vip-sample-label">📖 Đọc thử miễn phí — Tháng Cá Nhân 1, trích đúng từ bản Tổng Quan 1 Năm (50.000đ)</div>
            ${renderNumMonthCardHTML(firstMonth)}
            <p style="margin:10px 0 0;font-size:13.5px;color:var(--ink-muted);">Muốn xem đủ 12 Tháng Cá Nhân + 4 trụ cột chuyên sâu? Mở khóa VIP 50.000đ — xem ngay, không chờ.</p>
          </div>

          <div class="vip-gate-panel">
            <div class="vip-gate-blur-preview" aria-hidden="true">
              <div class="vip-themes-grid">
                ${vip.themes
                  .slice(0, 2)
                  .map(
                    (t) => `
                  <div class="vip-theme-card">
                    <h4>${t.icon} ${escapeHtml(t.title)}</h4>
                    <p>${escapeHtml(t.body.slice(0, 145))}…</p>
                  </div>`
                  )
                  .join('')}
              </div>
            </div>

            <div class="vip-gate-overlay">
              <div class="vip-gate-box">
                <div class="vip-kicker" style="color:var(--gold-deep);">✦ NÂNG CẤP TỔNG QUAN THẦN SỐ HỌC 1 NĂM · 50.000Đ</div>
                <h3 style="margin:4px 0 8px;font-size:21px;">Mở Khóa Trọn Bộ Chu Kỳ Năm ${vip.viewYear}</h3>
                <ul class="vip-benefits-list">
                  <li><strong>Toàn cảnh Năm Cá Nhân Số ${vip.personalYear}</strong> hòa nhịp cùng Số Chủ Đạo ${profile.lifePath}</li>
                  <li><strong>4 trụ cột chuyên sâu cả năm:</strong> Sự nghiệp, Tài chính, Tình cảm &amp; Nội tâm – Sức khỏe</li>
                  <li><strong>Chi tiết đủ 12 Tháng Cá Nhân</strong> (Tháng 1 → Tháng 12) kèm gợi ý hành động thực tế</li>
                  <li><strong>Ủng hộ nhà phát triển (50.000đ):</strong> đồng hành cùng Thiên Thư giữ phần cốt lõi miễn phí &amp; sạch quảng cáo</li>
                </ul>
                <div class="btn-group" style="justify-content:center;margin-top:14px;">
                  <button id="num-vip-upgrade-btn-bottom" class="btn btn-primary btn-lg">✦ Mở Khóa VIP · 50.000đ</button>
                  <button id="num-vip-unlock-demo-btn-bottom" class="btn btn-gold">📖 Đọc thử miễn phí</button>
                </div>
              </div>
            </div>
          </div>
        `
        }
      </div>
    </section>
  `;
}

function openNumVipSupportModal(profile, onUnlockDemo) {
  const modal = document.getElementById('export-modal');
  const titleEl = document.getElementById('export-modal-title');
  const body = document.getElementById('export-modal-body');
  if (!modal || !body) return;
  if (titleEl) titleEl.textContent = `Mở Khóa Tổng Quan Thần Số Học 1 Năm (${profile.viewYear})`;

  body.innerHTML = `
    <div class="vip-modal-banner">
      <div class="vip-kicker" style="color:var(--gold-light);">✦ GÓI VIP ỦNG HỘ NHÀ PHÁT TRIỂN</div>
      <div style="font-family:var(--font-serif);font-size:26px;font-weight:700;color:#FFF8EC;margin:4px 0;">50.000đ / trọn năm ${profile.viewYear}</div>
      <div style="font-size:13.5px;color:rgba(255,248,236,0.9);">
        Dành cho <strong>${escapeHtml(profile.name)}</strong> · Số Chủ Đạo <strong>${profile.lifePath}</strong> · Năm Cá Nhân <strong>${profile.personalYear}</strong>
      </div>
    </div>

    <div style="margin-top:14px;font-size:14px;line-height:1.6;">
      <p style="margin:0 0 10px;">
        <strong>Thiên Thư</strong> giữ hoàn toàn miễn phí phần tra cứu Số Chủ Đạo, Sứ Mệnh, Linh Hồn, ý nghĩa các con số 1–9 và tóm tắt Năm Cá Nhân. Gói <strong>Tổng Quan Thần Số Học 1 Năm (50.000đ)</strong> mở khóa toàn bộ luận giải 4 trụ cột &amp; đủ 12 Tháng Cá Nhân, đồng thời <strong>ủng hộ nhà phát triển</strong> duy trì ứng dụng sạch đẹp.
      </p>
      <div class="facts-box" style="padding:12px;margin-bottom:12px;">
        <div style="font-size:12.5px;font-weight:700;color:var(--crimson);margin-bottom:6px;">Thông tin ủng hộ &amp; kích hoạt gói VIP (50.000đ):</div>
        <div style="font-size:13.5px;">• <strong>Gói:</strong> Tổng Quan Thần Số Học 1 Năm (${profile.viewYear}) — <strong>50.000 VNĐ</strong></div>
        <div style="font-size:13.5px;">• <strong>Nội dung chuyển khoản:</strong> <code>THIENTHU THANSOHOC ${profile.viewYear}</code></div>
        <div style="font-size:12.5px;color:var(--ink-muted);margin-top:4px;">Quét mã QR bên dưới để chuyển khoản đúng <strong>50.000đ</strong> kèm nội dung trên. Hệ thống tự nhận diện giao dịch và mở khóa ngay khi tiền về.</div>
      </div>
      <div style="text-align:center;margin:10px 0;">
        <img id="vip-qr-img" alt="Mã QR chuyển khoản 50.000đ" style="width:220px;height:220px;border-radius:12px;border:1px solid var(--border,#ddd);background:#fff;" />
        <div id="vip-pay-status" style="font-size:13px;color:var(--ink-muted);margin-top:8px;">Đang tạo mã thanh toán…</div>
      </div>
      <div class="btn-group" style="justify-content:flex-end;">
        <button id="modal-vip-check-pay" class="btn btn-gold">Tôi đã chuyển khoản — Kiểm tra &amp; mở khóa</button>
      </div>
    </div>
  `;

  modal.classList.add('open');
  startThienThuPayment(body, 'thansohoc', profile.viewYear, () => {
    modal.classList.remove('open');
    onUnlockDemo();
  });
}

function renderNumerologyView(container) {
  const profiles = loadProfiles();
  if (!numViewState.initializedFromProfile) {
    const active = getActiveProfile();
    if (active && active.birthDate) {
      numViewState.name = active.name || numViewState.name;
      numViewState.birthDate = active.birthDate;
    }
    numViewState.initializedFromProfile = true;
  }

  const profile = calculateNumerologyProfile(numViewState);
  if (!NUMEROLOGY_NUMBERS[numViewState.browseNumber]) {
    numViewState.browseNumber = profile.lifePath;
  }
  const browsedInfo = NUMEROLOGY_NUMBERS[numViewState.browseNumber] || profile.lifeInfo;
  const yearOptions = [];
  for (let y = 2024; y <= 2032; y++) {
    yearOptions.push(`<option value="${y}" ${y === profile.viewYear ? 'selected' : ''}>Năm ${y}</option>`);
  }

  container.innerHTML = `
    <div class="page-header-bar">
      <div>
        <div class="editorial-kicker">✦ THẦN SỐ HỌC PYTHAGORAS · SỐ CHỦ ĐẠO &amp; CHU KỲ NĂM CÁ NHÂN ✦</div>
        <h1 class="page-title">Thần Số Học · Số Chủ Đạo &amp; Tổng Quan 1 Năm</h1>
        <p class="page-subtitle">Nhập ngày sinh (và họ tên tùy chọn) để xem miễn phí Số Chủ Đạo, Sứ Mệnh, Linh Hồn, ý nghĩa các con số 1–9 và mở rộng bản Tổng Quan 1 Năm chuyên sâu.</p>
      </div>
      <button class="inline-back-btn" data-nav="home">← Trang chủ</button>
    </div>

    <!-- Input Form Card -->
    <section class="card vip-form-card">
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px;">
        <h2 style="font-size:19px;margin:0;">Nhập Ngày Sinh &amp; Họ Tên</h2>
        <div class="btn-group">
          ${
            profiles.length
              ? `<select id="num-profile-picker" aria-label="Chọn từ Hồ Sơ Gia Đình" style="padding:7px 10px;border-radius:6px;border:1px solid var(--gold-border);background:#fff;font-size:13.5px;">
                  <option value="">— Chọn từ Hồ Sơ Gia Đình —</option>
                  ${profiles.map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)} (${escapeHtml(p.birthDate)})</option>`).join('')}
                </select>`
              : ''
          }
          <button type="button" id="num-sample-1995" class="btn btn-outline btn-sm">✦ Mẫu 15/03/1995</button>
          <button type="button" id="num-sample-1992" class="btn btn-gold btn-sm">✦ Mẫu 15/08/1992</button>
        </div>
      </div>

      <form id="numerology-form">
        <div class="form-grid form-grid-4">
          <div class="field">
            <label for="num-name">Họ và tên (tính Sứ Mệnh &amp; Linh Hồn)</label>
            <input id="num-name" name="name" type="text" value="${escapeHtml(numViewState.name)}" placeholder="Ví dụ: Nguyễn Minh Anh" />
          </div>
          <div class="field">
            <label for="num-date">Ngày sinh Dương lịch</label>
            <input id="num-date" name="birthDate" type="date" value="${escapeHtml(numViewState.birthDate)}" min="1920-01-01" max="${getTodayLocal().iso}" required />
          </div>
          <div class="field">
            <label for="num-year">Năm xem chu kỳ</label>
            <select id="num-year" name="viewYear">
              ${yearOptions.join('')}
            </select>
          </div>
          <div class="field" style="justify-content:flex-end;">
            <button type="submit" id="num-submit-btn" class="btn btn-primary" style="width:100%;">✦ Xem Thần Số Học Ngay</button>
          </div>
        </div>
      </form>
    </section>

    <!-- ================= PART 1: FACTS / CALCULATION BREAKDOWN (FREE) ================= -->
    <section class="facts-box section-gap" id="num-facts-section" aria-label="Dữ liệu tính toán Thần Số Học">
      <div class="facts-badge">◈ Dữ liệu tính toán Pythagoras (Miễn phí · Minh bạch công thức)</div>

      <div class="num-hero-strip">
        <div class="num-life-medallion" aria-label="Số Chủ Đạo ${profile.lifePath}">
          <span class="num-medallion-kicker">SỐ CHỦ ĐẠO</span>
          <span class="num-medallion-val tabular">${profile.lifePath}</span>
          <span class="num-medallion-sub">${escapeHtml(profile.lifeInfo.code)}</span>
        </div>

        <div class="num-hero-summary">
          <h2 style="margin:0 0 4px;font-size:22px;">${escapeHtml(profile.name)} — ${escapeHtml(profile.lifeInfo.title)}</h2>
          <div style="font-size:13.5px;color:var(--gold-deep);font-weight:600;margin-bottom:6px;">
            ${escapeHtml(profile.lifeInfo.archetype)} · Ngày sinh ${formatDateVN(profile.day, profile.month, profile.year)}
          </div>
          <div style="font-size:13px;color:var(--facts-accent);" class="tabular">
            <strong>Công thức Đường Đời:</strong> ${escapeHtml(profile.lifePathFormula)} · <strong>Năm Cá Nhân ${profile.viewYear}:</strong> ${escapeHtml(profile.personalYearFormula)}
          </div>
        </div>
      </div>

      <div class="facts-kv-grid facts-kv-grid-4 tabular" style="margin-top:14px;">
        <div class="kv-item">
          <div class="kv-label">Số Chủ Đạo (Đường Đời)</div>
          <div class="kv-val">${escapeHtml(profile.lifeInfo.code)}</div>
        </div>
        <div class="kv-item">
          <div class="kv-label">Số Sứ Mệnh (Từ họ tên)</div>
          <div class="kv-val">${profile.destiny ? `Số ${profile.destiny}` : 'Nhập họ tên để tính'}</div>
        </div>
        <div class="kv-item">
          <div class="kv-label">Số Linh Hồn (Nội tâm)</div>
          <div class="kv-val">${profile.soul ? `Số ${profile.soul}` : 'Nhập họ tên để tính'}</div>
        </div>
        <div class="kv-item">
          <div class="kv-label">Năm Cá Nhân ${profile.viewYear}</div>
          <div class="kv-val">Số ${profile.personalYear} · ${escapeHtml(profile.personalYearInfo.cycleRole)}</div>
        </div>
        <div class="kv-item">
          <div class="kv-label">Số Ngày Sinh</div>
          <div class="kv-val">Số ${profile.birthdayNumber} (Ngày ${profile.day})</div>
        </div>
        <div class="kv-item">
          <div class="kv-label">Số Thái Độ</div>
          <div class="kv-val">Số ${profile.attitudeNumber} (Ngày + Tháng)</div>
        </div>
        <div class="kv-item">
          <div class="kv-label">Số Nhân Cách</div>
          <div class="kv-val">${profile.personality ? `Số ${profile.personality}` : 'Nhập họ tên để tính'}</div>
        </div>
        <div class="kv-item">
          <div class="kv-label">Sắc Thái Hài Hòa</div>
          <div class="kv-val" style="font-size:13px;font-weight:500;">${escapeHtml(profile.lifeInfo.luckyVibe)}</div>
        </div>
      </div>
    </section>

    <!-- ================= PART 2: FREE READING TIER (Solid, Genuine, Useful) ================= -->
    <section class="reading-box section-gap" id="num-free-reading" aria-label="Bản Miễn Phí — Luận Giải Thần Số Học Cốt Lõi">
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
        <div class="reading-badge" style="margin:0;">✦ Bản Miễn Phí · Luận Giải Cốt Lõi Thần Số Học</div>
        <a href="#num-vip-yearly-section" class="btn btn-gold btn-sm" id="num-jump-vip-btn">★ Xem Gói VIP 1 Năm (50.000đ) ↓</a>
      </div>

      <article class="chapter-card" style="padding-top:4px;">
        <h3>✦ Tổng Quan ${escapeHtml(profile.lifeInfo.code)}: ${escapeHtml(profile.lifeInfo.title)}</h3>
        <p>${escapeHtml(profile.lifeInfo.summary)}</p>
        <p>${escapeHtml(profile.lifeInfo.deepReading)}</p>
      </article>

      <!-- 4 Practical Free Insight Cards -->
      <div class="free-taste-grid">
        <article class="free-taste-card">
          <h4>✦ Điểm Mạnh Tự Nhiên</h4>
          <ul class="num-bullet-list">
            ${profile.lifeInfo.strengths.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}
          </ul>
        </article>

        <article class="free-taste-card">
          <h4>◔ Bài Học &amp; Điểm Cần Cân Bằng</h4>
          <ul class="num-bullet-list">
            ${profile.lifeInfo.lessons.map((l) => `<li>${escapeHtml(l)}</li>`).join('')}
          </ul>
        </article>

        <article class="free-taste-card">
          <h4>❖ Số Sứ Mệnh &amp; Số Linh Hồn</h4>
          ${
            profile.hasName && profile.destinyInfo && profile.soulInfo
              ? `
            <p><strong>Số Sứ Mệnh ${profile.destiny} (${escapeHtml(profile.destinyInfo.title)}):</strong> ${escapeHtml(profile.destinyInfo.destinyShort)}</p>
            <p class="free-taste-sub"><strong>Số Linh Hồn ${profile.soul}:</strong> ${escapeHtml(profile.soulInfo.soulShort)}</p>
          `
              : `<p>Nhập thêm <strong>Họ và tên đầy đủ</strong> ở ô phía trên để hệ thống tính chính xác Số Sứ Mệnh (con đường cống hiến) và Số Linh Hồn (khao khát nội tâm) theo chuẩn Pythagoras.</p>`
          }
        </article>

        <article class="free-taste-card">
          <h4>✿ Sự Nghiệp &amp; Tình Cảm Hợp Năng Lượng</h4>
          <p><strong>Hướng nghề nghiệp hợp:</strong> ${escapeHtml(profile.lifeInfo.career)}</p>
          <p class="free-taste-sub"><strong>Nhịp tình cảm:</strong> ${escapeHtml(profile.lifeInfo.love)}</p>
        </article>
      </div>

      <!-- Free Personal Year Teaser Strip -->
      <div class="free-transit-note">
        <div style="font-size:12.5px;font-weight:700;color:var(--crimson);letter-spacing:0.04em;text-transform:uppercase;margin-bottom:5px;">
          Tóm tắt nhanh Năm Cá Nhân Số ${profile.personalYear} (${profile.viewYear}) — ${escapeHtml(profile.personalYearInfo.shortTitle)}
        </div>
        <p style="margin:0;font-size:14px;">${escapeHtml(profile.personalYearInfo.summary)}</p>
      </div>

      <!-- Interactive Reference: Meanings of Numbers 1-9 & Master 11, 22, 33 (Free) -->
      <div class="num-browse-box" id="num-browse-box">
        <div style="display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:6px;margin-bottom:10px;">
          <h3 style="margin:0;font-size:18px;">Tra Cứu Nhanh Ý Nghĩa Các Con Số (1 – 9 &amp; Số Bậc Thầy)</h3>
          <span style="font-size:12.5px;color:var(--ink-muted);">Chạm vào bất kỳ con số nào để xem tính cách nổi bật</span>
        </div>
        <div class="num-pills-row" role="tablist" aria-label="Chọn con số thần số học để tra cứu">
          ${NUM_BROWSE_KEYS.map(
            (n) =>
              `<button type="button" class="num-browse-pill ${numViewState.browseNumber === n ? 'active' : ''}" data-browse-num="${n}">${n === 11 ? '11/2' : n === 22 ? '22/4' : n === 33 ? '33/6' : `Số ${n}`}</button>`
          ).join('')}
        </div>
        <div class="num-browse-detail" id="num-browse-detail">
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:6px;">
            <strong style="font-family:var(--font-serif);font-size:17px;color:var(--crimson);">${escapeHtml(browsedInfo.code)}: ${escapeHtml(browsedInfo.title)}</strong>
            <span class="chip chip-gold" style="font-size:11.5px;padding:2px 8px;">${escapeHtml(browsedInfo.archetype)}</span>
          </div>
          <p style="margin:0 0 6px;font-size:14px;">${escapeHtml(browsedInfo.summary)}</p>
          <p style="margin:0;font-size:13px;color:var(--ink-muted);"><strong>Nghề nghiệp hợp:</strong> ${escapeHtml(browsedInfo.career)}</p>
        </div>
      </div>
    </section>

    <!-- ================= PART 3: PAID VIP TIER — 50,000 VND 1-YEAR OVERVIEW ================= -->
    ${renderNumVipSectionHTML(profile)}

    <!-- Natural Cross-Navigation alongside Tử Vi & Tarot -->
    <section class="card section-gap">
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
        <div>
          <strong style="color:var(--crimson);font-size:16px;">Kết hợp thêm góc nhìn Phương Đông &amp; Chiêm Nghiệm</strong>
          <p style="margin:4px 0 0;font-size:13.5px;color:var(--ink-muted);">
            Song hành cùng Thần Số Học, bạn có thể lập lá số Tử Vi 109 sao hoặc rút 3 lá Tarot tình cảm cho cùng ngày sinh này.
          </p>
        </div>
        <div class="btn-group">
          <button type="button" class="btn btn-primary btn-sm" data-nav="tuvi">✦ Lập Lá Số Tử Vi 109 Sao</button>
          <button type="button" class="btn btn-outline btn-sm" data-nav="tarot">◈ Trải Bài Tarot 78 Lá</button>
        </div>
      </div>
    </section>

    <div class="disclaimer-strip">${DISCLAIMER_SHORT}</div>
  `;

  // Wire Form & Profile Picker
  container.querySelector('#num-profile-picker')?.addEventListener('change', (e) => {
    const pf = loadProfiles().find((p) => p.id === e.target.value);
    if (!pf) return;
    numViewState.name = pf.name || numViewState.name;
    numViewState.birthDate = pf.birthDate || numViewState.birthDate;
    const recalc = calculateNumerologyProfile(numViewState);
    numViewState.browseNumber = recalc.lifePath;
    renderNumerologyView(container);
    showToast(`Đã nạp hồ sơ ${pf.name} vào Thần Số Học.`);
  });

  container.querySelector('#num-sample-1995')?.addEventListener('click', () => {
    numViewState.name = 'Trần Thanh Mai';
    numViewState.birthDate = '1995-03-15';
    numViewState.browseNumber = 6;
    renderNumerologyView(container);
    showToast('Đã nạp mẫu 15/03/1995 (Số Chủ Đạo 6).');
  });

  container.querySelector('#num-sample-1992')?.addEventListener('click', () => {
    numViewState.name = 'Nguyễn Minh Khôi';
    numViewState.birthDate = '1992-08-15';
    numViewState.browseNumber = 8;
    renderNumerologyView(container);
    showToast('Đã nạp mẫu 15/08/1992 (Số Chủ Đạo 8).');
  });

  container.querySelector('#numerology-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    numViewState.name = String(fd.get('name') || '').trim();
    numViewState.birthDate = String(fd.get('birthDate') || '1995-03-15');
    numViewState.viewYear = Number(fd.get('viewYear')) || 2026;
    if (numViewState.birthDate && numViewState.birthDate > getTodayLocal().iso) { showToast('Ngày sinh không được là ngày trong tương lai. Vui lòng chọn lại ngày sinh.'); return; }
    const recalc = calculateNumerologyProfile(numViewState);
    numViewState.browseNumber = recalc.lifePath;
    renderNumerologyView(container);
    showToast(`Số Chủ Đạo của bạn là ${recalc.lifeInfo.code} · Năm Cá Nhân ${recalc.personalYear}.`);
  });

  // Wire Number 1-9 / Master interactive switcher (updates detail panel smoothly in-place)
  container.querySelectorAll('[data-browse-num]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const n = Number(btn.dataset.browseNum);
      numViewState.browseNumber = n;
      container.querySelectorAll('[data-browse-num]').forEach((b) => b.classList.toggle('active', Number(b.dataset.browseNum) === n));
      const info = NUMEROLOGY_NUMBERS[n];
      const detail = container.querySelector('#num-browse-detail');
      if (info && detail) {
        detail.innerHTML = `
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:6px;">
            <strong style="font-family:var(--font-serif);font-size:17px;color:var(--crimson);">${escapeHtml(info.code)}: ${escapeHtml(info.title)}</strong>
            <span class="chip chip-gold" style="font-size:11.5px;padding:2px 8px;">${escapeHtml(info.archetype)}</span>
          </div>
          <p style="margin:0 0 6px;font-size:14px;">${escapeHtml(info.summary)}</p>
          <p style="margin:0;font-size:13px;color:var(--ink-muted);"><strong>Nghề nghiệp hợp:</strong> ${escapeHtml(info.career)}</p>
        `;
      }
    });
  });

  // Wire Jump to VIP
  container.querySelector('#num-jump-vip-btn')?.addEventListener('click', (e) => {
    e.preventDefault();
    container.querySelector('#num-vip-yearly-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // Wire VIP Upgrade Modal & Demo Toggle — demo CHỈ xem thử Tháng Cá Nhân 1, trọn bộ chỉ mở qua modal 50.000đ
  const unlockPaid = () => {
    numVipPaidUnlocked = true;
    renderNumerologyView(container);
    showToast(`Đã mở khóa trọn bộ VIP Thần Số Học năm ${profile.viewYear}.`);
    setTimeout(() => {
      container.querySelector('#num-vip-yearly-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };
  const unlockDemo = () => {
    numVipDemoUnlocked = true;
    renderNumerologyView(container);
    showToast('Đang xem thử miễn phí — Tháng Cá Nhân 1. Mở khóa VIP 50.000đ để xem đủ 12 tháng.');
    setTimeout(() => {
      container.querySelector('.vip-preview-sample')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  container.querySelector('#num-vip-upgrade-btn')?.addEventListener('click', () => openNumVipSupportModal(profile, unlockPaid));
  container.querySelector('#num-vip-upgrade-btn-bottom')?.addEventListener('click', () => openNumVipSupportModal(profile, unlockPaid));
  container.querySelector('#num-vip-unlock-demo-btn')?.addEventListener('click', unlockDemo);
  container.querySelector('#num-vip-unlock-demo-btn-bottom')?.addEventListener('click', unlockDemo);

  container.querySelector('#num-vip-lock-demo-btn')?.addEventListener('click', () => {
    numVipDemoUnlocked = false;
    numVipPaidUnlocked = false;
    renderNumerologyView(container);
    showToast('Đã trở về chế độ giới thiệu gói VIP 50.000đ.');
  });
}

// ===== app.js =====
// Thiên Thư v3.0 — Main SPA Router & Application Controller








const ROUTE_SEO = {
  home: {
    title: 'Thiên Thư — Lịch Âm Hôm Nay, Lịch Vạn Niên, Xem Ngày Tốt Hoàng Đạo & Tử Vi 109 Sao',
    desc: 'Tra cứu lịch âm hôm nay, ngày âm lịch chuẩn Việt Nam (GMT+7), 6 giờ hoàng đạo, xem ngày tốt cưới hỏi, khai trương, xây nhà và lập lá số Tử Vi 109 sao miễn phí.',
  },
  tuvi: {
    title: 'Lập Lá Số Tử Vi 109 Sao & Tổng Quan 1 Năm VIP — Thiên Thư',
    desc: 'Lập lá số Tử Vi Đẩu Số đủ 109 sao (14 Chính tinh, 95 Phụ tinh, Tứ Hóa, Tuần/Triệt), Đại hạn, Tiểu hạn, Lưu niên, xuất PNG miễn phí và gói VIP Tổng Quan 1 Năm.',
  },
  thansohoc: {
    title: 'Thần Số Học · Tra Số Chủ Đạo 1–9, Sứ Mệnh & Tổng Quan 1 Năm VIP — Thiên Thư',
    desc: 'Tra cứu miễn phí Số Chủ Đạo (Đường Đời), Số Sứ Mệnh, Số Linh Hồn, ý nghĩa các con số 1–9 và chu kỳ Năm Cá Nhân, kèm bản Tổng Quan Thần Số Học 1 Năm chuyên sâu (50.000đ).',
  },
  ngaytot: {
    title: 'Xem Ngày Tốt Hoàng Đạo 7 / 30 / 90 Ngày Theo Tuổi — Thiên Thư',
    desc: 'Xem ngày tốt cưới hỏi, khai trương, xây nhà, nhập trạch, xuất hành theo lịch vạn niên, 12 Trực, 28 Tú, giờ Hoàng Đạo và tuổi Can Chi.',
  },
  lich: {
    title: 'Lịch Âm Hôm Nay, Lịch Vạn Niên & Bảng 60 Hoa Giáp — Thiên Thư',
    desc: 'Đổi ngày dương lịch sang ngày âm lịch chính xác (GMT+7), xem ngày hoàng đạo, giờ hoàng đạo, Julian Day Number (JDN) và tra cứu 60 Hoa Giáp Nạp Âm.',
  },
  giacmo: {
    title: 'Giải Mã Giấc Mơ · Sổ Mơ Dân Gian (Tìm Không Dấu) — Thiên Thư',
    desc: 'Tra cứu sổ mơ dân gian tiếng Việt theo chủ đề, hỗ trợ tìm không dấu và phương pháp gợi nhớ giấc mơ 4 bước.',
  },
  hoso: {
    title: 'Hồ Sơ Gia Đình & Lá Số Đã Lưu — Thiên Thư',
    desc: 'Lưu trữ cục bộ hồ sơ ngày sinh gia đình trên thiết bị để tái sử dụng cho Tử Vi 109 sao, Xem Ngày Tốt và Tương Hợp Đôi.',
  },
  tarot: {
    title: 'Tarot 78 Lá Xuôi & Ngược · Trải Bài Tarot Tình Cảm — Thiên Thư',
    desc: 'Rút bài Tarot đủ 78 lá Ẩn Chính và Ẩn Phụ, hỗ trợ chiều xuôi/ngược, trải bài Tarot Tình Cảm 3 lá và trải bài chiêm nghiệm.',
  },
  kinhdich: {
    title: 'Kinh Dịch 64 Quẻ & Gieo 3 Đồng Xu — Thiên Thư',
    desc: 'Gieo quẻ Kinh Dịch 6 hào bằng 3 đồng xu, lập Quẻ Chủ – Hào Động – Quẻ Biến và tra cứu đủ 64 quẻ theo thứ tự Văn Vương.',
  },
  tuonghop: {
    title: 'Tương Hợp Đôi Theo Ngày Sinh, Can Chi & Tarot Tình Cảm — Thiên Thư',
    desc: 'Nhập ngày sinh hai người để xem điểm mạnh, điều cần lưu ý, sắc màu hòa hợp theo Can Chi – Ngũ Hành Nạp Âm và rút tiếp Tarot tình cảm.',
  },
  khac: {
    title: 'Công Cụ Lịch Vạn Niên & Chiêm Bốc — Thiên Thư',
    desc: 'Lịch Âm Can Chi, Thần Số Học, Tarot 78 lá, Kinh Dịch 64 quẻ và Tương Hợp Đôi tại Thiên Thư.',
  },
};

function updateRouteSeo(route) {
  const meta = ROUTE_SEO[route] || ROUTE_SEO.home;
  document.title = meta.title;
  const descEl = document.querySelector('meta[name="description"]');
  if (descEl) descEl.setAttribute('content', meta.desc);
}

function hydrateLiveSeoTodayBar() {
  const target = document.getElementById('seo-live-today-text');
  if (!target) return;
  const today = getTodayLocal();
  const info = getFullDayInfo(today.day, today.month, today.year);
  const hdHours = info.gioHoangDao
    .filter((g) => g.isHoangDao)
    .map((g) => `${g.chi} (${g.range.replace(' – ', '–')})`)
    .join(', ');
  target.innerHTML = `${WEEKDAY_VN[today.weekday]}, <strong>${formatDateVN(today.day, today.month, today.year)}</strong> Dương lịch nhằm <strong>ngày ${info.lunar.day} tháng ${info.lunar.month} năm ${info.yearCC.text} (${info.lunar.year}) Âm lịch</strong> · Ngày <strong>${info.dayCC.text}</strong> (${info.dayCC.napAm}) · Trực <strong>${info.truc.name}</strong> · <strong>${info.hoangDao.isHoangDao ? 'Ngày Hoàng Đạo' : 'Ngày Hắc Đạo'} (${info.hoangDao.name})</strong> · 6 Giờ Hoàng Đạo: ${hdHours}.`;
}

const VALID_ROUTES = new Set([
  'home',
  'tuvi',
  'thansohoc',
  'ngaytot',
  'giacmo',
  'hoso',
  'lich',
  'tarot',
  'kinhdich',
  'tuonghop',
  'khac',
]);

const MOBILE_TAB_GROUPS = {
  home: 'home',
  tuvi: 'tuvi',
  ngaytot: 'ngaytot',
  giacmo: 'giacmo',
  hoso: 'hoso',
  khac: 'khac',
  thansohoc: 'khac',
  lich: 'khac',
  tarot: 'khac',
  kinhdich: 'khac',
  tuonghop: 'khac',
};

let currentRoute = 'home';

const app = {
  navigate(route, { updateHash = true } = {}) {
    const target = VALID_ROUTES.has(route) ? route : 'home';
    currentRoute = target;
    if (updateHash) {
      const currentBase = (window.location.hash || '').split('?')[0].replace(/^#/, '');
      if (currentBase !== target) {
        window.location.hash = `#${target}`;
      }
    }
    this.render();
    try {
      window.scrollTo(0, 0);
    } catch {
      // ignore scroll errors in constrained viewports
    }
  },

  openTuViWithData(data) {
    setTuViIncomingData(data);
    this.navigate('tuvi');
  },

  openGoodDayWithProfile(profileId) {
    setGoodDayProfileId(profileId);
    this.navigate('ngaytot');
  },

  openTarotLoveForCouple(coupleInfo) {
    openTarotLovePreset(coupleInfo);
    this.navigate('tarot');
  },

  updateHeaderProfile() {
    const active = getActiveProfile();
    const el = document.getElementById('header-profile-name');
    if (el) {
      el.textContent = active ? active.name : 'Hồ sơ';
    }
  },

  render() {
    const root = document.getElementById('app-root');
    if (!root) return;

    // Update dynamic SEO title & meta description per route
    updateRouteSeo(currentRoute);

    // Show or hide tablet header Back-to-Home button (every inner page also has its own prominent inline Back-to-Home button)
    const backBtn = document.getElementById('header-back-btn');
    if (backBtn) {
      backBtn.classList.toggle('visible', currentRoute !== 'home');
    }

    // Update desktop nav active state
    document.querySelectorAll('.desktop-nav button[data-nav]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.nav === currentRoute);
    });

    // Update mobile tab bar active state
    const mobileKey = MOBILE_TAB_GROUPS[currentRoute] || 'home';
    document.querySelectorAll('.mobile-tab-bar button[data-nav]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.nav === mobileKey);
    });

    // Render target page
    try {
      switch (currentRoute) {
        case 'home':
          renderHomeView(root, app);
          break;
        case 'tuvi':
          renderTuViView(root, app);
          break;
        case 'thansohoc':
          renderNumerologyView(root, app);
          break;
        case 'ngaytot':
          renderGoodDayView(root, app);
          break;
        case 'giacmo':
          renderDreamsView(root, app);
          break;
        case 'hoso':
          renderProfilesView(root, app);
          break;
        case 'lich':
          renderLichView(root, app);
          break;
        case 'tarot':
          renderTarotView(root, app);
          break;
        case 'kinhdich':
          renderIChingView(root, app);
          break;
        case 'tuonghop':
          renderCompatibilityView(root, app);
          break;
        case 'khac':
          renderMoreHubView(root, app);
          break;
        default:
          renderHomeView(root, app);
      }
    } catch (err) {
      console.error('Thiên Thư render error:', err);
      root.innerHTML = `<div class="card"><h2>Đã xảy ra lỗi hiển thị</h2><p>${String(err && err.message ? err.message : err)}</p></div>`;
    }
  },
};

function handleHashChange() {
  const hash = (window.location.hash || '').replace(/^#/, '');
  const baseRoute = hash.split('?')[0] || 'home';
  if (baseRoute === 'tuvi') {
    const shared = parseShareParamsFromHash();
    if (shared) {
      setTuViIncomingData(shared);
    }
  }
  app.navigate(VALID_ROUTES.has(baseRoute) ? baseRoute : 'home', { updateHash: false });
}

// Global click delegation for [data-nav] buttons and links
document.addEventListener('click', (e) => {
  const navBtn = e.target.closest('[data-nav]');
  if (navBtn) {
    const dest = navBtn.dataset.nav;
    if (dest) {
      if (navBtn.tagName === 'A') e.preventDefault();
      app.navigate(dest);
    }
  }
});

// Modal close listeners
const modal = document.getElementById('export-modal');
document.getElementById('export-modal-close')?.addEventListener('click', () => {
  modal?.classList.remove('open');
});
modal?.addEventListener('click', (e) => {
  if (e.target === modal) modal.classList.remove('open');
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') modal?.classList.remove('open');
});

window.addEventListener('hashchange', handleHashChange);
window.addEventListener('profiles-changed', () => app.updateHeaderProfile());

// Boot immediately (or on DOMContentLoaded if script ran early)
function bootApp() {
  app.updateHeaderProfile();
  hydrateLiveSeoTodayBar();
  handleHashChange();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootApp);
} else {
  bootApp();
}

})();
