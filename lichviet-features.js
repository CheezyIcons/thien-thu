(function () {
'use strict';

/* ============================================================================
   Thiên Thư — Tính năng học theo app Lịch Việt (chodev.pro)
   File bổ sung cho app.bundle.js (v3.8.2) — KHÔNG sửa bundle.
   Gồm: (1) Phong Thủy nhà ở · (2) Xem Tuổi vợ chồng + ngày sinh con ·
   (3) Giờ xuất hành Lý Thuần Phong + chi tiết ngày · (4) Tiện Ích
   (đếm ngược Tết/lễ, đổi dương–âm, khoảng cách & cộng trừ ngày).
   Logic lịch âm dùng thuật toán thiên văn Hồ Ngọc Đức (GMT+7), cùng toán
   học với app.bundle.js (file này chạy trong IIFE riêng nên viết lại độc lập
   thay vì gọi vào bundle — đã kiểm chứng với 3 ngày mẫu, xem __LV_TEST__).
   Nội dung chỉ mang tính tham khảo văn hóa dân gian, không thay thế tư vấn
   chuyên môn. Không thu thập dữ liệu — mọi tính toán chạy cục bộ.
   ============================================================================ */

// ---------------- Tiện ích chung ----------------
function lvEscapeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function lvPad2(n) { return String(n).padStart(2, '0'); }
function lvFmtDMY(d, m, y) { return lvPad2(d) + '/' + lvPad2(m) + '/' + y; }
function lvParseISODate(s) {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  var p = s.split('-').map(Number);
  var d = new Date(p[0], p[1] - 1, p[2]);
  if (d.getFullYear() !== p[0] || d.getMonth() !== p[1] - 1 || d.getDate() !== p[2]) return null;
  return { day: p[2], month: p[1], year: p[0] };
}
function lvTodayLocal() {
  var n = new Date();
  return { day: n.getDate(), month: n.getMonth() + 1, year: n.getFullYear(), weekday: n.getDay() };
}
function lvDaysBetween(a, b) {
  // a, b: {day, month, year} — số ngày từ a tới b (có thể âm), tính theo ngày dương lịch
  var da = Date.UTC(a.year, a.month - 1, a.day);
  var db = Date.UTC(b.year, b.month - 1, b.day);
  return Math.round((db - da) / 86400000);
}
function lvAddDays(a, n) {
  var d = new Date(a.year, a.month - 1, a.day + n);
  return { day: d.getDate(), month: d.getMonth() + 1, year: d.getFullYear() };
}

// ---------------- Can Chi & Nạp Âm ----------------
var THIEN_CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
var DIA_CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
var CON_GIAP = ['Chuột (Tý)', 'Trâu (Sửu)', 'Hổ (Dần)', 'Mèo (Mão)', 'Rồng (Thìn)', 'Rắn (Tỵ)',
  'Ngựa (Ngọ)', 'Dê (Mùi)', 'Khỉ (Thân)', 'Gà (Dậu)', 'Chó (Tuất)', 'Heo (Hợi)'];
var CANH_GIO = [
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
var NAP_AM_30 = [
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
var HOA_GIAP_60 = Array.from({ length: 60 }, function (_, idx) {
  var canIdx = idx % 10;
  var chiIdx = idx % 12;
  var napAm = NAP_AM_30[Math.floor(idx / 2)];
  return {
    index: idx, canIdx: canIdx, chiIdx: chiIdx,
    can: THIEN_CAN[canIdx], chi: DIA_CHI[chiIdx],
    name: THIEN_CAN[canIdx] + ' ' + DIA_CHI[chiIdx],
    napAm: napAm.name, hanh: napAm.hanh, meaning: napAm.meaning,
  };
});
function getHoaGiap(canIdx, chiIdx) {
  var c = ((canIdx % 10) + 10) % 10;
  var z = ((chiIdx % 12) + 12) % 12;
  var found = null;
  for (var i = 0; i < HOA_GIAP_60.length; i++) {
    if (HOA_GIAP_60[i].canIdx === c && HOA_GIAP_60[i].chiIdx === z) { found = HOA_GIAP_60[i]; break; }
  }
  return found || HOA_GIAP_60[0];
}

// ---------------- Lịch âm thiên văn (Hồ Ngọc Đức, GMT+7) ----------------
var LV_PI = Math.PI;
function lvINT(d) { return Math.floor(d); }
function jdFromDate(dd, mm, yy) {
  var a = lvINT((14 - mm) / 12);
  var y = yy + 4800 - a;
  var m = mm + 12 * a - 3;
  var jd = dd + lvINT((153 * m + 2) / 5) + 365 * y + lvINT(y / 4) - lvINT(y / 100) + lvINT(y / 400) - 32045;
  if (jd < 2299161) jd = dd + lvINT((153 * m + 2) / 5) + 365 * y + lvINT(y / 4) - 32083;
  return jd;
}
function jdToDate(jd) {
  var a, b, c;
  if (jd > 2299160) { a = jd + 32044; b = lvINT((4 * a + 3) / 146097); c = a - lvINT((b * 146097) / 4); }
  else { b = 0; c = jd + 32082; }
  var d = lvINT((4 * c + 3) / 1461);
  var e = c - lvINT((1461 * d) / 4);
  var m = lvINT((5 * e + 2) / 153);
  var day = e - lvINT((153 * m + 2) / 5) + 1;
  var month = m + 3 - 12 * lvINT(m / 10);
  var year = b * 100 + d - 4800 + lvINT(m / 10);
  return { day: day, month: month, year: year };
}
function getNewMoonDay(k, timeZone) {
  var T = k / 1236.85;
  var T2 = T * T;
  var T3 = T2 * T;
  var dr = LV_PI / 180;
  var Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  Jd1 = Jd1 + 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
  var M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  var Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  var F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  var C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
  C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
  C1 = C1 - 0.0004 * Math.sin(dr * 3 * Mpr);
  C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
  C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
  C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
  C1 = C1 + 0.0010 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
  var deltat;
  if (T < -11) deltat = 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3;
  else deltat = -0.000278 + 0.000265 * T + 0.000262 * T2;
  var JdNew = Jd1 + C1 - deltat;
  return lvINT(JdNew + 0.5 + timeZone / 24);
}
function getSunLongitudeRaw(jdn, timeZone) {
  var T = (jdn - 2451545.5 - timeZone / 24) / 36525;
  var T2 = T * T;
  var dr = LV_PI / 180;
  var M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  var L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  var DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
  DL = DL + (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.00029 * Math.sin(dr * 3 * M);
  var L = (L0 + DL) * dr;
  L = L - LV_PI * 2 * lvINT(L / (LV_PI * 2));
  return L;
}
function getSunLongitude(jdn, timeZone) {
  return lvINT((getSunLongitudeRaw(jdn, timeZone) / LV_PI) * 6);
}
function getLunarMonth11(yy, timeZone) {
  var off = jdFromDate(31, 12, yy) - 2415021;
  var k = lvINT(off / 29.530588853);
  var nm = getNewMoonDay(k, timeZone);
  var sunLong = getSunLongitude(nm, timeZone);
  if (sunLong >= 9) nm = getNewMoonDay(k - 1, timeZone);
  return nm;
}
function getLeapMonthOffset(a11, timeZone) {
  var k = lvINT((a11 - 2415021.076998695) / 29.530588853 + 0.5);
  var last = 0;
  var i = 1;
  var arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
  do {
    last = arc;
    i++;
    arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
  } while (arc !== last && i < 14);
  return i - 1;
}
function convertSolar2Lunar(dd, mm, yy, timeZone) {
  timeZone = timeZone == null ? 7 : timeZone;
  var dayNumber = jdFromDate(dd, mm, yy);
  var k = lvINT((dayNumber - 2415021.076998695) / 29.530588853);
  var monthStart = getNewMoonDay(k + 1, timeZone);
  if (monthStart > dayNumber) monthStart = getNewMoonDay(k, timeZone);
  var a11 = getLunarMonth11(yy, timeZone);
  var b11 = a11;
  var lunarYear;
  if (a11 >= monthStart) { lunarYear = yy; a11 = getLunarMonth11(yy - 1, timeZone); }
  else { lunarYear = yy + 1; b11 = getLunarMonth11(yy + 1, timeZone); }
  var lunarDay = dayNumber - monthStart + 1;
  var diff = lvINT((monthStart - a11) / 29);
  var lunarLeap = 0;
  var lunarMonth = diff + 11;
  if (b11 - a11 > 365) {
    var leapMonthDiff = getLeapMonthOffset(a11, timeZone);
    if (diff >= leapMonthDiff) {
      lunarMonth = diff + 10;
      if (diff === leapMonthDiff) lunarLeap = 1;
    }
  }
  if (lunarMonth > 12) lunarMonth -= 12;
  if (lunarMonth >= 11 && diff < 4) lunarYear -= 1;
  return { day: lunarDay, month: lunarMonth, year: lunarYear, leap: lunarLeap === 1, jd: dayNumber };
}
function convertLunar2Solar(lunarDay, lunarMonth, lunarYear, lunarLeap, timeZone) {
  lunarLeap = !!lunarLeap;
  timeZone = timeZone == null ? 7 : timeZone;
  var a11, b11;
  if (lunarMonth < 11) { a11 = getLunarMonth11(lunarYear - 1, timeZone); b11 = getLunarMonth11(lunarYear, timeZone); }
  else { a11 = getLunarMonth11(lunarYear, timeZone); b11 = getLunarMonth11(lunarYear + 1, timeZone); }
  var k = lvINT(0.5 + (a11 - 2415021.076998695) / 29.530588853);
  var off = lunarMonth - 11;
  if (off < 0) off += 12;
  if (b11 - a11 > 365) {
    var leapOff = getLeapMonthOffset(a11, timeZone);
    var leapMonth = leapOff - 2;
    if (leapMonth < 0) leapMonth += 12;
    if (lunarLeap && lunarMonth !== leapMonth) return null;
    else if (lunarLeap || off >= leapOff) off += 1;
  }
  var monthStart = getNewMoonDay(k + off, timeZone);
  return jdToDate(monthStart + lunarDay - 1);
}

// ---------------- Trụ Can Chi ----------------
function getCanChiYear(lunarYear) {
  var canIdx = (((lunarYear + 6) % 10) + 10) % 10;
  var chiIdx = (((lunarYear + 8) % 12) + 12) % 12;
  var hg = getHoaGiap(canIdx, chiIdx);
  return { can: hg.can, chi: hg.chi, canIdx: canIdx, chiIdx: chiIdx, name: hg.name, text: hg.name, napAm: hg.napAm, hanh: hg.hanh, meaning: hg.meaning };
}
function getCanChiMonth(lunarMonth, lunarYear) {
  var yearCan = (((lunarYear + 6) % 10) + 10) % 10;
  var danCan = ((yearCan % 5) * 2 + 2) % 10;
  var canIdx = (danCan + lunarMonth - 1) % 10;
  var chiIdx = (lunarMonth + 1) % 12;
  var hg = getHoaGiap(canIdx, chiIdx);
  return { can: hg.can, chi: hg.chi, canIdx: canIdx, chiIdx: chiIdx, name: hg.name, text: hg.name, napAm: hg.napAm, hanh: hg.hanh };
}
function getCanChiDay(jd) {
  var canIdx = (((jd + 9) % 10) + 10) % 10;
  var chiIdx = (((jd + 1) % 12) + 12) % 12;
  var hg = getHoaGiap(canIdx, chiIdx);
  return { can: hg.can, chi: hg.chi, canIdx: canIdx, chiIdx: chiIdx, name: hg.name, text: hg.name, napAm: hg.napAm, hanh: hg.hanh };
}

// ---------------- Tiết khí, Trực, Hoàng đạo, 28 Tú ----------------
var TIET_KHI = [
  'Xuân Phân', 'Thanh Minh', 'Cốc Vũ', 'Lập Hạ', 'Tiểu Mãn', 'Mang Chủng',
  'Hạ Chí', 'Tiểu Thử', 'Đại Thử', 'Lập Thu', 'Xử Thử', 'Bạch Lộ',
  'Thu Phân', 'Hàn Lộ', 'Sương Giáng', 'Lập Đông', 'Tiểu Tuyết', 'Đại Tuyết',
  'Đông Chí', 'Tiểu Hàn', 'Đại Hàn', 'Lập Xuân', 'Vũ Thủy', 'Kinh Trập'
];
function getTietKhi(jd, timeZone) {
  var lon = getSunLongitudeRaw(jd + 1, timeZone == null ? 7 : timeZone);
  var idx = Math.floor((lon / (2 * LV_PI)) * 24) % 24;
  return TIET_KHI[idx];
}
var TRUC_12 = [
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
  var monthChi = (lunarMonth + 1) % 12;
  var idx = (((dayChiIdx - monthChi) % 12) + 12) % 12;
  return TRUC_12[idx];
}
var THAN_12 = [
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
function getNgayHoangDao(lunarMonth, dayChiIdx) {
  var startChi = (((lunarMonth - 1) % 6) * 2) % 12;
  var offset = (((dayChiIdx - startChi) % 12) + 12) % 12;
  return THAN_12[offset];
}
var GIO_HD_TABLE = [
  [0, 1, 3, 6, 8, 9],
  [2, 3, 5, 8, 10, 11],
  [0, 1, 4, 5, 7, 10],
  [0, 2, 3, 6, 7, 9],
  [2, 4, 5, 8, 9, 11],
  [1, 4, 6, 7, 10, 11],
];
function getGioHoangDao(dayChiIdx) {
  var hdSet = {};
  GIO_HD_TABLE[((dayChiIdx % 6) + 6) % 6].forEach(function (i) { hdSet[i] = true; });
  return CANH_GIO.map(function (g) {
    return { idx: g.idx, chi: g.chi, range: g.range, label: g.label, isHoangDao: !!hdSet[g.idx] };
  });
}
var TU_28 = [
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
  var idx = (((jd + 11) % 28) + 28) % 28;
  return TU_28[idx];
}

// ---------------- Ngũ hành ----------------
var SINH_MAP = { Kim: 'Thủy', Thủy: 'Mộc', Mộc: 'Hỏa', Hỏa: 'Thổ', Thổ: 'Kim' };
var KHAC_MAP = { Kim: 'Mộc', Mộc: 'Thổ', Thổ: 'Thủy', Thủy: 'Hỏa', Hỏa: 'Kim' };
function getNguHanhRelation(hanhA, hanhB) {
  if (hanhA === hanhB) return { type: 'hoa', label: 'Tương Hòa (Bình hòa)', score: 4 };
  if (SINH_MAP[hanhA] === hanhB) return { type: 'sinh_xuat', label: hanhA + ' sinh ' + hanhB + ' (Tương sinh)', score: 6 };
  if (SINH_MAP[hanhB] === hanhA) return { type: 'sinh_nhap', label: hanhB + ' sinh ' + hanhA + ' (Được tương sinh)', score: 8 };
  if (KHAC_MAP[hanhA] === hanhB) return { type: 'khac_xuat', label: hanhA + ' khắc ' + hanhB + ' (Khắc nhẹ)', score: -3 };
  return { type: 'khac_nhap', label: hanhB + ' khắc ' + hanhA + ' (Tương khắc)', score: -7 };
}

// ---------------- Tóm tắt đầy đủ một ngày ----------------
function getFullDayInfoLV(dd, mm, yy) {
  var lunar = convertSolar2Lunar(dd, mm, yy, 7);
  var yearCC = getCanChiYear(lunar.year);
  var monthCC = getCanChiMonth(lunar.month, lunar.year);
  var dayCC = getCanChiDay(lunar.jd);
  var truc = getTruc(lunar.month, dayCC.chiIdx);
  var hoangDao = getNgayHoangDao(lunar.month, dayCC.chiIdx);
  var gioHoangDao = getGioHoangDao(dayCC.chiIdx);
  var tu = getNhiThapBatTu(lunar.jd);
  var tietKhi = getTietKhi(lunar.jd, 7);
  var dateObj = new Date(yy, mm - 1, dd);
  var tamNuongDays = [3, 7, 13, 18, 22, 27];
  var nguyetKyDays = [5, 14, 23];
  var satChuChiByMonth = [5, 0, 7, 3, 8, 10, 1, 11, 6, 9, 2, 4];
  return {
    solar: { day: dd, month: mm, year: yy, weekday: dateObj.getDay() },
    lunar: lunar, jd: lunar.jd, yearCC: yearCC, monthCC: monthCC, dayCC: dayCC,
    truc: truc, hoangDao: hoangDao, gioHoangDao: gioHoangDao, tu: tu, tietKhi: tietKhi,
    taboos: {
      isTamNuong: tamNuongDays.indexOf(lunar.day) !== -1,
      isNguyetKy: nguyetKyDays.indexOf(lunar.day) !== -1,
      isSatChu: dayCC.chiIdx === satChuChiByMonth[(lunar.month - 1) % 12],
    },
  };
}

// ============================================================================
// 1) PHONG THỦY NHÀ Ở — Bát trạch (cung phi), Kim Lâu, Hoang Ốc, Tam Tai,
//    tuổi xông nhà. Quy tắc dân gian truyền thống, chỉ mang tính tham khảo.
// ============================================================================
var CUNG_NAMES = { 1: 'Khảm', 2: 'Khôn', 3: 'Chấn', 4: 'Tốn', 6: 'Càn', 7: 'Đoài', 8: 'Cấn', 9: 'Ly' };
var DONG_TU = { 1: true, 3: true, 4: true, 9: true };
// Cung số 5: nam quy về Cấn (2), nữ quy về Khôn (8) — cùng công thức với app chính.
function getCungPhi(year, gender) {
  var sum = String(year).split('').reduce(function (acc, ch) { return acc + Number(ch); }, 0);
  while (sum > 9) {
    sum = String(sum).split('').reduce(function (acc, ch) { return acc + Number(ch); }, 0);
  }
  var k;
  if (gender === 'nam') { k = (11 - sum) % 9; if (k === 0) k = 9; if (k === 5) k = 2; }
  else { k = (sum + 4) % 9; if (k === 0) k = 9; if (k === 5) k = 8; }
  return { code: k, name: CUNG_NAMES[k], group: DONG_TU[k] ? 'Đông Tứ Mệnh' : 'Tây Tứ Mệnh' };
}
// Bảng Bát trạch chuẩn: 4 hướng tốt + 4 hướng xấu cho từng cung.
var BAT_TRACH = {
  1: { good: [['Sinh Khí', 'Đông Nam'], ['Thiên Y', 'Đông'], ['Diên Niên', 'Nam'], ['Phục Vị', 'Bắc']],
       bad: [['Tuyệt Mệnh', 'Tây Nam'], ['Ngũ Quỷ', 'Đông Bắc'], ['Lục Sát', 'Tây Bắc'], ['Họa Hại', 'Tây']] },
  9: { good: [['Sinh Khí', 'Đông'], ['Thiên Y', 'Đông Nam'], ['Diên Niên', 'Bắc'], ['Phục Vị', 'Nam']],
       bad: [['Tuyệt Mệnh', 'Tây Bắc'], ['Ngũ Quỷ', 'Tây'], ['Lục Sát', 'Đông Bắc'], ['Họa Hại', 'Tây Nam']] },
  3: { good: [['Sinh Khí', 'Nam'], ['Thiên Y', 'Bắc'], ['Diên Niên', 'Đông Nam'], ['Phục Vị', 'Đông']],
       bad: [['Tuyệt Mệnh', 'Tây'], ['Ngũ Quỷ', 'Tây Bắc'], ['Lục Sát', 'Tây Nam'], ['Họa Hại', 'Đông Bắc']] },
  4: { good: [['Sinh Khí', 'Bắc'], ['Thiên Y', 'Nam'], ['Diên Niên', 'Đông'], ['Phục Vị', 'Đông Nam']],
       bad: [['Tuyệt Mệnh', 'Đông Bắc'], ['Ngũ Quỷ', 'Tây Nam'], ['Lục Sát', 'Tây'], ['Họa Hại', 'Tây Bắc']] },
  6: { good: [['Sinh Khí', 'Tây'], ['Thiên Y', 'Đông Bắc'], ['Diên Niên', 'Tây Nam'], ['Phục Vị', 'Tây Bắc']],
       bad: [['Tuyệt Mệnh', 'Nam'], ['Ngũ Quỷ', 'Đông'], ['Lục Sát', 'Bắc'], ['Họa Hại', 'Đông Nam']] },
  2: { good: [['Sinh Khí', 'Đông Bắc'], ['Thiên Y', 'Tây'], ['Diên Niên', 'Tây Bắc'], ['Phục Vị', 'Tây Nam']],
       bad: [['Tuyệt Mệnh', 'Bắc'], ['Ngũ Quỷ', 'Đông Nam'], ['Lục Sát', 'Nam'], ['Họa Hại', 'Đông']] },
  8: { good: [['Sinh Khí', 'Tây Nam'], ['Thiên Y', 'Tây Bắc'], ['Diên Niên', 'Tây'], ['Phục Vị', 'Đông Bắc']],
       bad: [['Tuyệt Mệnh', 'Đông Nam'], ['Ngũ Quỷ', 'Bắc'], ['Lục Sát', 'Đông'], ['Họa Hại', 'Nam']] },
  7: { good: [['Sinh Khí', 'Tây Bắc'], ['Thiên Y', 'Tây Nam'], ['Diên Niên', 'Đông Bắc'], ['Phục Vị', 'Tây']],
       bad: [['Tuyệt Mệnh', 'Đông'], ['Ngũ Quỷ', 'Nam'], ['Lục Sát', 'Đông Nam'], ['Họa Hại', 'Bắc']] },
};
var BAT_TRACH_MEANING = {
  'Sinh Khí': 'Hướng vượng khí nhất — tốt cho tài lộc, công danh, sức khỏe, nên đặt cửa chính, bàn làm việc.',
  'Thiên Y': 'Hướng sức khỏe — tốt cho giường ngủ, phòng bếp, giúp gia đạo an khang.',
  'Diên Niên': 'Hướng hòa hợp — tốt cho tình duyên, gia đạo êm ấm, nên đặt phòng ngủ vợ chồng.',
  'Phục Vị': 'Hướng bình an — tốt cho bàn thờ, phòng học, giúp tinh thần vững vàng.',
  'Tuyệt Mệnh': 'Hướng xấu nhất — tránh đặt cửa chính, giường ngủ, bàn thờ.',
  'Ngũ Quỷ': 'Hướng thị phi, tranh chấp — tránh đặt bếp, phòng ngủ.',
  'Lục Sát': 'Hướng kiện tụng, hao tài — tránh mở cửa, đặt két.',
  'Họa Hại': 'Hướng tai họa nhỏ, bất hòa — tránh hướng nhà, hướng bàn làm việc.',
};
function tuoiAm(birthLunarYear, targetLunarYear) {
  return targetLunarYear - birthLunarYear + 1;
}
function kimLauInfo(tuoi) {
  var r = ((tuoi % 9) + 9) % 9;
  var map = {
    1: { name: 'Kim Lâu Thân', desc: 'Dân gian kiêng làm nhà vì bất lợi cho chính bản thân gia chủ.' },
    3: { name: 'Kim Lâu Thê', desc: 'Dân gian kiêng vì bất lợi cho người vợ/người bạn đời.' },
    6: { name: 'Kim Lâu Tử', desc: 'Dân gian kiêng vì bất lợi cho con cái.' },
    8: { name: 'Kim Lâu Súc', desc: 'Dân gian kiêng vì bất lợi cho vật nuôi, của cải trong nhà.' },
  };
  if (map[r]) return { pham: true, name: map[r].name, desc: map[r].desc };
  return { pham: false, name: 'Kim Lâu', desc: 'Tuổi âm ' + tuoi + ' không rơi vào các năm Kim Lâu (1, 3, 6, 8 khi chia cho 9).' };
}
function hoangOcInfo(tuoi) {
  var r = ((tuoi % 6) + 6) % 6;
  var map = {
    1: { name: 'Nhất Cát', good: true, desc: 'Làm nhà tốt, gia đạo hanh thông.' },
    2: { name: 'Nhị Nghi', good: true, desc: 'Làm nhà tốt, có lợi cho gia đình.' },
    3: { name: 'Tam Địa Sát', good: false, desc: 'Phạm Hoang Ốc xấu, dân gian kiêng làm nhà.' },
    4: { name: 'Tứ Tấn Tài', good: true, desc: 'Làm nhà tốt, đón tài lộc.' },
    5: { name: 'Ngũ Thọ Tử', good: false, desc: 'Phạm Hoang Ốc xấu, dân gian kiêng làm nhà.' },
    0: { name: 'Lục Hoang Ốc', good: false, desc: 'Phạm Hoang Ốc xấu, dân gian kiêng làm nhà.' },
  };
  var m = map[r];
  return { pham: !m.good, name: m.name, good: m.good, desc: m.desc };
}
// Tam Tai theo nhóm Địa Chi tuổi: Dần–Ngọ–Tuất, Thân–Tý–Thìn, Tỵ–Dậu–Sửu, Hợi–Mão–Mùi.
var TAM_TAI_GROUPS = [
  { born: [2, 6, 10], bad: [8, 9, 10] },
  { born: [8, 0, 4], bad: [2, 3, 4] },
  { born: [5, 9, 1], bad: [11, 0, 1] },
  { born: [11, 3, 7], bad: [5, 6, 7] },
];
function tamTaiInfo(birthChiIdx, targetChiIdx) {
  for (var i = 0; i < TAM_TAI_GROUPS.length; i++) {
    if (TAM_TAI_GROUPS[i].born.indexOf(birthChiIdx) !== -1) {
      var bad = TAM_TAI_GROUPS[i].bad;
      var pos = bad.indexOf(targetChiIdx);
      if (pos !== -1) {
        return { pham: true, name: 'Tam Tai (' + ['năm đầu', 'năm giữa', 'năm cuối'][pos] + ')',
          desc: 'Tuổi ' + DIA_CHI[birthChiIdx] + ' gặp năm ' + DIA_CHI[targetChiIdx] + ' là năm Tam Tai — dân gian kiêng làm việc lớn, nên cẩn trọng.' };
      }
      return { pham: false, name: 'Tam Tai',
        desc: 'Tuổi ' + DIA_CHI[birthChiIdx] + ' chỉ phạm Tam Tai vào các năm ' + bad.map(function (c) { return DIA_CHI[c]; }).join(', ') + '.' };
    }
  }
  return { pham: false, name: 'Tam Tai', desc: '' };
}
// Nhóm quan hệ Địa Chi dùng chung cho xem tuổi & xông nhà.
var TAM_HOP_GROUPS = [[2, 6, 10], [11, 3, 7], [8, 0, 4], [5, 9, 1]];
var TU_HANH_XUNG_GROUPS = [[2, 8, 5, 11], [0, 6, 3, 9], [4, 10, 1, 7]];
var LUC_HAI = [[0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10]];
function chiRelation(a, b) {
  if (a === b) return { kind: 'dong', label: 'Đồng tuổi', score: 2 };
  if ((a + b) % 12 === 1) return { kind: 'luchop', label: 'Lục Hợp', score: 3 };
  for (var i = 0; i < TAM_HOP_GROUPS.length; i++) {
    if (TAM_HOP_GROUPS[i].indexOf(a) !== -1 && TAM_HOP_GROUPS[i].indexOf(b) !== -1) {
      return { kind: 'tamhop', label: 'Tam Hợp', score: 3 };
    }
  }
  if (Math.abs(a - b) === 6) return { kind: 'xung', label: 'Lục Xung', score: -3 };
  var lo = Math.min(a, b), hi = Math.max(a, b);
  for (var j = 0; j < LUC_HAI.length; j++) {
    if (LUC_HAI[j][0] === lo && LUC_HAI[j][1] === hi) return { kind: 'hai', label: 'Lục Hại', score: -2 };
  }
  for (var k = 0; k < TU_HANH_XUNG_GROUPS.length; k++) {
    if (TU_HANH_XUNG_GROUPS[k].indexOf(a) !== -1 && TU_HANH_XUNG_GROUPS[k].indexOf(b) !== -1) {
      return { kind: 'tuxung', label: 'Tứ Hành Xung', score: -2 };
    }
  }
  return { kind: 'binh', label: 'Bình hòa', score: 0 };
}
function xonNhaList(targetLunarYear) {
  var ycc = getCanChiYear(targetLunarYear);
  var list = [];
  for (var chi = 0; chi < 12; chi++) {
    var rel = chiRelation(chi, ycc.chiIdx);
    var good = rel.kind === 'tamhop' || rel.kind === 'luchop';
    var bad = rel.kind === 'xung' || rel.kind === 'hai' || rel.kind === 'tuxung';
    list.push({
      chi: chi, chiName: DIA_CHI[chi], giap: CON_GIAP[chi],
      rel: rel, good: good, bad: bad,
      note: good ? 'Tuổi ' + DIA_CHI[chi] + ' ' + rel.label + ' với năm ' + ycc.text + ' — hợp xông nhà.'
        : bad ? 'Tuổi ' + DIA_CHI[chi] + ' ' + rel.label + ' với năm ' + ycc.text + ' — nên tránh xông nhà.'
        : 'Tuổi ' + DIA_CHI[chi] + ' bình hòa với năm ' + ycc.text + ' — xông nhà được, không quá vượng.',
    });
  }
  return { yearCC: ycc, list: list };
}

// ============================================================================
// 2) XEM TUỔI VỢ CHỒNG + NGÀY SINH CON
// Chấm theo cùng thang với mục Tương Hợp Đôi của app: Địa Chi 30 + Ngũ Hành 30
// + Thiên Can 20 + Cung Phi 20 = tối đa 100.
// ============================================================================
function evaluateCanLV(c1, c2) {
  var diff = Math.abs(c1 - c2);
  if (diff === 5) return { label: 'Thiên Can Ngũ Hợp (' + THIEN_CAN[c1] + ' – ' + THIEN_CAN[c2] + ')', score: 20, kind: 'pos', isHop: true };
  if (c1 === c2) return { label: 'Đồng Thiên Can (' + THIEN_CAN[c1] + ')', score: 15, kind: 'pos', isHop: false };
  if (c1 % 2 === c2 % 2 && (diff === 6 || diff === 4)) {
    return { label: 'Thiên Can tương khắc nhẹ (' + THIEN_CAN[c1] + ' – ' + THIEN_CAN[c2] + ')', score: 9, kind: 'neg', isHop: false };
  }
  return { label: 'Thiên Can bình hòa (' + THIEN_CAN[c1] + ' – ' + THIEN_CAN[c2] + ')', score: 14, kind: 'neu', isHop: false };
}
function evaluateChiLV(z1, z2) {
  if (z1 === z2) return { label: 'Đồng tuổi ' + DIA_CHI[z1] + ' (Dễ đồng cảm nếp sống)', score: 22, kind: 'pos', rel: 'dong' };
  if ((z1 + z2) % 12 === 1) return { label: 'Địa Chi Lục Hợp (' + DIA_CHI[z1] + ' – ' + DIA_CHI[z2] + ')', score: 30, kind: 'pos', rel: 'luchop' };
  if (((z1 - z2) % 4 + 4) % 4 === 0) return { label: 'Địa Chi Tam Hợp (' + DIA_CHI[z1] + ' – ' + DIA_CHI[z2] + ')', score: 28, kind: 'pos', rel: 'tamhop' };
  if (Math.abs(z1 - z2) === 6) return { label: 'Địa Chi Lục Xung (' + DIA_CHI[z1] + ' – ' + DIA_CHI[z2] + ')', score: 11, kind: 'neg', rel: 'xung' };
  var a = Math.min(z1, z2), b = Math.max(z1, z2);
  for (var i = 0; i < LUC_HAI.length; i++) {
    if (LUC_HAI[i][0] === a && LUC_HAI[i][1] === b) {
      return { label: 'Địa Chi Lục Hại (' + DIA_CHI[z1] + ' – ' + DIA_CHI[z2] + ')', score: 14, kind: 'neg', rel: 'hai' };
    }
  }
  return { label: 'Địa Chi bình hòa (' + DIA_CHI[z1] + ' – ' + DIA_CHI[z2] + ')', score: 21, kind: 'neu', rel: 'binh' };
}
var BRIDGE_ELEMENT = {
  'Kim-Mộc': 'Thủy', 'Mộc-Kim': 'Thủy', 'Mộc-Thổ': 'Hỏa', 'Thổ-Mộc': 'Hỏa',
  'Thổ-Thủy': 'Kim', 'Thủy-Thổ': 'Kim', 'Thủy-Hỏa': 'Mộc', 'Hỏa-Thủy': 'Mộc',
  'Hỏa-Kim': 'Thổ', 'Kim-Hỏa': 'Thổ',
};
function resolvePersonLV(birthDateISO, gender) {
  var p = lvParseISODate(birthDateISO);
  var lunarYear;
  var solar = null;
  if (p) {
    solar = p;
    lunarYear = convertSolar2Lunar(p.day, p.month, p.year, 7).year;
  } else {
    lunarYear = new Date().getFullYear();
  }
  var cc = getCanChiYear(lunarYear);
  var cung = getCungPhi(lunarYear, gender || 'nam');
  return { birthDate: birthDateISO, gender: gender || 'nam', solar: solar, lunarYear: lunarYear, cc: cc, cung: cung };
}
function evaluateCoupleLV(p1, p2) {
  var chiRes = evaluateChiLV(p1.cc.chiIdx, p2.cc.chiIdx);
  var canRes = evaluateCanLV(p1.cc.canIdx, p2.cc.canIdx);
  var nhRel = getNguHanhRelation(p1.cc.hanh, p2.cc.hanh);
  var nhScore = 20, nhKind = 'neu';
  if (nhRel.type === 'sinh_nhap' || nhRel.type === 'sinh_xuat') { nhScore = 30; nhKind = 'pos'; }
  else if (nhRel.type === 'hoa') { nhScore = 24; nhKind = 'pos'; }
  else { nhScore = 13; nhKind = 'neg'; }
  var sameGroup = p1.cung.group === p2.cung.group;
  var cungScore = sameGroup ? 20 : 11;
  var cungLabel = sameGroup
    ? 'Cùng nhóm ' + p1.cung.group + ' (' + p1.cung.name + ' – ' + p2.cung.name + ')'
    : 'Khác nhóm trạch (' + p1.cung.name + ' ' + p1.cung.group + ' – ' + p2.cung.name + ' ' + p2.cung.group + ')';
  var totalScore = Math.min(100, chiRes.score + canRes.score + nhScore + cungScore);
  var luckyHanh = BRIDGE_ELEMENT[p1.cc.hanh + '-' + p2.cc.hanh] || SINH_MAP[p1.cc.hanh];
  var level, summary;
  if (totalScore >= 80) {
    level = 'Tương hợp cao · Duyên hài hòa';
    summary = 'Hai tuổi ' + p1.cc.text + ' và ' + p2.cc.text + ' có nhiều điểm cộng hưởng đẹp về Can Chi lẫn Ngũ hành nạp âm — nền tảng rất thuận lợi để cùng nhau đi đường dài.';
  } else if (totalScore >= 62) {
    level = 'Hài hòa · Bổ trợ tốt cho nhau';
    summary = 'Hai tuổi ' + p1.cc.text + ' và ' + p2.cc.text + ' có sự cân bằng dễ chịu giữa điểm đồng điệu và nét khác biệt thú vị — càng chia sẻ thẳng thắn, hai người càng hiểu và gắn kết sâu hơn.';
  } else {
    level = 'Khác biệt thú vị · Cần thêm sự lắng nghe';
    summary = 'Theo bảng Can Chi – Ngũ hành truyền thống, ' + p1.cc.text + ' và ' + p2.cc.text + ' mang hai cá tính khá rõ nét. Trong tình cảm thực tế, sự tôn trọng, kiên nhẫn và đồng hành mỗi ngày luôn quan trọng hơn con số tuổi tác.';
  }
  return {
    p1: p1, p2: p2, totalScore: totalScore, level: level, summary: summary, luckyHanh: luckyHanh,
    breakdown: [
      { criterion: '12 Con Giáp (Địa Chi)', detail: chiRes.label, score: chiRes.score, max: 30, kind: chiRes.kind },
      { criterion: 'Ngũ Hành Nạp Âm', detail: p1.cc.napAm + ' (' + p1.cc.hanh + ') & ' + p2.cc.napAm + ' (' + p2.cc.hanh + ') · ' + nhRel.label, score: nhScore, max: 30, kind: nhKind },
      { criterion: 'Thiên Can', detail: canRes.label, score: canRes.score, max: 20, kind: canRes.kind },
      { criterion: 'Cung Phi Bát Trạch', detail: cungLabel, score: cungScore, max: 20, kind: sameGroup ? 'pos' : 'neu' },
    ],
  };
}
// Chấm năm sinh con: Địa Chi con hợp bố/mẹ (Tam Hợp/Lục Hợp tốt, Xung/Hại xấu),
// mệnh con tương sinh với mệnh bố/mẹ thì tốt, tương khắc thì cần lưu ý.
function scoreChildYearLV(childLunarYear, father, mother) {
  var cc = getCanChiYear(childLunarYear);
  var notes = [];
  var score = 50;
  [father, mother].forEach(function (par, idx) {
    var who = idx === 0 ? 'bố' : 'mẹ';
    var rel = chiRelation(cc.chiIdx, par.cc.chiIdx);
    if (rel.kind === 'tamhop' || rel.kind === 'luchop') {
      score += 14;
      notes.push({ kind: 'pos', text: 'Địa Chi con (' + cc.chi + ') ' + rel.label + ' với tuổi ' + who + ' (' + par.cc.chi + ') — rất hợp.' });
    } else if (rel.kind === 'xung' || rel.kind === 'hai' || rel.kind === 'tuxung') {
      score -= 12;
      notes.push({ kind: 'neg', text: 'Địa Chi con (' + cc.chi + ') ' + rel.label + ' với tuổi ' + who + ' (' + par.cc.chi + ') — nên lưu ý.' });
    } else if (rel.kind === 'dong') {
      score += 6;
      notes.push({ kind: 'pos', text: 'Con cùng tuổi ' + cc.chi + ' với ' + who + ' — dễ đồng điệu.' });
    }
    var nh = getNguHanhRelation(cc.hanh, par.cc.hanh);
    if (nh.type === 'sinh_nhap') { score += 10; notes.push({ kind: 'pos', text: 'Mệnh con (' + cc.napAm + ' · ' + cc.hanh + ') được mệnh ' + who + ' (' + par.cc.hanh + ') tương sinh — tốt.' }); }
    else if (nh.type === 'sinh_xuat') { score += 8; notes.push({ kind: 'pos', text: 'Mệnh con (' + cc.hanh + ') tương sinh mệnh ' + who + ' (' + par.cc.hanh + ') — tốt.' }); }
    else if (nh.type === 'hoa') { score += 4; notes.push({ kind: 'neu', text: 'Mệnh con và mệnh ' + who + ' cùng hành ' + cc.hanh + ' — bình hòa.' }); }
    else { score -= 8; notes.push({ kind: 'neg', text: 'Mệnh con (' + cc.hanh + ') ' + nh.label.toLowerCase() + ' với mệnh ' + who + ' (' + par.cc.hanh + ') — nên lưu ý.' }); }
  });
  score = Math.max(0, Math.min(100, score));
  var verdict = score >= 78 ? 'Rất hợp' : score >= 62 ? 'Hợp' : score >= 45 ? 'Trung bình' : 'Cần cân nhắc';
  return { year: childLunarYear, cc: cc, score: score, verdict: verdict, notes: notes };
}
function findChildYearsLV(father, mother, fromYear, count) {
  var out = [];
  for (var y = fromYear; y < fromYear + count; y++) out.push(scoreChildYearLV(y, father, mother));
  out.sort(function (a, b) { return b.score - a.score; });
  return out;
}

// ============================================================================
// 3) GIỜ XUẤT HÀNH LÝ THUẦN PHONG + CHI TIẾT NGÀY
// Quy tắc dân gian: giờ Tý (23:00–01:00) lấy cung theo ngày âm — ngày 1, 7, 13,
// 19, 25 bắt đầu từ Đại An; rồi đi lần lượt qua 12 canh giờ theo vòng 6 cung.
// ============================================================================
var LTP_CUNG = [
  { name: 'Đại An', good: true, short: 'Đại An — đại cát', desc: 'Mọi việc thuận lợi, bình an, cầu tài gặp may, xuất hành tốt.' },
  { name: 'Lưu Liên', good: false, short: 'Lưu Liên — trì trệ', desc: 'Việc khó thành, dễ trì hoãn, nên hoãn việc lớn, tránh đi xa gấp.' },
  { name: 'Tốc Hỷ', good: true, short: 'Tốc Hỷ — tin vui nhanh', desc: 'Tin vui đến nhanh, hợp cầu tài, gặp gỡ, hẹn hò, mở lời.' },
  { name: 'Xích Khẩu', good: false, short: 'Xích Khẩu — thị phi', desc: 'Dễ tranh cãi, thị phi, tránh ký kết, tránh nói việc quan trọng.' },
  { name: 'Tiểu Cát', good: true, short: 'Tiểu Cát — cát lành nhỏ', desc: 'Việc nhỏ thuận lợi, có quý nhân giúp, hợp buôn bán nhỏ, đi gần.' },
  { name: 'Không Vong', good: false, short: 'Không Vong — việc khó thành', desc: 'Việc dễ hỏng, hao tài, nên tránh khởi sự, cầu tài, kiện tụng.' },
];
function ltpHoursForDay(lunarDay) {
  var start = ((lunarDay - 1) % 6 + 6) % 6;
  return CANH_GIO.map(function (g, i) {
    var cung = LTP_CUNG[(start + i) % 6];
    return { idx: g.idx, chi: g.chi, range: g.range, label: g.label, cung: cung };
  });
}
// Hỷ thần & Tài thần theo Thiên Can ngày (bảng dân gian thường dùng).
var HY_THAN = { 'Giáp': 'Đông Bắc', 'Ất': 'Tây Bắc', 'Bính': 'Tây Nam', 'Đinh': 'Nam', 'Mậu': 'Đông Nam', 'Kỷ': 'Đông Bắc', 'Canh': 'Tây Bắc', 'Tân': 'Tây Nam', 'Nhâm': 'Nam', 'Quý': 'Đông Nam' };
var TAI_THAN = { 'Giáp': 'Đông Bắc', 'Ất': 'Đông', 'Bính': 'Nam', 'Đinh': 'Đông Nam', 'Mậu': 'Bắc', 'Kỷ': 'Nam', 'Canh': 'Tây Nam', 'Tân': 'Tây', 'Nhâm': 'Tây Bắc', 'Quý': 'Bắc' };
// Phương của 12 Địa Chi (dùng cho hướng Thái Tuế của năm).
var CHI_DIRECTION = {
  'Tý': 'Bắc', 'Sửu': 'Đông Bắc', 'Dần': 'Đông Bắc', 'Mão': 'Đông', 'Thìn': 'Đông Nam', 'Tỵ': 'Đông Nam',
  'Ngọ': 'Nam', 'Mùi': 'Tây Nam', 'Thân': 'Tây Nam', 'Dậu': 'Tây', 'Tuất': 'Tây Bắc', 'Hợi': 'Tây Bắc',
};
function dayDetailLV(dd, mm, yy) {
  var info = getFullDayInfoLV(dd, mm, yy);
  var ltp = ltpHoursForDay(info.lunar.day);
  var hy = HY_THAN[info.dayCC.can] || '—';
  var tai = TAI_THAN[info.dayCC.can] || '—';
  var thaiTueDir = CHI_DIRECTION[info.yearCC.chi] || '—';
  return {
    info: info, ltp: ltp, hyThan: hy, taiThan: tai, thaiTueDir: thaiTueDir,
    avoidNote: 'Thái Tuế năm ' + info.yearCC.text + ' ở phương ' + thaiTueDir + ' — dân gian kiêng động thổ, đào xới hướng này trong năm.',
  };
}

// ============================================================================
// 4) TIỆN ÍCH — Đếm ngược Tết & ngày lễ, đổi dương–âm, khoảng cách & cộng trừ
// ============================================================================
function nextOccurrenceLV(lunarDay, lunarMonth, fromSolar) {
  // Ngày lễ âm: tìm lần xuất hiện tiếp theo (kể cả hôm nay), trả về ngày dương.
  var y = fromSolar.year;
  for (var k = 0; k < 3; k++) {
    var s = convertLunar2Solar(lunarDay, lunarMonth, y + k, false, 7);
    if (!s) continue;
    var diff = lvDaysBetween(fromSolar, s);
    if (diff >= 0) return { solar: s, daysLeft: diff, lunarYear: y + k };
  }
  return null;
}
function nextSolarOccurrenceLV(day, month, fromSolar) {
  var y = fromSolar.year;
  for (var k = 0; k < 2; k++) {
    var s = { day: day, month: month, year: y + k };
    var diff = lvDaysBetween(fromSolar, s);
    if (diff >= 0) return { solar: s, daysLeft: diff };
  }
  return null;
}
function holidayCountdownsLV(fromSolar) {
  var items = [];
  var tet = nextOccurrenceLV(1, 1, fromSolar);
  if (tet) items.push({ name: 'Tết Nguyên Đán', kind: 'lunar', lunarText: 'Mùng 1 tháng Giêng', solar: tet.solar, daysLeft: tet.daysLeft, lunarYear: tet.lunarYear });
  var gioTo = nextOccurrenceLV(10, 3, fromSolar);
  if (gioTo) items.push({ name: 'Giỗ Tổ Hùng Vương', kind: 'lunar', lunarText: 'Mùng 10 tháng 3', solar: gioTo.solar, daysLeft: gioTo.daysLeft, lunarYear: gioTo.lunarYear });
  var trungThu = nextOccurrenceLV(15, 8, fromSolar);
  if (trungThu) items.push({ name: 'Tết Trung Thu', kind: 'lunar', lunarText: 'Rằm tháng 8', solar: trungThu.solar, daysLeft: trungThu.daysLeft, lunarYear: trungThu.lunarYear });
  [['Tết Dương Lịch', 1, 1], ['Ngày Giải Phóng Miền Nam', 30, 4], ['Ngày Quốc Tế Lao Động', 1, 5], ['Ngày Quốc Khánh', 2, 9]].forEach(function (h) {
    var o = nextSolarOccurrenceLV(h[1], h[2], fromSolar);
    if (o) items.push({ name: h[0], kind: 'solar', lunarText: '', solar: o.solar, daysLeft: o.daysLeft, lunarYear: null });
  });
  items.sort(function (a, b) { return a.daysLeft - b.daysLeft; });
  return items;
}

// ============================================================================
// GIAO DIỆN — Router riêng (không sửa bundle): các route lv-* chạy qua
// history.pushState + render trực tiếp vào #app-root; nút [data-nav] của mình
// được chặn ở capture phase trước khi bundle kịp điều hướng về home.
// ============================================================================
function lvPageHead(title, sub) {
  return '<div class="page-header-bar"><div><h1 class="page-title">' + lvEscapeHtml(title) + '</h1>' +
    '<p class="page-subtitle">' + lvEscapeHtml(sub) + '</p></div>' +
    '<button class="inline-back-btn" data-nav="home">← Trang chủ</button></div>';
}
function lvDisclaimer() {
  return '<div class="disclaimer-strip">Nội dung chỉ mang tính tham khảo văn hóa dân gian, giải trí — không thay thế tư vấn chuyên môn.</div>';
}
function lvScoreBar(score, max) {
  var pct = Math.max(0, Math.min(100, Math.round((score / max) * 100)));
  var cls = pct >= 80 ? 'lv-bar-good' : pct >= 60 ? 'lv-bar-mid' : 'lv-bar-low';
  return '<div class="lv-bar"><div class="lv-bar-fill ' + cls + '" style="width:' + pct + '%"></div></div>';
}
function lvKindChip(kind) {
  if (kind === 'pos') return '<span class="chip chip-good">Tốt</span>';
  if (kind === 'neg') return '<span class="chip chip-bad">Cần lưu ý</span>';
  return '<span class="chip">Bình hòa</span>';
}

// ---------------- View: Phong Thủy nhà ở ----------------
var lvPhongThuyState = { birthDate: '', gender: 'nam', year: 0 };
function lvPhongThuyResultHTML(st) {
  var p = lvParseISODate(st.birthDate);
  if (!p) return '<p style="margin:0;color:var(--ink-muted);">Nhập ngày sinh dương lịch của gia chủ rồi bấm <strong>Xem phong thủy</strong>.</p>';
  var lunar = convertSolar2Lunar(p.day, p.month, p.year, 7);
  var cc = getCanChiYear(lunar.year);
  var cung = getCungPhi(lunar.year, st.gender);
  var bt = BAT_TRACH[cung.code];
  var targetYear = st.year || lvTodayLocal().year;
  var targetCC = getCanChiYear(targetYear);
  var age = tuoiAm(lunar.year, targetYear);
  var kl = kimLauInfo(age);
  var ho = hoangOcInfo(age);
  var tt = tamTaiInfo(cc.chiIdx, targetCC.chiIdx);
  var badCount = (kl.pham ? 1 : 0) + (ho.pham ? 1 : 0) + (tt.pham ? 1 : 0);
  var verdict = badCount === 0
    ? 'Năm ' + targetYear + ' gia chủ không phạm Kim Lâu, Hoang Ốc hay Tam Tai — theo dân gian là năm đẹp để làm nhà.'
    : 'Năm ' + targetYear + ' gia chủ phạm ' + badCount + '/3 hạn (' + [kl.pham ? 'Kim Lâu' : '', ho.pham ? 'Hoang Ốc' : '', tt.pham ? 'Tam Tai' : ''].filter(Boolean).join(', ') + ') — dân gian khuyên nên cân nhắc mượn tuổi hoặc dời sang năm khác.';
  // Bản đồ 8 hướng: Tây Bắc, Bắc, Đông Bắc / Tây, (giữa), Đông / Tây Nam, Nam, Đông Nam.
  var dirOrder = ['Tây Bắc', 'Bắc', 'Đông Bắc', 'Tây', 'Đông', 'Tây Nam', 'Nam', 'Đông Nam'];
  var dirStar = {};
  bt.good.forEach(function (g) { dirStar[g[1]] = { star: g[0], good: true }; });
  bt.bad.forEach(function (b) { dirStar[b[1]] = { star: b[0], good: false }; });
  var compassCells = dirOrder.map(function (d) {
    var s = dirStar[d];
    var inner = s
      ? '<strong>' + lvEscapeHtml(d) + '</strong><br><span style="font-size:13px;">' + lvEscapeHtml(s.star) + '</span>'
      : '<strong>' + lvEscapeHtml(d) + '</strong><br><span style="font-size:13px;color:var(--ink-muted);">—</span>';
    return '<div class="lv-dir-cell ' + (s ? (s.good ? 'lv-good-bg' : 'lv-bad-bg') : '') + '">' + inner + '</div>';
  });
  var compass = '<div class="lv-dir-grid">' + compassCells.slice(0, 3).join('') +
    compassCells[3] +
    '<div class="lv-dir-cell lv-dir-center"><strong>' + lvEscapeHtml(cung.name) + '</strong><br><span style="font-size:13px;">' + lvEscapeHtml(cung.group) + '</span></div>' +
    compassCells[4] + compassCells.slice(5).join('') + '</div>';
  var goodRows = bt.good.map(function (g) {
    return '<tr><td><strong>' + lvEscapeHtml(g[0]) + '</strong></td><td>' + lvEscapeHtml(g[1]) + '</td><td>' + lvEscapeHtml(BAT_TRACH_MEANING[g[0]] || '') + '</td></tr>';
  }).join('');
  var badRows = bt.bad.map(function (b) {
    return '<tr><td><strong>' + lvEscapeHtml(b[0]) + '</strong></td><td>' + lvEscapeHtml(b[1]) + '</td><td>' + lvEscapeHtml(BAT_TRACH_MEANING[b[0]] || '') + '</td></tr>';
  }).join('');
  var xon = xonNhaList(targetYear);
  var xonBest = xon.list.filter(function (x) { return x.good; });
  var xonRows = xon.list.map(function (x) {
    var badge = x.good ? '<span class="chip chip-good">Hợp xông nhà</span>'
      : x.bad ? '<span class="chip chip-bad">Nên tránh</span>' : '<span class="chip">Bình hòa</span>';
    return '<tr><td><strong>' + lvEscapeHtml(x.giap) + '</strong></td><td>' + lvEscapeHtml(x.rel.label) + '</td><td>' + badge + '</td></tr>';
  }).join('');
  return '' +
    '<div class="card section-gap"><h2 style="font-size:19px;margin:0 0 6px;">Cung mệnh của gia chủ</h2>' +
    '<p style="margin:0 0 6px;">Sinh ngày <strong>' + lvFmtDMY(p.day, p.month, p.year) + '</strong> dương lịch = năm âm lịch <strong>' + cc.text + ' (' + cc.napAm + ' · mệnh ' + cc.hanh + ')</strong>.</p>' +
    '<p style="margin:0;">Cung phi: <strong>' + lvEscapeHtml(cung.name) + ' — ' + lvEscapeHtml(cung.group) + '</strong>. ' +
    (cung.group === 'Đông Tứ Mệnh' ? 'Người Đông tứ mệnh hợp 4 hướng Đông, Đông Nam, Nam, Bắc.' : 'Người Tây tứ mệnh hợp 4 hướng Tây, Tây Bắc, Tây Nam, Đông Bắc.') + '</p></div>' +
    '<div class="card section-gap"><h2 style="font-size:19px;margin:0 0 6px;">Bản đồ 8 hướng theo cung ' + lvEscapeHtml(cung.name) + '</h2>' +
    '<p style="margin:0 0 10px;color:var(--ink-muted);font-size:14px;">Ô xanh là hướng tốt, ô đỏ là hướng xấu — dùng để chọn hướng cửa chính, giường ngủ, bàn thờ, bếp.</p>' +
    compass +
    '<table class="data-table" style="margin-top:12px;"><thead><tr><th>Hướng tốt</th><th>Phương</th><th>Ý nghĩa</th></tr></thead><tbody>' + goodRows + '</tbody></table>' +
    '<table class="data-table" style="margin-top:10px;"><thead><tr><th>Hướng xấu</th><th>Phương</th><th>Ý nghĩa</th></tr></thead><tbody>' + badRows + '</tbody></table></div>' +
    '<div class="card section-gap"><h2 style="font-size:19px;margin:0 0 6px;">Tuổi làm nhà năm ' + targetYear + ' (' + targetCC.text + ')</h2>' +
    '<p style="margin:0 0 6px;">Tuổi âm của gia chủ năm ' + targetYear + ': <strong>' + age + ' tuổi</strong>.</p>' +
    '<table class="data-table"><tbody>' +
    '<tr><td style="width:130px;"><strong>Kim Lâu</strong></td><td>' + (kl.pham ? '<span class="chip chip-bad">Phạm</span> ' : '<span class="chip chip-good">Không phạm</span> ') + lvEscapeHtml(kl.name) + ' — ' + lvEscapeHtml(kl.desc) + '</td></tr>' +
    '<tr><td><strong>Hoang Ốc</strong></td><td>' + (ho.pham ? '<span class="chip chip-bad">Phạm</span> ' : '<span class="chip chip-good">Tốt</span> ') + lvEscapeHtml(ho.name) + ' — ' + lvEscapeHtml(ho.desc) + '</td></tr>' +
    '<tr><td><strong>Tam Tai</strong></td><td>' + (tt.pham ? '<span class="chip chip-bad">Phạm</span> ' : '<span class="chip chip-good">Không phạm</span> ') + lvEscapeHtml(tt.name) + ' — ' + lvEscapeHtml(tt.desc) + '</td></tr>' +
    '</tbody></table><p style="margin:10px 0 0;"><strong>Kết luận:</strong> ' + lvEscapeHtml(verdict) + '</p></div>' +
    '<div class="card section-gap"><h2 style="font-size:19px;margin:0 0 6px;">Tuổi xông nhà năm ' + targetYear + ' (' + targetCC.text + ')</h2>' +
    '<p style="margin:0 0 8px;">Hợp nhất: <strong>' + xonBest.map(function (x) { return x.giap; }).join(', ') + '</strong> (Tam Hợp / Lục Hợp với năm ' + targetCC.text + '). Người xông nhà nên chọn tuổi hợp, mệnh tương sinh với năm, tránh tuổi xung — và nên là người khỏe mạnh, gia đạo êm ấm.</p>' +
    '<table class="data-table"><thead><tr><th>Tuổi xông nhà</th><th>Quan hệ với năm ' + targetYear + '</th><th>Nhận xét</th></tr></thead><tbody>' + xonRows + '</tbody></table></div>';
}
function renderPhongThuy(container) {
  var st = lvPhongThuyState;
  if (!st.year) st.year = lvTodayLocal().year;
  container.innerHTML = lvPageHead('Phong Thủy Nhà Ở · Bát Trạch & Tuổi Làm Nhà', 'Cung mệnh, 8 hướng tốt xấu, Kim Lâu – Hoang Ốc – Tam Tai và tuổi xông nhà.') +
    '<section class="card section-gap"><form id="lv-pt-form">' +
    '<div class="lv-grid-2">' +
    '<div class="field"><label for="lv-pt-birth">Ngày sinh dương lịch của gia chủ</label>' +
    '<input id="lv-pt-birth" type="date" min="1920-01-01" max="2030-12-31" value="' + lvEscapeHtml(st.birthDate) + '" required /></div>' +
    '<div class="field"><label for="lv-pt-gender">Giới tính</label>' +
    '<select id="lv-pt-gender"><option value="nam"' + (st.gender === 'nam' ? ' selected' : '') + '>Nam</option>' +
    '<option value="nu"' + (st.gender === 'nu' ? ' selected' : '') + '>Nữ</option></select></div>' +
    '<div class="field"><label for="lv-pt-year">Năm xem (làm nhà / xông nhà)</label>' +
    '<input id="lv-pt-year" type="number" min="2026" max="2040" value="' + st.year + '" required /></div>' +
    '<div class="field"><label>&nbsp;</label><button class="btn btn-gold" type="submit">Xem phong thủy →</button></div>' +
    '</div></form></section>' +
    '<div id="lv-pt-result">' + lvPhongThuyResultHTML(st) + '</div>' + lvDisclaimer();
  var form = container.querySelector('#lv-pt-form');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    st.birthDate = container.querySelector('#lv-pt-birth').value;
    st.gender = container.querySelector('#lv-pt-gender').value;
    st.year = Number(container.querySelector('#lv-pt-year').value) || lvTodayLocal().year;
    var out = container.querySelector('#lv-pt-result');
    if (out) out.innerHTML = lvPhongThuyResultHTML(st);
  });
}

// ---------------- View: Xem tuổi vợ chồng + ngày sinh con ----------------
var lvXemTuoiState = { d1: '', g1: 'nam', d2: '', g2: 'nu', fromYear: 0 };
function lvCoupleResultHTML(st) {
  var p1 = lvParseISODate(st.d1), p2 = lvParseISODate(st.d2);
  if (!p1 || !p2) return '<p style="margin:0;color:var(--ink-muted);">Nhập ngày sinh dương lịch của hai người rồi bấm <strong>Xem tuổi vợ chồng</strong>.</p>';
  var a = resolvePersonLV(st.d1, st.g1);
  var b = resolvePersonLV(st.d2, st.g2);
  var r = evaluateCoupleLV(a, b);
  var rows = r.breakdown.map(function (x) {
    return '<tr><td><strong>' + lvEscapeHtml(x.criterion) + '</strong></td><td>' + lvEscapeHtml(x.detail) + '</td><td style="white-space:nowrap;">' + x.score + ' / ' + x.max + '</td><td>' + lvKindChip(x.kind) + '</td></tr>';
  }).join('');
  return '<div class="card section-gap"><h2 style="font-size:19px;margin:0 0 6px;">Kết quả: ' + r.totalScore + ' / 100 — ' + lvEscapeHtml(r.level) + '</h2>' +
    lvScoreBar(r.totalScore, 100) +
    '<p style="margin:10px 0 6px;">Người 1: <strong>' + a.cc.text + ' · ' + a.cc.napAm + ' (' + a.cc.hanh + ')</strong> — Cung ' + a.cung.name + ' (' + a.cung.group + ').<br>' +
    'Người 2: <strong>' + b.cc.text + ' · ' + b.cc.napAm + ' (' + b.cc.hanh + ')</strong> — Cung ' + b.cung.name + ' (' + b.cung.group + ').</p>' +
    '<table class="data-table"><thead><tr><th>Tiêu chí</th><th>Chi tiết</th><th>Điểm</th><th>Đánh giá</th></tr></thead><tbody>' + rows + '</tbody></table>' +
    '<p style="margin:10px 0 0;"><strong>Kết luận:</strong> ' + lvEscapeHtml(r.summary) + '</p>' +
    '<p style="margin:6px 0 0;">Hành trung gian hòa hợp cho hai người: <strong>' + lvEscapeHtml(r.luckyHanh) + '</strong> — hợp dùng làm tông màu không gian chung, quà tặng.</p>' +
    '<p style="margin:10px 0 0;"><button class="btn btn-outline btn-sm" data-nav="tuonghop">Xem chi tiết hơn ở mục Tương Hợp Đôi →</button></p></div>';
}
function lvChildResultHTML(st) {
  var p1 = lvParseISODate(st.d1), p2 = lvParseISODate(st.d2);
  if (!p1 || !p2) return '<p style="margin:0;color:var(--ink-muted);">Nhập ngày sinh của bố và mẹ ở mục vợ chồng phía trên trước, rồi bấm <strong>Tìm năm sinh con hợp</strong>.</p>';
  var father = resolvePersonLV(st.d1, st.g1);
  var mother = resolvePersonLV(st.d2, st.g2);
  var fromYear = st.fromYear || (lvTodayLocal().year + 1);
  var list = findChildYearsLV(father, mother, fromYear, 6);
  var rows = list.map(function (c) {
    var notes = c.notes.map(function (n) {
      return '<li>' + (n.kind === 'pos' ? '✓ ' : n.kind === 'neg' ? '△ ' : '· ') + lvEscapeHtml(n.text) + '</li>';
    }).join('');
    return '<tr><td><strong>' + c.year + ' (' + c.cc.text + ')</strong><br><span style="font-size:13px;color:var(--ink-muted);">' + lvEscapeHtml(c.cc.napAm) + ' · mệnh ' + lvEscapeHtml(c.cc.hanh) + '</span></td>' +
      '<td style="white-space:nowrap;"><strong>' + c.score + ' / 100</strong><br>' + lvKindChip(c.score >= 62 ? 'pos' : c.score >= 45 ? 'neu' : 'neg') + ' ' + lvEscapeHtml(c.verdict) + '</td>' +
      '<td><ul style="margin:0;padding-left:16px;">' + notes + '</ul></td></tr>';
  }).join('');
  return '<div class="card section-gap"><h2 style="font-size:19px;margin:0 0 6px;">Năm sinh con hợp tuổi bố mẹ (' + fromYear + ' – ' + (fromYear + 5) + ')</h2>' +
    '<p style="margin:0 0 8px;color:var(--ink-muted);font-size:14px;">Bố ' + father.cc.text + ' (' + father.cc.hanh + ') · Mẹ ' + mother.cc.text + ' (' + mother.cc.hanh + ') — chấm theo Địa Chi con hợp bố/mẹ và mệnh con tương sinh với mệnh bố/mẹ.</p>' +
    '<table class="data-table"><thead><tr><th>Năm sinh con</th><th>Điểm</th><th>Chi tiết</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
}
function renderXemTuoi(container) {
  var st = lvXemTuoiState;
  if (!st.fromYear) st.fromYear = lvTodayLocal().year + 1;
  container.innerHTML = lvPageHead('Xem Tuổi Vợ Chồng & Ngày Sinh Con', 'Chấm hợp tuổi hai người theo Can Chi – Ngũ hành – Cung Phi, rồi tìm năm sinh con hợp tuổi bố mẹ.') +
    '<section class="card section-gap"><h2 style="font-size:19px;margin:0 0 10px;">Xem tuổi vợ chồng</h2><form id="lv-xt-form">' +
    '<div class="lv-grid-2">' +
    '<div class="field"><label for="lv-xt-d1">Ngày sinh người 1 (dương lịch)</label>' +
    '<input id="lv-xt-d1" type="date" min="1920-01-01" max="2030-12-31" value="' + lvEscapeHtml(st.d1) + '" required /></div>' +
    '<div class="field"><label for="lv-xt-g1">Giới tính người 1</label>' +
    '<select id="lv-xt-g1"><option value="nam"' + (st.g1 === 'nam' ? ' selected' : '') + '>Nam</option>' +
    '<option value="nu"' + (st.g1 === 'nu' ? ' selected' : '') + '>Nữ</option></select></div>' +
    '<div class="field"><label for="lv-xt-d2">Ngày sinh người 2 (dương lịch)</label>' +
    '<input id="lv-xt-d2" type="date" min="1920-01-01" max="2030-12-31" value="' + lvEscapeHtml(st.d2) + '" required /></div>' +
    '<div class="field"><label for="lv-xt-g2">Giới tính người 2</label>' +
    '<select id="lv-xt-g2"><option value="nam"' + (st.g2 === 'nam' ? ' selected' : '') + '>Nam</option>' +
    '<option value="nu"' + (st.g2 === 'nu' ? ' selected' : '') + '>Nữ</option></select></div>' +
    '</div><div style="margin-top:12px;"><button class="btn btn-gold" type="submit">Xem tuổi vợ chồng →</button></div>' +
    '</form></section>' +
    '<div id="lv-xt-result">' + lvCoupleResultHTML(st) + '</div>' +
    '<section class="card section-gap"><h2 style="font-size:19px;margin:0 0 10px;">Tìm năm sinh con hợp</h2>' +
    '<p style="margin:0 0 10px;color:var(--ink-muted);font-size:14px;">Dùng ngày sinh bố mẹ đã nhập ở trên. Chọn năm bắt đầu tìm (mặc định năm sau).</p>' +
    '<form id="lv-xt-child-form"><div class="lv-grid-2">' +
    '<div class="field"><label for="lv-xt-from">Tìm từ năm</label>' +
    '<input id="lv-xt-from" type="number" min="2026" max="2040" value="' + st.fromYear + '" required /></div>' +
    '<div class="field"><label>&nbsp;</label><button class="btn btn-primary" type="submit">Tìm năm sinh con hợp →</button></div>' +
    '</div></form></section>' +
    '<div id="lv-xt-child-result">' + lvChildResultHTML(st) + '</div>' + lvDisclaimer();
  var form = container.querySelector('#lv-xt-form');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    st.d1 = container.querySelector('#lv-xt-d1').value;
    st.g1 = container.querySelector('#lv-xt-g1').value;
    st.d2 = container.querySelector('#lv-xt-d2').value;
    st.g2 = container.querySelector('#lv-xt-g2').value;
    var out = container.querySelector('#lv-xt-result');
    if (out) out.innerHTML = lvCoupleResultHTML(st);
    var out2 = container.querySelector('#lv-xt-child-result');
    if (out2) out2.innerHTML = lvChildResultHTML(st);
  });
  var form2 = container.querySelector('#lv-xt-child-form');
  if (form2) form2.addEventListener('submit', function (e) {
    e.preventDefault();
    st.d1 = container.querySelector('#lv-xt-d1').value;
    st.g1 = container.querySelector('#lv-xt-g1').value;
    st.d2 = container.querySelector('#lv-xt-d2').value;
    st.g2 = container.querySelector('#lv-xt-g2').value;
    st.fromYear = Number(container.querySelector('#lv-xt-from').value) || (lvTodayLocal().year + 1);
    var out2 = container.querySelector('#lv-xt-child-result');
    if (out2) out2.innerHTML = lvChildResultHTML(st);
  });
}

// ---------------- View: Giờ xuất hành Lý Thuần Phong + chi tiết ngày ----------------
var lvXuatHanhState = { date: '' };
function lvXuatHanhResultHTML(st) {
  var p = lvParseISODate(st.date) || lvTodayLocal();
  var d = dayDetailLV(p.day, p.month, p.year);
  var info = d.info;
  var weekday = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'][info.solar.weekday];
  var tabooChips = [];
  if (info.taboos.isTamNuong) tabooChips.push('<span class="chip chip-bad">Tam Nương</span>');
  if (info.taboos.isNguyetKy) tabooChips.push('<span class="chip chip-bad">Nguyệt Kỵ</span>');
  if (info.taboos.isSatChu) tabooChips.push('<span class="chip chip-bad">Sát Chủ</span>');
  var hd = info.gioHoangDao;
  var rows = d.ltp.map(function (h) {
    var isHD = hd[h.idx] && hd[h.idx].isHoangDao;
    return '<tr><td><strong>' + lvEscapeHtml(h.label) + '</strong></td>' +
      '<td>' + lvEscapeHtml(h.cung.short) + '</td>' +
      '<td>' + (h.cung.good ? '<span class="chip chip-good">Tốt</span>' : '<span class="chip chip-bad">Xấu</span>') + '</td>' +
      '<td>' + lvEscapeHtml(h.cung.desc) + '</td>' +
      '<td>' + (isHD ? '<span class="chip chip-gold">Giờ hoàng đạo</span>' : '<span style="color:var(--ink-muted);">—</span>') + '</td></tr>';
  }).join('');
  return '' +
    '<div class="card section-gap"><h2 style="font-size:19px;margin:0 0 6px;">' + lvEscapeHtml(weekday) + ', ' + lvFmtDMY(p.day, p.month, p.year) + ' dương lịch</h2>' +
    '<p style="margin:0 0 6px;">Ngày âm lịch: <strong>' + info.lunar.day + '/' + info.lunar.month + '/' + info.lunar.year + (info.lunar.leap ? ' (nhuận)' : '') + '</strong> · ' +
    'Ngày <strong>' + info.dayCC.text + '</strong> · Tháng ' + info.monthCC.text + ' · Năm ' + info.yearCC.text + ' (' + info.yearCC.napAm + ').</p>' +
    '<p style="margin:0 0 6px;">Trực <strong>' + lvEscapeHtml(info.truc.name) + '</strong> (' + lvEscapeHtml(info.truc.rating) + ') · ' +
    '<span class="chip ' + (info.hoangDao.isHoangDao ? 'chip-gold' : 'chip-crimson') + '">' + (info.hoangDao.isHoangDao ? 'Ngày Hoàng Đạo' : 'Ngày Hắc Đạo') + ' (' + lvEscapeHtml(info.hoangDao.name) + ')</span> · ' +
    'Sao <strong>' + lvEscapeHtml(info.tu.name) + '</strong> (' + lvEscapeHtml(info.tu.rating) + ') · Tiết khí <strong>' + lvEscapeHtml(info.tietKhi) + '</strong>.</p>' +
    (tabooChips.length ? '<p style="margin:0 0 6px;">Ngày kỵ: ' + tabooChips.join(' ') + '</p>' : '<p style="margin:0 0 6px;">Ngày này không rơi vào Tam Nương, Nguyệt Kỵ hay Sát Chủ.</p>') +
    '<p style="margin:0;">' + lvEscapeHtml(info.truc.desc) + ' ' + lvEscapeHtml(info.tu.desc) + '</p></div>' +
    '<div class="card section-gap"><h2 style="font-size:19px;margin:0 0 6px;">Hướng xuất hành</h2>' +
    '<table class="data-table"><tbody>' +
    '<tr><td style="width:150px;"><strong>Hỷ thần</strong></td><td>Hướng <strong>' + lvEscapeHtml(d.hyThan) + '</strong> — hướng đón tin vui, gặp gỡ may mắn (theo Thiên Can ngày ' + lvEscapeHtml(info.dayCC.can) + ').</td></tr>' +
    '<tr><td><strong>Tài thần</strong></td><td>Hướng <strong>' + lvEscapeHtml(d.taiThan) + '</strong> — hướng cầu tài, buôn bán (theo Thiên Can ngày ' + lvEscapeHtml(info.dayCC.can) + ').</td></tr>' +
    '<tr><td><strong>Hướng cần tránh</strong></td><td>' + lvEscapeHtml(d.avoidNote) + '</td></tr>' +
    '</tbody></table></div>' +
    '<div class="card section-gap"><h2 style="font-size:19px;margin:0 0 6px;">Giờ xuất hành theo Lý Thuần Phong</h2>' +
    '<p style="margin:0 0 8px;color:var(--ink-muted);font-size:14px;">Giờ Tý (23:00–01:00) bắt đầu từ cung ' + lvEscapeHtml(d.ltp[0].cung.name) + ' (theo ngày âm ' + info.lunar.day + '), rồi đi lần lượt qua 12 canh giờ.</p>' +
    '<table class="data-table"><thead><tr><th>Giờ</th><th>Cung</th><th>Tốt / Xấu</th><th>Luận giải</th><th>Hoàng đạo</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
}
function renderXuatHanh(container) {
  var st = lvXuatHanhState;
  var t = lvTodayLocal();
  if (!st.date) st.date = t.year + '-' + lvPad2(t.month) + '-' + lvPad2(t.day);
  container.innerHTML = lvPageHead('Giờ Xuất Hành · Lý Thuần Phong & Chi Tiết Ngày', 'Bảng 6 cung giờ xuất hành, hướng Hỷ thần – Tài thần và đầy đủ chi tiết ngày âm lịch.') +
    '<section class="card section-gap"><form id="lv-xh-form"><div class="lv-grid-2">' +
    '<div class="field"><label for="lv-xh-date">Chọn ngày (dương lịch)</label>' +
    '<input id="lv-xh-date" type="date" min="1900-01-01" max="2100-12-31" value="' + lvEscapeHtml(st.date) + '" required /></div>' +
    '<div class="field"><label>&nbsp;</label><button class="btn btn-gold" type="submit">Xem chi tiết ngày →</button></div>' +
    '</div></form></section>' +
    '<div id="lv-xh-result">' + lvXuatHanhResultHTML(st) + '</div>' + lvDisclaimer();
  var form = container.querySelector('#lv-xh-form');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    st.date = container.querySelector('#lv-xh-date').value;
    var out = container.querySelector('#lv-xh-result');
    if (out) out.innerHTML = lvXuatHanhResultHTML(st);
  });
}

