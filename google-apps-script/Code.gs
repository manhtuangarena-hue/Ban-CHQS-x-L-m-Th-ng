/**
 * GOOGLE APPS SCRIPT - HỆ THỐNG QUẢN LÝ QUÂN NHÂN NGHỈ PHÉP - BAN CHQS XÃ LÂM THƯỢNG
 *
 * HƯỚNG DẪN TRIỂN KHAI:
 * 1. Tạo một Google Sheet mới, mở menu: Tiện ích mở rộng (Extensions) -> Apps Script.
 * 2. Xóa mã mặc định và dán toàn bộ đoạn mã này vào.
 * 3. Lưu lại (Ctrl + S).
 * 4. Nhấn nút "Triển khai" (Deploy) -> "Tùy chọn triển khai mới" (New deployment).
 * 5. Chọn loại: "Ứng dụng web" (Web app).
 *    - Thực thi dưới tư cách (Execute as): "Tôi" (Me)
 *    - Người có quyền truy cập (Who has access): "Bất kỳ ai" (Anyone)
 * 6. Nhấn "Triển khai" (Deploy), cấp quyền truy cập Google Sheets, Google Drive & Gmail (MailApp).
 *    - Nếu đang cập nhật trên dự án Apps Script cũ: chọn "Triển khai" -> "Quản lý các bản triển khai"
 *      -> biểu tượng cây bút (Chỉnh sửa) -> Phiên bản: "Phiên bản mới" -> "Triển khai" (giữ nguyên URL cũ).
 *    - Sau khi dán mã, có thể chọn hàm "testSendEmail" trên thanh công cụ và bấm "Chạy" (Run) 1 lần
 *      để Google hiện bảng cấp quyền gửi email qua MailApp.
 * 7. Sao chép đường link Web App URL (dạng https://script.google.com/macros/s/.../exec)
 *    và dán vào ô cấu hình trên Trang Quản lý & Theo dõi của ứng dụng.
 */

const SHEET_NAME = 'QuanNhanNghiPhep';
const UNIT_NOTICE_SHEET_NAME = 'DonViThongBao';
const DRIVE_FOLDER_NAME = 'Anh_Giay_Nghi_Phep_Ban_CHQS_Lam_Thuong';

// Email nhận thông báo tức thì:
// Để trống '' sẽ tự động gửi tới Gmail của chủ sở hữu Google Sheet / Apps Script.
// Hoặc điền cụ thể, ví dụ: 'tenban@gmail.com'
const NOTIFY_EMAIL = '';
const APP_PUBLIC_URL = 'https://banchqs-lamthuong.vercel.app';
const SEND_EMAIL_ON_UNIT_NOTICE = true;
const SEND_EMAIL_ON_DECLARATION = true;

const HEADERS = [
  'id',
  'fullName',
  'rankPosition',
  'unit',
  'village',
  'phone',
  'leaveType',
  'startDate',
  'returnDate',
  'permitNumber',
  'permitImageUrl',
  'villagePresenceStatus',
  'villagePresenceAt',
  'villageReportedReturn',
  'villageReportedReturnAt',
  'returned',
  'returnedAt',
  'confirmedBy',
  'disciplineNote',
  'createdAt',
  'senderNote'
];

const UNIT_NOTICE_HEADERS = [
  'id',
  'unit',
  'notifierName',
  'notifierPhone',
  'fullName',
  'rankPosition',
  'village',
  'leaveType',
  'startDate',
  'returnDate',
  'permitNumber',
  'permitImageUrl',
  'note',
  'receivedConfirmed',
  'receivedConfirmedAt',
  'receivedConfirmedBy',
  'createdAt'
];

