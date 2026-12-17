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
 * 6. Nhấn "Triển khai" (Deploy), cấp quyền truy cập Google Sheets & Google Drive.
 * 7. Sao chép đường link Web App URL (dạng https://script.google.com/macros/s/.../exec)
 *    và dán vào ô cấu hình trên Trang Quản lý & Theo dõi của ứng dụng.
 */

const SHEET_NAME = 'QuanNhanNghiPhep';
const UNIT_NOTICE_SHEET_NAME = 'DonViThongBao';
const DRIVE_FOLDER_NAME = 'Anh_Giay_Nghi_Phep_Ban_CHQS_Lam_Thuong';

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

  return 'https://drive.google.com/uc?export=view&id=' + file.getId();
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

function rowToObject(row) {
  const obj = {};
  for (let i = 0; i < HEADERS.length; i++) {
    const key = HEADERS[i];
    const val = row[i];
    if (key === 'returned' || key === 'villageReportedReturn') {
      obj[key] = toBoolean(val);
    } else if (key === 'startDate' || key === 'returnDate') {
      obj[key] = formatCellString(val);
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
        return jsonResponse({ ok: true, type: 'unit_notice', item: unitNoticeRowToObject(rowData) });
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
      return jsonResponse({ ok: true, item: saved });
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