// ---------------- View: Tiện ích ----------------
function lvTienIchCountdownHTML() {
  var t = lvTodayLocal();
  var items = holidayCountdownsLV(t);
  var cards = items.map(function (h) {
    var big = h.daysLeft === 0 ? 'Hôm nay!' : h.daysLeft + ' ngày';
    var sub = 'Ngày ' + lvFmtDMY(h.solar.day, h.solar.month, h.solar.year) + ' dương lịch' +
      (h.kind === 'lunar' ? ' · ' + lvEscapeHtml(h.lunarText) + (h.lunarYear ? ' năm ' + h.lunarYear + ' âm lịch' : '') : '');
    return '<div class="lv-count-card"><div class="lv-count-name">' + lvEscapeHtml(h.name) + '</div>' +
      '<div class="lv-count-num">' + big + '</div><div class="lv-count-sub">' + sub + '</div></div>';
  }).join('');
  return '<div class="card section-gap"><h2 style="font-size:19px;margin:0 0 10px;">Đếm ngược Tết &amp; ngày lễ</h2>' +
    '<div class="lv-count-grid">' + cards + '</div></div>';
}
function renderTienIch(container) {
  var t = lvTodayLocal();
  var todayISO = t.year + '-' + lvPad2(t.month) + '-' + lvPad2(t.day);
  container.innerHTML = lvPageHead('Tiện Ích · Đếm Ngược, Đổi Ngày & Tính Ngày', 'Đếm ngược Tết Nguyên Đán và các ngày lễ, quy đổi dương – âm lịch, khoảng cách và cộng trừ ngày.') +
    lvTienIchCountdownHTML() +
    '<section class="card section-gap"><h2 style="font-size:19px;margin:0 0 10px;">Quy đổi dương lịch ↔ âm lịch</h2>' +
    '<form id="lv-ti-convert-form"><div class="lv-grid-2">' +
    '<div class="field"><label for="lv-ti-mode">Chiều đổi</label>' +
    '<select id="lv-ti-mode"><option value="s2l">Dương lịch → Âm lịch</option><option value="l2s">Âm lịch → Dương lịch</option></select></div>' +
    '<div class="field"><label for="lv-ti-date">Chọn ngày</label>' +
    '<input id="lv-ti-date" type="date" min="1900-01-01" max="2100-12-31" value="' + todayISO + '" required /></div>' +
    '<div class="field" id="lv-ti-lunar-fields" style="display:none;"><label>Ngày / tháng / năm âm</label>' +
    '<div style="display:flex;gap:8px;"><input id="lv-ti-ld" type="number" min="1" max="30" value="1" style="flex:1;" />' +
    '<input id="lv-ti-lm" type="number" min="1" max="12" value="1" style="flex:1;" />' +
    '<input id="lv-ti-ly" type="number" min="1900" max="2100" value="' + t.year + '" style="flex:1;" /></div></div>' +
    '<div class="field" id="lv-ti-leap-field" style="display:none;"><label>&nbsp;</label>' +
    '<label style="flex-direction:row;align-items:center;gap:8px;display:flex;"><input id="lv-ti-leap" type="checkbox" style="width:auto;" /> Tháng nhuận</label></div>' +
    '</div><div style="margin-top:12px;"><button class="btn btn-gold" type="submit">Đổi ngày →</button></div></form>' +
    '<div id="lv-ti-convert-result" style="margin-top:12px;"></div></section>' +
    '<section class="card section-gap"><h2 style="font-size:19px;margin:0 0 10px;">Khoảng cách giữa 2 ngày</h2>' +
    '<form id="lv-ti-diff-form"><div class="lv-grid-2">' +
    '<div class="field"><label for="lv-ti-d1">Từ ngày</label><input id="lv-ti-d1" type="date" value="' + todayISO + '" required /></div>' +
    '<div class="field"><label for="lv-ti-d2">Đến ngày</label><input id="lv-ti-d2" type="date" value="' + todayISO + '" required /></div>' +
    '</div><div style="margin-top:12px;"><button class="btn btn-primary" type="submit">Tính khoảng cách →</button></div></form>' +
    '<div id="lv-ti-diff-result" style="margin-top:12px;"></div></section>' +
    '<section class="card section-gap"><h2 style="font-size:19px;margin:0 0 10px;">Cộng / trừ ngày</h2>' +
    '<form id="lv-ti-add-form"><div class="lv-grid-2">' +
    '<div class="field"><label for="lv-ti-base">Ngày gốc</label><input id="lv-ti-base" type="date" value="' + todayISO + '" required /></div>' +
    '<div class="field"><label for="lv-ti-n">Cộng / trừ (số ngày, âm là trừ)</label><input id="lv-ti-n" type="number" value="30" required /></div>' +
    '</div><div style="margin-top:12px;"><button class="btn btn-primary" type="submit">Tính ngày mới →</button></div></form>' +
    '<div id="lv-ti-add-result" style="margin-top:12px;"></div></section>' + lvDisclaimer();
  var modeSel = container.querySelector('#lv-ti-mode');
  var dateField = container.querySelector('#lv-ti-date');
  var lunarFields = container.querySelector('#lv-ti-lunar-fields');
  var leapField = container.querySelector('#lv-ti-leap-field');
  function syncConvertMode() {
    var isL2S = modeSel && modeSel.value === 'l2s';
    if (dateField) dateField.style.display = isL2S ? 'none' : '';
    if (dateField && dateField.parentElement) dateField.parentElement.style.display = isL2S ? 'none' : '';
    if (lunarFields) lunarFields.style.display = isL2S ? '' : 'none';
    if (leapField) leapField.style.display = isL2S ? '' : 'none';
  }
  if (modeSel) modeSel.addEventListener('change', syncConvertMode);
  var convForm = container.querySelector('#lv-ti-convert-form');
  if (convForm) convForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var out = container.querySelector('#lv-ti-convert-result');
    if (!out) return;
    if (modeSel.value === 's2l') {
      var p = lvParseISODate(container.querySelector('#lv-ti-date').value);
      if (!p) { out.innerHTML = '<p style="margin:0;">Ngày không hợp lệ.</p>'; return; }
      var l = convertSolar2Lunar(p.day, p.month, p.year, 7);
      var cc = getCanChiYear(l.year);
      out.innerHTML = '<p style="margin:0;">Ngày <strong>' + lvFmtDMY(p.day, p.month, p.year) + '</strong> dương lịch = ngày <strong>' + l.day + '/' + l.month + '/' + l.year + (l.leap ? ' (nhuận)' : '') + '</strong> âm lịch · Năm ' + cc.text + ' (' + cc.napAm + ').</p>';
    } else {
      var ld = Number(container.querySelector('#lv-ti-ld').value);
      var lm = Number(container.querySelector('#lv-ti-lm').value);
      var ly = Number(container.querySelector('#lv-ti-ly').value);
      var leap = !!container.querySelector('#lv-ti-leap').checked;
      var s = convertLunar2Solar(ld, lm, ly, leap, 7);
      if (!s) { out.innerHTML = '<p style="margin:0;">Ngày âm ' + ld + '/' + lm + '/' + ly + (leap ? ' nhuận' : '') + ' không tồn tại (tháng nhuận không khớp).</p>'; return; }
      var cc2 = getCanChiYear(ly);
      out.innerHTML = '<p style="margin:0;">Ngày <strong>' + ld + '/' + lm + '/' + ly + (leap ? ' (nhuận)' : '') + '</strong> âm lịch = ngày <strong>' + lvFmtDMY(s.day, s.month, s.year) + '</strong> dương lịch · Năm ' + cc2.text + ' (' + cc2.napAm + ').</p>';
    }
  });
  var diffForm = container.querySelector('#lv-ti-diff-form');
  if (diffForm) diffForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var a = lvParseISODate(container.querySelector('#lv-ti-d1').value);
    var b = lvParseISODate(container.querySelector('#lv-ti-d2').value);
    var out = container.querySelector('#lv-ti-diff-result');
    if (!out) return;
    if (!a || !b) { out.innerHTML = '<p style="margin:0;">Ngày không hợp lệ.</p>'; return; }
    var d = lvDaysBetween(a, b);
    out.innerHTML = '<p style="margin:0;">Từ <strong>' + lvFmtDMY(a.day, a.month, a.year) + '</strong> đến <strong>' + lvFmtDMY(b.day, b.month, b.year) + '</strong>: <strong>' + Math.abs(d) + ' ngày</strong>' + (d > 0 ? ' (ngày sau cách ngày trước ' + d + ' ngày).' : d < 0 ? ' (ngày trước cách ngày sau ' + Math.abs(d) + ' ngày).' : ' (cùng một ngày).') + '</p>';
  });
  var addForm = container.querySelector('#lv-ti-add-form');
  if (addForm) addForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var base = lvParseISODate(container.querySelector('#lv-ti-base').value);
    var n = Number(container.querySelector('#lv-ti-n').value);
    var out = container.querySelector('#lv-ti-add-result');
    if (!out) return;
    if (!base || isNaN(n)) { out.innerHTML = '<p style="margin:0;">Ngày hoặc số ngày không hợp lệ.</p>'; return; }
    var r = lvAddDays(base, n);
    var l = convertSolar2Lunar(r.day, r.month, r.year, 7);
    out.innerHTML = '<p style="margin:0;">Ngày <strong>' + lvFmtDMY(base.day, base.month, base.year) + '</strong> ' + (n >= 0 ? 'cộng' : 'trừ') + ' <strong>' + Math.abs(n) + ' ngày</strong> = <strong>' + lvFmtDMY(r.day, r.month, r.year) + '</strong> dương lịch = ngày <strong>' + l.day + '/' + l.month + '/' + l.year + (l.leap ? ' (nhuận)' : '') + '</strong> âm lịch.</p>';
  });
}