function getOrCreateSheetByName(sheetName, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#1B4D3E').setFontColor('#FFFFFF');
    sheet.setFrozenRows(1);
  } else if (sheet.getLastColumn() < headers.length) {
    // Tự động bổ sung các cột tiêu đề mới (ví dụ: senderNote) nếu sheet cũ chưa có
    const currentLastCol = sheet.getLastColumn();
    const missingHeaders = headers.slice(currentLastCol);
    if (missingHeaders.length > 0) {
      sheet
        .getRange(1, currentLastCol + 1, 1, missingHeaders.length)
        .setValues([missingHeaders])
        .setFontWeight('bold')
        .setBackground('#1B4D3E')
        .setFontColor('#FFFFFF');
    }
  }
  return sheet;
}

function getOrCreateSheet() {
  return getOrCreateSheetByName(SHEET_NAME, HEADERS);
}

function getOrCreateUnitNoticeSheet() {
  return getOrCreateSheetByName(UNIT_NOTICE_SHEET_NAME, UNIT_NOTICE_HEADERS);
}

function getOrCreateDriveFolder() {
  const folders = DriveApp.getFoldersByName(DRIVE_FOLDER_NAME);
  if (folders.hasNext()) {
    return folders.next();
  }
  return DriveApp.createFolder(DRIVE_FOLDER_NAME);
}

function saveImageToDrive(base64DataUrl, recordId) {
  if (!base64DataUrl || typeof base64DataUrl !== 'string') return '';
  const match = base64DataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
  if (!match) return '';

  const mimeType = match[1];
  const base64Data = match[2];
  const ext = mimeType.indexOf('png') !== -1 ? 'png' : 'jpg';
  const bytes = Utilities.base64Decode(base64Data);
  const blob = Utilities.newBlob(bytes, mimeType, recordId + '.' + ext);

  const folder = getOrCreateDriveFolder();
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  return 'https://drive.google.com/thumbnail?id=' + file.getId() + '&sz=w1200';
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function toBoolean(val) {
  return val === true || val === 'TRUE' || val === 'true' || val === 1;
}

function formatCellString(val) {
  if (val instanceof Date) {
    return Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }
  return val === null || val === undefined ? '' : String(val);
}

function formatDateVNForMail(ymd) {
  if (!ymd) return 'Chưa ghi cụ thể';
  const parts = String(ymd).replace(/^'/, '').split('-');
  if (parts.length !== 3) return String(ymd);
  return parts[2] + '/' + parts[1] + '/' + parts[0];
}

function escapeMailHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getNotificationEmail() {
  if (NOTIFY_EMAIL && String(NOTIFY_EMAIL).trim()) {
    return String(NOTIFY_EMAIL).trim();
  }
  try {
    const eff = Session.getEffectiveUser().getEmail();
    if (eff) return eff;
  } catch (_) {}
  try {
    const act = Session.getActiveUser().getEmail();
    if (act) return act;
  } catch (_) {}
  return '';
}

function sendUnitNoticeEmail(rec) {
  if (!SEND_EMAIL_ON_UNIT_NOTICE) return { sent: false, error: 'disabled' };
  const to = getNotificationEmail();
  if (!to) return { sent: false, error: 'Không xác định được địa chỉ Gmail nhận thông báo.' };

  const subject = '[Ban CHQS xã Lâm Thượng] Đơn vị thông báo phép: ' + (rec.fullName || '') + ' (' + (rec.unit || '') + ')';
  const dateRange = (rec.startDate || rec.returnDate)
    ? formatDateVNForMail(rec.startDate) + ' → ' + formatDateVNForMail(rec.returnDate)
    : 'Chưa ghi cụ thể';

  const plainLines = [
    'BAN CHỈ HUY QUÂN SỰ XÃ LÂM THƯỢNG',
    'THÔNG BÁO MỚI TỪ ĐƠN VỊ QUÂN ĐỘI',
    '----------------------------------------',
    'Mã thông báo: ' + (rec.id || ''),
    'Đơn vị giải quyết phép/tranh thủ: ' + (rec.unit || ''),
    'Cán bộ / Người thông báo: ' + (rec.notifierName || ''),
    'SĐT liên hệ của đơn vị: ' + (rec.notifierPhone || ''),
    'Họ tên quân nhân: ' + (rec.fullName || ''),
    'Cấp bậc / Chức vụ: ' + (rec.rankPosition || 'Chưa ghi'),
    'Thôn / Bản về nghỉ: ' + (rec.village || 'Chưa chọn'),
    'Loại nghỉ: ' + (rec.leaveType || 'Nghỉ phép'),
    'Thời gian nghỉ: ' + dateRange,
    'Số giấy phép / Quyết định: ' + (rec.permitNumber || 'Chưa ghi'),
    'Ghi chú / Nội dung gửi Ban CHQS xã: ' + (rec.note || 'Không có'),
    rec.permitImageUrl ? ('Ảnh chụp giấy phép / công văn: ' + rec.permitImageUrl) : '',
    '----------------------------------------',
    'Xem chi tiết tại: ' + APP_PUBLIC_URL + '/#quan-ly'
  ].filter(Boolean);

  const htmlBody =
    '<div style="font-family:Segoe UI,Arial,sans-serif;max-width:640px;margin:0 auto;border:1px solid #D5DDD9;border-radius:10px;overflow:hidden;">' +
      '<div style="background:#1B4D3E;color:#FFFFFF;padding:16px 20px;border-bottom:4px solid #F4C430;">' +
        '<div style="font-size:11px;letter-spacing:1px;color:#F4C430;font-weight:700;">BAN CHỈ HUY QUÂN SỰ XÃ LÂM THƯỢNG</div>' +
        '<div style="font-size:17px;font-weight:700;margin-top:4px;">ĐƠN VỊ QUÂN ĐỘI THÔNG BÁO QUÂN NHÂN NGHỈ PHÉP</div>' +
      '</div>' +
      '<div style="padding:18px 20px;background:#FFFFFF;color:#1A2420;font-size:14px;line-height:1.55;">' +
        '<table style="width:100%;border-collapse:collapse;">' +
          '<tr><td style="padding:7px 8px;background:#F4F7F5;font-weight:600;width:40%;">Mã thông báo</td><td style="padding:7px 8px;background:#F4F7F5;"><strong>' + escapeMailHtml(rec.id) + '</strong></td></tr>' +
          '<tr><td style="padding:7px 8px;font-weight:600;">Đơn vị giải quyết phép</td><td style="padding:7px 8px;">' + escapeMailHtml(rec.unit) + '</td></tr>' +
          '<tr><td style="padding:7px 8px;background:#F4F7F5;font-weight:600;">Cán bộ / Người thông báo</td><td style="padding:7px 8px;background:#F4F7F5;">' + escapeMailHtml(rec.notifierName) + '</td></tr>' +
          '<tr><td style="padding:7px 8px;font-weight:600;">SĐT liên hệ đơn vị</td><td style="padding:7px 8px;"><a href="tel:' + escapeMailHtml(rec.notifierPhone) + '" style="color:#1B4D3E;font-weight:700;">' + escapeMailHtml(rec.notifierPhone) + '</a></td></tr>' +
          '<tr><td style="padding:7px 8px;background:#F4F7F5;font-weight:600;">Họ tên quân nhân</td><td style="padding:7px 8px;background:#F4F7F5;"><strong>' + escapeMailHtml(rec.fullName) + '</strong></td></tr>' +
          '<tr><td style="padding:7px 8px;font-weight:600;">Cấp bậc / Chức vụ</td><td style="padding:7px 8px;">' + escapeMailHtml(rec.rankPosition || '---') + '</td></tr>' +
          '<tr><td style="padding:7px 8px;background:#F4F7F5;font-weight:600;">Thôn / Bản về nghỉ</td><td style="padding:7px 8px;background:#F4F7F5;">' + escapeMailHtml(rec.village || 'Chưa chọn') + '</td></tr>' +
          '<tr><td style="padding:7px 8px;font-weight:600;">Loại nghỉ</td><td style="padding:7px 8px;">' + escapeMailHtml(rec.leaveType || 'Nghỉ phép') + '</td></tr>' +
          '<tr><td style="padding:7px 8px;background:#F4F7F5;font-weight:600;">Thời gian nghỉ</td><td style="padding:7px 8px;background:#F4F7F5;">' + escapeMailHtml(dateRange) + '</td></tr>' +
          '<tr><td style="padding:7px 8px;font-weight:600;">Số giấy phép / QĐ</td><td style="padding:7px 8px;">' + escapeMailHtml(rec.permitNumber || '---') + '</td></tr>' +
          '<tr><td style="padding:7px 8px;background:#FFFBEB;font-weight:600;">Ghi chú gửi Ban CHQS xã</td><td style="padding:7px 8px;background:#FFFBEB;white-space:pre-wrap;">' + escapeMailHtml(rec.note || 'Không có') + '</td></tr>' +
          (rec.permitImageUrl ? '<tr><td style="padding:7px 8px;font-weight:600;">Ảnh giấy phép / công văn</td><td style="padding:7px 8px;"><a href="' + escapeMailHtml(rec.permitImageUrl) + '" target="_blank">Xem ảnh trên Google Drive</a></td></tr>' : '') +
        '</table>' +
        '<div style="margin-top:18px;text-align:center;">' +
          '<a href="' + APP_PUBLIC_URL + '/#quan-ly" style="display:inline-block;background:#1B4D3E;color:#FFFFFF;text-decoration:none;padding:10px 20px;border-radius:6px;font-weight:700;">Mở trang Quản lý &amp; Theo dõi</a>' +
        '</div>' +
      '</div>' +
    '</div>';

  MailApp.sendEmail({
    to: to,
    subject: subject,
    body: plainLines.join('\n'),
    htmlBody: htmlBody
  });
  return { sent: true, to: to };
}

function sendDeclarationEmail(rec) {
  if (!SEND_EMAIL_ON_DECLARATION) return { sent: false, error: 'disabled' };
  const to = getNotificationEmail();
  if (!to) return { sent: false, error: 'Không xác định được địa chỉ Gmail nhận thông báo.' };

  const subject = '[Ban CHQS xã Lâm Thượng] Khai báo nghỉ phép mới: ' + (rec.fullName || '') + ' - ' + (rec.village || '');
  const dateRange = formatDateVNForMail(rec.startDate) + ' → ' + formatDateVNForMail(rec.returnDate);

  const plainLines = [
    'BAN CHỈ HUY QUÂN SỰ XÃ LÂM THƯỢNG',
    'TỜ KHAI BÁO QUÂN NHÂN NGHỈ PHÉP MỚI',
    '----------------------------------------',
    'Mã hồ sơ: ' + (rec.id || ''),
    'Họ và tên chiến sĩ: ' + (rec.fullName || ''),
    'Cấp bậc, chức vụ: ' + (rec.rankPosition || ''),
    'Đơn vị công tác: ' + (rec.unit || ''),
    'Thôn cư trú: ' + (rec.village || ''),
    'Số điện thoại: ' + (rec.phone || ''),
    'Hình thức nghỉ: ' + (rec.leaveType || ''),
    'Thời gian nghỉ phép: ' + dateRange,
    'Số giấy nghỉ phép: ' + (rec.permitNumber || ''),
    'Ghi chú gửi Ban CHQS xã: ' + (rec.senderNote || 'Không có'),
    rec.permitImageUrl ? ('Ảnh giấy nghỉ phép: ' + rec.permitImageUrl) : '',
    '----------------------------------------',
    'Xem chi tiết tại: ' + APP_PUBLIC_URL + '/#quan-ly'
  ].filter(Boolean);

  MailApp.sendEmail({
    to: to,
    subject: subject,
    body: plainLines.join('\n')
  });
  return { sent: true, to: to };
}

/**
 * Hàm chạy thử 1 lần trực tiếp trong trình soạn thảo Apps Script
 * để cấp quyền gửi email (MailApp) và kiểm tra nhận thông báo về Gmail.
 */
function testSendEmail() {
  const to = getNotificationEmail();
  if (!to) {
    throw new Error('Không tìm thấy địa chỉ Gmail. Vui lòng điền email vào biến NOTIFY_EMAIL ở đầu file Code.gs.');
  }
  MailApp.sendEmail({
    to: to,
    subject: '[Ban CHQS xã Lâm Thượng] Kiểm tra kết nối gửi email thông báo thành công',
    body: 'Hệ thống Quản lý Quân nhân Nghỉ phép - Ban CHQS xã Lâm Thượng đã kết nối gửi email thành công tới: ' + to
  });
  Logger.log('Đã gửi email kiểm tra tới: ' + to);
}

function rowToObject(row) {
  const obj = {};
  for (let i = 0; i < HEADERS.length; i++) {
    const key = HEADERS[i];
    const val = row[i];
    if (key === 'returned' || key === 'villageReportedReturn') {
      obj[key] = toBoolean(val);
    } else if (key === 'startDate' || key === 'returnDate') {
      obj[key] = formatCellString(val).replace(/^'/, '');
    } else if (key === 'phone') {
      obj[key] = (val === null || val === undefined ? '' : String(val)).replace(/^'/, '');
    } else {
      obj[key] = val === null || val === undefined ? '' : String(val);
    }
  }
  if (!obj.villagePresenceStatus) {
    obj.villagePresenceStatus = 'Mới khai báo';
  }
  return obj;
}

function unitNoticeRowToObject(row) {
  const obj = {};
  for (let i = 0; i < UNIT_NOTICE_HEADERS.length; i++) {
    const key = UNIT_NOTICE_HEADERS[i];
    const val = row[i];
    if (key === 'receivedConfirmed') {
      obj[key] = toBoolean(val);
    } else if (key === 'startDate' || key === 'returnDate') {
      obj[key] = formatCellString(val).replace(/^'/, '');
    } else if (key === 'notifierPhone') {
      obj[key] = (val === null || val === undefined ? '' : String(val)).replace(/^'/, '');
    } else {
      obj[key] = val === null || val === undefined ? '' : String(val);
    }
  }
  return obj;
}

function findRowIndexById(sheet, id) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;
  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(id)) {
      return i + 2; // 1-indexed sheet row
    }
  }
  return -1;
}

function doGet(e) {
  try {
    const reqType = (e && e.parameter && e.parameter.type) ? String(e.parameter.type) : 'declaration';

    if (reqType === 'unit_notice') {
      const sheet = getOrCreateUnitNoticeSheet();
      const lastRow = sheet.getLastRow();
      if (lastRow < 2) {
        return jsonResponse({ ok: true, type: 'unit_notice', items: [] });
      }
      const values = sheet.getRange(2, 1, lastRow - 1, UNIT_NOTICE_HEADERS.length).getValues();
      const items = values
        .filter(function (row) { return String(row[0] || '').trim() !== ''; })
        .map(unitNoticeRowToObject);

      return jsonResponse({ ok: true, type: 'unit_notice', items: items });
    }

    const sheet = getOrCreateSheet();
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) {
      return jsonResponse({ ok: true, type: 'declaration', items: [] });
    }
    const values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
    const items = values
      .filter(function (row) { return String(row[0] || '').trim() !== ''; })
      .map(rowToObject);

    return jsonResponse({ ok: true, type: 'declaration', items: items });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    const body = JSON.parse(e.postData.contents || '{}');
    const action = body.action || 'create';

    // ==================== ĐƠN VỊ THÔNG BÁO PHÉP (SHEET: DonViThongBao) ====================
    if (action === 'createUnitNotice' || action === 'deleteUnitNotice' || action === 'confirmUnitNotice') {
      const uSheet = getOrCreateUnitNoticeSheet();

      if (action === 'createUnitNotice') {
        const rec = body.record || body;
        let imageUrl = rec.permitImageUrl || '';
        if (rec.permitImageBase64) {
          imageUrl = saveImageToDrive(rec.permitImageBase64, rec.id);
        }

        const rowData = [
          rec.id,
          rec.unit || '',
          rec.notifierName || '',
          "'" + String(rec.notifierPhone || ''),
          rec.fullName || '',
          rec.rankPosition || '',
          rec.village || '',
          rec.leaveType || 'Nghỉ phép',
          rec.startDate ? "'" + String(rec.startDate) : '',
          rec.returnDate ? "'" + String(rec.returnDate) : '',
          rec.permitNumber || '',
          imageUrl,
          rec.note || '',
          Boolean(rec.receivedConfirmed),
          rec.receivedConfirmedAt || '',
          rec.receivedConfirmedBy || '',
          rec.createdAt || new Date().toISOString()
        ];

        uSheet.appendRow(rowData);
        const savedUnitNotice = unitNoticeRowToObject(rowData);
        let emailResult = { sent: false };
        try {
          emailResult = sendUnitNoticeEmail(savedUnitNotice);
        } catch (mailErr) {
          emailResult = { sent: false, error: mailErr.message };
        }
        return jsonResponse({
          ok: true,
          type: 'unit_notice',
          item: savedUnitNotice,
          emailSent: Boolean(emailResult.sent),
          emailError: emailResult.error || ''
        });
      }

      const uRowIdx = findRowIndexById(uSheet, body.id);
      if (uRowIdx === -1) {
        return jsonResponse({ ok: false, error: 'Không tìm thấy thông báo đơn vị trên Google Sheets: ' + body.id });
      }

      if (action === 'deleteUnitNotice') {
        uSheet.deleteRow(uRowIdx);
        return jsonResponse({ ok: true, type: 'unit_notice', id: body.id });
      }

      if (action === 'confirmUnitNotice') {
        const currentRow = uSheet.getRange(uRowIdx, 1, 1, UNIT_NOTICE_HEADERS.length).getValues()[0];
        const current = unitNoticeRowToObject(currentRow);
        const confirmed = Boolean(body.receivedConfirmed);
        const confirmedAt = confirmed ? (body.receivedConfirmedAt || new Date().toISOString()) : '';
        const confirmedBy = confirmed ? (body.receivedConfirmedBy || '') : '';
        uSheet.getRange(uRowIdx, 14, 1, 3).setValues([[confirmed, confirmedAt, confirmedBy]]);
        current.receivedConfirmed = confirmed;
        current.receivedConfirmedAt = confirmedAt;
        current.receivedConfirmedBy = confirmedBy;
        return jsonResponse({ ok: true, type: 'unit_notice', item: current });
      }
    }

    const sheet = getOrCreateSheet();

    if (action === 'create') {
      const rec = body.record || body;
      let imageUrl = rec.permitImageUrl || '';
      if (rec.permitImageBase64) {
        imageUrl = saveImageToDrive(rec.permitImageBase64, rec.id);
      }

      const rowData = [
        rec.id,
        rec.fullName,
        rec.rankPosition,
        rec.unit,
        rec.village,
        "'" + String(rec.phone || ''),
        rec.leaveType,
        "'" + String(rec.startDate || ''),
        "'" + String(rec.returnDate || ''),
        rec.permitNumber,
        imageUrl,
        rec.villagePresenceStatus || 'Mới khai báo',
        rec.villagePresenceAt || '',
        Boolean(rec.villageReportedReturn),
        rec.villageReportedReturnAt || '',
        Boolean(rec.returned),
        rec.returnedAt || '',
        rec.confirmedBy || '',
        rec.disciplineNote || '',
        rec.createdAt || new Date().toISOString(),
        rec.senderNote || ''
      ];

      sheet.appendRow(rowData);
      const saved = rowToObject(rowData);
      saved.phone = String(rec.phone || '');
      saved.startDate = String(rec.startDate || '');
      saved.returnDate = String(rec.returnDate || '');
      let emailResult = { sent: false };
      try {
        emailResult = sendDeclarationEmail(saved);
      } catch (mailErr) {
        emailResult = { sent: false, error: mailErr.message };
      }
      return jsonResponse({
        ok: true,
        item: saved,
        emailSent: Boolean(emailResult.sent),
        emailError: emailResult.error || ''
      });
    }

    const rowIdx = findRowIndexById(sheet, body.id);
    if (rowIdx === -1) {
      return jsonResponse({ ok: false, error: 'Không tìm thấy hồ sơ trên Google Sheets: ' + body.id });
    }

    if (action === 'delete') {
      sheet.deleteRow(rowIdx);
      return jsonResponse({ ok: true, id: body.id });
    }

    const currentRow = sheet.getRange(rowIdx, 1, 1, HEADERS.length).getValues()[0];
    const current = rowToObject(currentRow);

    if (action === 'update') {
      const updates = body.record || {};
      const nextValues = [
        current.id,
        updates.fullName !== undefined ? updates.fullName : current.fullName,
        updates.rankPosition !== undefined ? updates.rankPosition : current.rankPosition,
        updates.unit !== undefined ? updates.unit : current.unit,
        updates.village !== undefined ? updates.village : current.village,
        "'" + String(updates.phone !== undefined ? updates.phone : current.phone),
        updates.leaveType !== undefined ? updates.leaveType : current.leaveType,
        "'" + String(updates.startDate !== undefined ? updates.startDate : current.startDate),
        "'" + String(updates.returnDate !== undefined ? updates.returnDate : current.returnDate),
        updates.permitNumber !== undefined ? updates.permitNumber : current.permitNumber,
        current.permitImageUrl,
        current.villagePresenceStatus,
        current.villagePresenceAt,
        current.villageReportedReturn,
        current.villageReportedReturnAt,
        current.returned,
        current.returnedAt,
        current.confirmedBy,
        updates.disciplineNote !== undefined ? updates.disciplineNote : current.disciplineNote,
        current.createdAt,
        updates.senderNote !== undefined ? updates.senderNote : current.senderNote
      ];
      sheet.getRange(rowIdx, 1, 1, HEADERS.length).setValues([nextValues]);
      const updatedObj = rowToObject(nextValues);
      updatedObj.phone = String(updates.phone !== undefined ? updates.phone : current.phone);
      updatedObj.startDate = String(updates.startDate !== undefined ? updates.startDate : current.startDate);
      updatedObj.returnDate = String(updates.returnDate !== undefined ? updates.returnDate : current.returnDate);
      return jsonResponse({ ok: true, item: updatedObj });
    }

    if (action === 'confirmReturn') {
      const returned = Boolean(body.returned);
      const returnedAt = returned ? (body.returnedAt || new Date().toISOString()) : '';
      const confirmedBy = returned ? (body.confirmedBy || '') : '';
      sheet.getRange(rowIdx, 16, 1, 3).setValues([[returned, returnedAt, confirmedBy]]);
      current.returned = returned;
      current.returnedAt = returnedAt;
      current.confirmedBy = confirmedBy;
      return jsonResponse({ ok: true, item: current });
    }

    if (action === 'villagePresence') {
      const status = 'Thôn đã nắm';
      const at = body.villagePresenceAt || new Date().toISOString();
      sheet.getRange(rowIdx, 12, 1, 2).setValues([[status, at]]);
      current.villagePresenceStatus = status;
      current.villagePresenceAt = at;
      return jsonResponse({ ok: true, item: current });
    }

    if (action === 'villageReportReturn') {
      const at = body.villageReportedReturnAt || new Date().toISOString();
      sheet.getRange(rowIdx, 14, 1, 2).setValues([[true, at]]);
      current.villageReportedReturn = true;
      current.villageReportedReturnAt = at;
      if (body.disciplineNote !== undefined) {
        sheet.getRange(rowIdx, 19).setValue(body.disciplineNote);
        current.disciplineNote = body.disciplineNote;
      }
      return jsonResponse({ ok: true, item: current });
    }

    if (action === 'updateNote') {
      const note = body.disciplineNote || '';
      sheet.getRange(rowIdx, 19).setValue(note);
      current.disciplineNote = note;
      return jsonResponse({ ok: true, item: current });
    }

    return jsonResponse({ ok: false, error: 'Action không hợp lệ: ' + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message });
  } finally {
    lock.releaseLock();
  }
}