// ============================================================================
// ROUTER — lv-* routes (bổ sung, không đụng VALID_ROUTES của bundle)
// ============================================================================
var LV_ROUTES = {
  'lv-phongthuy': { title: 'Phong Thủy', render: renderPhongThuy },
  'lv-xemtuoi': { title: 'Xem Tuổi', render: renderXemTuoi },
  'lv-xuathanh': { title: 'Xuất Hành', render: renderXuatHanh },
  'lv-tienich': { title: 'Tiện Ích', render: renderTienIch },
};
function lvSetActiveNav(route) {
  try {
    document.querySelectorAll('.desktop-nav button[data-nav]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-nav') === route);
    });
    document.querySelectorAll('.mobile-tab-bar button[data-nav]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-nav') === 'khac');
    });
  } catch (err) { /* bỏ qua khi DOM chưa sẵn sàng */ }
}
function lvRender(route) {
  var entry = LV_ROUTES[route];
  if (!entry) return false;
  var root = document.getElementById('app-root');
  if (!root) return false;
  entry.render(root);
  lvSetActiveNav(route);
  try { window.scrollTo(0, 0); } catch (err) { /* ignore */ }
  return true;
}
function lvNavigate(route) {
  if (!LV_ROUTES[route]) return false;
  try {
    if (window.history && window.history.pushState) {
      window.history.pushState(null, '', '#' + route);
    } else {
      window.location.hash = '#' + route;
    }
  } catch (err) { /* ignore */ }
  return lvRender(route);
}
function lvInjectHubTiles() {
  try {
    var grid = document.querySelector('#app-root .module-hub-grid');
    if (!grid || grid.querySelector('[data-lv-tile]')) return;
    var tiles = '' +
      '<button class="module-tile" data-nav="lv-phongthuy" data-lv-tile="1">' +
      '<span class="m-icon">🧭</span><span class="m-name">Phong Thủy Nhà Ở</span>' +
      '<span class="m-desc">Cung mệnh Bát Trạch, 8 hướng tốt xấu, Kim Lâu – Hoang Ốc – Tam Tai &amp; tuổi xông nhà.</span></button>' +
      '<button class="module-tile" data-nav="lv-xemtuoi" data-lv-tile="1">' +
      '<span class="m-icon">💑</span><span class="m-name">Xem Tuổi Vợ Chồng</span>' +
      '<span class="m-desc">Chấm hợp tuổi hai người &amp; tìm năm sinh con hợp tuổi bố mẹ.</span></button>' +
      '<button class="module-tile" data-nav="lv-xuathanh" data-lv-tile="1">' +
      '<span class="m-icon">🕐</span><span class="m-name">Giờ Xuất Hành</span>' +
      '<span class="m-desc">Lý Thuần Phong 12 canh giờ, hướng Hỷ thần – Tài thần &amp; chi tiết ngày.</span></button>' +
      '<button class="module-tile" data-nav="lv-tienich" data-lv-tile="1">' +
      '<span class="m-icon">🧰</span><span class="m-name">Tiện Ích</span>' +
      '<span class="m-desc">Đếm ngược Tết &amp; ngày lễ, đổi dương – âm lịch, khoảng cách &amp; cộng trừ ngày.</span></button>';
    grid.insertAdjacentHTML('beforeend', tiles);
  } catch (err) { /* ignore */ }
}
// Bỏ năm khỏi tiêu đề serif lớn đầu trang (hero H1 của trang chủ hiển thị ngày
// dạng "Thứ Ba, 08/12/2026" — chỉ bỏ "/2026", giữ nguyên phần còn lại).
function lvStripHeroYear() {
  try {
    var h = document.querySelector('#app-root .hero-title');
    if (h && /\/\d{4}\s*$/.test(h.textContent)) {
      h.textContent = h.textContent.replace(/\/\d{4}(\s*)$/, '$1');
    }
  } catch (err) { /* ignore */ }
}
function lvRouteFromHash() {
  try {
    var h = (window.location.hash || '').replace(/^#/, '').split('?')[0];
    return LV_ROUTES[h] ? h : null;
  } catch (err) { return null; }
}
function lvBoot() {
  var route = lvRouteFromHash();
  if (route) { lvRender(route); return; }
  lvStripHeroYear();
  lvInjectHubTiles();
}

// Chặn click vào nút [data-nav] lv-* ở capture phase, trước khi bundle kịp
// điều hướng về home (bundle không biết các route này).
document.addEventListener('click', function (e) {
  var t = e.target && e.target.closest ? e.target.closest('[data-nav]') : null;
  if (!t) return;
  var dest = t.getAttribute('data-nav');
  if (LV_ROUTES[dest]) {
    e.preventDefault();
    e.stopPropagation();
    lvNavigate(dest);
  }
}, true);
// Back/forward & lần đầu mở trang với hash lv-* (bundle sẽ render home trước,
// mình render lại ngay sau đó trong cùng lượt xử lý hashchange).
window.addEventListener('hashchange', function () {
  var route = lvRouteFromHash();
  if (route) { lvRender(route); return; }
  lvStripHeroYear();
  lvInjectHubTiles();
});
// Theo dõi #app-root: mỗi lần bundle render lại (về home / mở hub Khác) thì
// bỏ năm ở hero và chèn tile mới vào hub.
try {
  var lvRoot = document.getElementById('app-root');
  if (lvRoot && window.MutationObserver) {
    var lvObs = new MutationObserver(function () {
      lvStripHeroYear();
      lvInjectHubTiles();
    });
    lvObs.observe(lvRoot, { childList: true, subtree: true });
  }
} catch (err) { /* ignore */ }
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', lvBoot);
} else {
  lvBoot();
}

// Hook kiểm chứng (chỉ dùng để test, không ảnh hưởng giao diện).
window.__LV_TEST__ = {
  convertSolar2Lunar: convertSolar2Lunar,
  convertLunar2Solar: convertLunar2Solar,
  getCanChiYear: getCanChiYear,
  getCungPhi: getCungPhi,
  kimLauInfo: kimLauInfo,
  hoangOcInfo: hoangOcInfo,
  tamTaiInfo: tamTaiInfo,
  ltpHoursForDay: ltpHoursForDay,
  dayDetailLV: dayDetailLV,
  holidayCountdownsLV: holidayCountdownsLV,
  evaluateCoupleLV: evaluateCoupleLV,
  findChildYearsLV: findChildYearsLV,
  xonNhaList: xonNhaList,
  getFullDayInfoLV: getFullDayInfoLV,
  lvRender: lvRender,
  lvStripHeroYear: lvStripHeroYear,
  lvInjectHubTiles: lvInjectHubTiles,
  LV_ROUTES: LV_ROUTES,
};

})();
