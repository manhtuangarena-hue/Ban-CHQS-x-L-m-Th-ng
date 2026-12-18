const express = require('express');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const XLSX = require('xlsx');
const QRCode = require('qrcode');

const app = express();
app.set('trust proxy', true);
const PORT = process.env.PORT || 3000;

// Mật khẩu mặc định cho Cán bộ Ban CHQS xã
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'BCHQS@2026';

const VILLAGES = [
  'Thôn Hin Lạn',
  'Thôn Bản Pình',
  'Thôn Khéo Lẹng',
  'Thôn Tân Phượng',
  'Thôn Khiển Khun',
  'Thôn Muổi Lay',
  'Thôn Bẻ Chỏi',
  'Thôn Nà Kèn - Nặm Trọ',
  'Thôn Tông Áng',
  'Thôn Khánh Thiện',
  'Thôn Khánh Hồng',
  'Thôn Mai Sơn',
  'Thôn Bắc Sơn',
  'Thôn Sơn Đông',
  'Thôn Sơn Nam',
  'Thôn Làng Giàu',
  'Thôn Nặm Chắn',
];

// Mã truy cập mặc định cho Thôn đội trưởng từng thôn (dễ dàng quản lý và thay đổi tại đây)
const VILLAGE_ACCESS_CODES = {
  'Thôn Hin Lạn': '111111',
  'Thôn Bản Pình': '222222',
  'Thôn Khéo Lẹng': '333333',
  'Thôn Tân Phượng': '444444',
  'Thôn Khiển Khun': '555555',
  'Thôn Muổi Lay': '666666',
  'Thôn Bẻ Chỏi': '777777',
  'Thôn Nà Kèn - Nặm Trọ': '888888',
  'Thôn Tông Áng': '999999',
  'Thôn Khánh Thiện': '101010',
  'Thôn Khánh Hồng': '111111',
  'Thôn Mai Sơn': '121212',
  'Thôn Bắc Sơn': '131313',
  'Thôn Sơn Đông': '141414',
  'Thôn Sơn Nam': '151515',
  'Thôn Làng Giàu': '161616',
  'Thôn Nặm Chắn': '171717',
};

const LEAVE_TYPES = [
  'Nghỉ phép năm',
  'Nghỉ tranh thủ',
  'Nghỉ phép đặc biệt',
];

// Stateless HMAC-SHA256 session tokens (hoạt động ổn định cả Local và Vercel Serverless)
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const TOKEN_SECRET =
  process.env.AUTH_SECRET ||
  crypto.createHash('sha256').update(`${ADMIN_PASSWORD}_LAM_THUONG_CHQS`).digest('hex');

function signToken(payloadObj) {
  const data = { ...payloadObj, expiresAt: Date.now() + SESSION_TTL_MS };
  const payloadB64 = Buffer.from(JSON.stringify(data), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(payloadB64).digest('base64url');
  return `${payloadB64}.${sig}`;
}

function verifyToken(token) {
  if (!token || !token.includes('.')) return null;
  const [payloadB64, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', TOKEN_SECRET).update(payloadB64).digest('base64url');
  if (sig !== expectedSig) return null;
  try {
    const data = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!data || data.expiresAt < Date.now()) return null;
    return data;
  } catch (_) {
    return null;
  }
}

const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DATA_DIR = path.join(__dirname, 'data');
const BUNDLED_CONFIG_FILE = path.join(DATA_DIR, 'config.json');
const RUNTIME_DIR = IS_SERVERLESS ? path.join(os.tmpdir(), 'bchqs-lam-thuong') : DATA_DIR;
const DATA_FILE = path.join(RUNTIME_DIR, 'declarations.json');
const UNIT_NOTICES_FILE = path.join(RUNTIME_DIR, 'unit-notices.json');
const CONFIG_FILE = IS_SERVERLESS ? path.join(RUNTIME_DIR, 'config.json') : BUNDLED_CONFIG_FILE;
const GAS_SCRIPT_FILE = path.join(__dirname, 'google-apps-script', 'Code.gs');
const UPLOADS_DIR = IS_SERVERLESS ? null : path.join(__dirname, 'uploads');
const PUBLIC_DIR = path.join(__dirname, 'public');

function getConfigData() {
  const candidates = IS_SERVERLESS ? [CONFIG_FILE, BUNDLED_CONFIG_FILE] : [CONFIG_FILE];
  for (const filePath of candidates) {
    try {
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
        return JSON.parse(raw);
      }
    } catch (_) {}
  }
  return {};
}

function getGasUrl() {
  if (process.env.GAS_WEB_APP_URL) return process.env.GAS_WEB_APP_URL.trim();
  return String(getConfigData().gasWebAppUrl || '').trim();
}

function saveGasUrl(url) {
  ensureDirs();
  const cfg = getConfigData();
  cfg.gasWebAppUrl = String(url || '').trim();
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(cfg, null, 2), 'utf8');
}

const DEFAULT_PUBLIC_BASE_URL = 'https://banchqs-lamthuong.vercel.app';

function getPublicBaseUrl() {
  if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL.trim().replace(/\/+$/, '');
  const configured = String(getConfigData().publicBaseUrl || '').trim().replace(/\/+$/, '');
  return configured || DEFAULT_PUBLIC_BASE_URL;
}

function savePublicBaseUrl(url) {
  ensureDirs();
  const cfg = getConfigData();
  cfg.publicBaseUrl = String(url || '').trim().replace(/\/+$/, '');
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(cfg, null, 2), 'utf8');
}

async function safeParseFetchJson(res, fallbackMsg) {
  const rawText = await res.text();
  try {
    return JSON.parse(rawText);
  } catch (_) {
    const snippet = rawText.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140);
    throw new Error(`${fallbackMsg} (Phản hồi không hợp lệ: ${snippet || 'trống'})`);
  }
}

async function gasGet() {
  const url = getGasUrl();
  if (!url) return null;
  if (!/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/i.test(url)) {
    throw new Error('Google Apps Script Web App URL không đúng định dạng kết thúc bằng /exec.');
  }
  const res = await fetch(url, { method: 'GET', redirect: 'follow' });
  const data = await safeParseFetchJson(res, 'Lỗi đọc dữ liệu từ Google Sheets');
  if (!data || !data.ok) {
    throw new Error((data && data.error) || 'Lỗi đọc dữ liệu từ Google Sheets.');
  }
  return (data.items || []).map(normalizeRecord);
}

async function gasPost(payload) {
  const url = getGasUrl();
  if (!url) return null;
  if (!/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/i.test(url)) {
    throw new Error('Google Apps Script Web App URL không đúng định dạng kết thúc bằng /exec.');
  }
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });
  const data = await safeParseFetchJson(res, 'Lỗi đồng bộ dữ liệu lên Google Sheets');
  if (!data || !data.ok) {
    throw new Error((data && data.error) || 'Lỗi đồng bộ dữ liệu lên Google Sheets.');
  }
  return data;
}

async function gasGetUnitNotices() {
  const url = getGasUrl();
  if (!url) return { supported: false, items: null };
  if (!/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/i.test(url)) {
    return { supported: false, items: null };
  }
  const sep = url.includes('?') ? '&' : '?';
  const res = await fetch(`${url}${sep}type=unit_notice`, { method: 'GET', redirect: 'follow' });
  const data = await safeParseFetchJson(res, 'Lỗi đọc sheet DonViThongBao từ Google Sheets');
  if (!data || !data.ok || data.type !== 'unit_notice') {
    return { supported: false, items: null };
  }
  return { supported: true, items: (data.items || []).map(normalizeUnitNotice) };
}

async function gasPostUnitNotice(payload) {
  const url = getGasUrl();
  if (!url) return { supported: false, data: null };
  if (!/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/i.test(url)) {
    return { supported: false, data: null };
  }
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });
  const data = await safeParseFetchJson(res, 'Lỗi đồng bộ DonViThongBao lên Google Sheets');
  if (!data || !data.ok) {
    const errMsg = String((data && data.error) || '');
    if (
      errMsg.includes('Action không hợp lệ') ||
      errMsg.includes('Không tìm thấy hồ sơ trên Google Sheets')
    ) {
      return { supported: false, data: null };
    }
    throw new Error(errMsg || 'Lỗi đồng bộ DonViThongBao lên Google Sheets.');
  }
  if (data.type !== 'unit_notice') {
    return { supported: false, data: null };
  }
  return { supported: true, data };
}

function ensureDirs() {
  if (!fs.existsSync(RUNTIME_DIR)) fs.mkdirSync(RUNTIME_DIR, { recursive: true });
  if (UPLOADS_DIR && !fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function getLocalDateString(offsetDays = 0) {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  now.setDate(now.getDate() + offsetDays);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseYMD(dateStr) {
  const [y, m, d] = String(dateStr).split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

function computeStatus(record) {
  if (record.returned) {
    return {
      statusKey: 'returned',
      statusLabel: 'Đã đóng dấu xác nhận trả phép',
      statusColor: 'gray',
      daysRemaining: null,
    };
  }

  const today = parseYMD(getLocalDateString(0));
  const returnDate = parseYMD(record.returnDate);
  const diffDays = Math.round((returnDate.getTime() - today.getTime()) / 86400000);

  if (diffDays < 0) {
    return {
      statusKey: 'overdue',
      statusLabel: 'Quá hạn trả phép (chưa xác nhận đã lên đơn vị)',
      statusColor: 'red',
      daysRemaining: diffDays,
    };
  }
  if (diffDays <= 1) {
    return {
      statusKey: 'warning',
      statusLabel: 'Còn 1 ngày nữa hết phép (cần nhắc nhở)',
      statusColor: 'yellow',
      daysRemaining: diffDays,
    };
  }
  return {
    statusKey: 'active',
    statusLabel: 'Đang trong thời gian phép',
    statusColor: 'green',
    daysRemaining: diffDays,
  };
}

function normalizeRecord(item) {
  return {
    ...item,
    villagePresenceStatus: item.villagePresenceStatus || 'Mới khai báo',
    villagePresenceAt: item.villagePresenceAt || null,
    villageReportedReturn: Boolean(item.villageReportedReturn),
    villageReportedReturnAt: item.villageReportedReturnAt || null,
    returned: Boolean(item.returned),
    disciplineNote: item.disciplineNote || '',
    senderNote: item.senderNote || '',
  };
}

function normalizeUnitNotice(item) {
  return {
    id: item.id || '',
    unit: item.unit || '',
    notifierName: item.notifierName || '',
    notifierPhone: String(item.notifierPhone || '').replace(/^'/, ''),
    fullName: item.fullName || '',
    rankPosition: item.rankPosition || '',
    village: item.village || '',
    leaveType: item.leaveType || 'Nghỉ phép',
    startDate: String(item.startDate || '').replace(/^'/, ''),
    returnDate: String(item.returnDate || '').replace(/^'/, ''),
    permitNumber: item.permitNumber || '',
    permitImageUrl: item.permitImageUrl || null,
    note: item.note || '',
    receivedConfirmed: Boolean(item.receivedConfirmed),
    receivedConfirmedAt: item.receivedConfirmedAt || null,
    receivedConfirmedBy: item.receivedConfirmedBy || '',
    createdAt: item.createdAt || new Date().toISOString(),
  };
}

function readUnitNotices() {
  ensureDirs();
  if (!fs.existsSync(UNIT_NOTICES_FILE)) {
    return [];
  }
  try {
    const raw = fs.readFileSync(UNIT_NOTICES_FILE, 'utf8');
    return JSON.parse(raw).map(normalizeUnitNotice);
  } catch (err) {
    console.error('Failed to read unit-notices.json:', err);
    return [];
  }
}

function writeUnitNotices(items) {
  ensureDirs();
  fs.writeFileSync(UNIT_NOTICES_FILE, JSON.stringify(items, null, 2), 'utf8');
}

function normalizeCompareText(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function findMatchingDeclaration(notice, declarations) {
  const nName = normalizeCompareText(notice.fullName);
  const nPermit = normalizeCompareText(notice.permitNumber);
  const nVillage = normalizeCompareText(notice.village);
  if (!nName) return null;

  return (
    declarations.find((decl) => {
      const dName = normalizeCompareText(decl.fullName);
      if (dName !== nName) return false;
      if (nPermit && normalizeCompareText(decl.permitNumber) === nPermit) return true;
      if (nVillage && normalizeCompareText(decl.village) === nVillage) return true;
      if (notice.startDate && decl.startDate === notice.startDate) return true;
      if (!nPermit && !nVillage && !notice.startDate) return true;
      return false;
    }) || null
  );
}

function seedInitialData() {
  const initial = [
    {
      id: 'LT-2026-0001',
      fullName: 'Hoàng Văn Minh',
      rankPosition: 'Trung sĩ - Tiểu đội trưởng',
      unit: 'Tiểu đoàn 2, Trung đoàn 174, Sư đoàn 316',
      village: 'Thôn Hin Lạn',
      phone: '0984123456',
      leaveType: 'Nghỉ phép năm',
      startDate: getLocalDateString(-4),
      returnDate: getLocalDateString(5),
      permitNumber: 'GP-174/2026',
      permitImageUrl: null,
      villagePresenceStatus: 'Thôn đã nắm',
      villagePresenceAt: new Date(Date.now() - 3 * 86400000).toISOString(),
      villageReportedReturn: false,
      villageReportedReturnAt: null,
      returned: false,
      returnedAt: null,
      confirmedBy: null,
      disciplineNote: 'Chấp hành tốt quy định địa phương, đã trình báo thôn đội trưởng.',
      createdAt: new Date(Date.now() - 4 * 86400000).toISOString(),
    },
    {
      id: 'LT-2026-0002',
      fullName: 'Lý Văn Hùng',
      rankPosition: 'Hạ sĩ - Chiến sĩ',
      unit: 'Tiểu đoàn 1, Trung đoàn 148',
      village: 'Thôn Nặm Chắn',
      phone: '0975654321',
      leaveType: 'Nghỉ tranh thủ',
      startDate: getLocalDateString(-2),
      returnDate: getLocalDateString(1),
      permitNumber: 'GP-148/089',
      permitImageUrl: null,
      villagePresenceStatus: 'Mới khai báo',
      villagePresenceAt: null,
      villageReportedReturn: false,
      villageReportedReturnAt: null,
      returned: false,
      returnedAt: null,
      confirmedBy: null,
      disciplineNote: 'Đã nhắc nhở gia đình chuẩn bị thời gian lên đơn vị đúng hạn.',
      createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    },
    {
      id: 'LT-2026-0003',
      fullName: 'Triệu Quốc Tuấn',
      rankPosition: 'Binh nhất - Chiến sĩ',
      unit: 'Đại đội 3, Tiểu đoàn 5, Lữ đoàn 297',
      village: 'Thôn Tân Phượng',
      phone: '0963222111',
      leaveType: 'Nghỉ phép đặc biệt',
      startDate: getLocalDateString(-5),
      returnDate: getLocalDateString(-2),
      permitNumber: 'GP-297/041',
      permitImageUrl: null,
      villagePresenceStatus: 'Thôn đã nắm',
      villagePresenceAt: new Date(Date.now() - 4 * 86400000).toISOString(),
      villageReportedReturn: true,
      villageReportedReturnAt: new Date(Date.now() - 1 * 86400000).toISOString(),
      returned: false,
      returnedAt: null,
      confirmedBy: null,
      disciplineNote: 'Gia đình báo chiến sĩ đã lên đường trả phép, chờ Ban CHQS xã đóng dấu.',
      createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
    },
    {
      id: 'LT-2026-0004',
      fullName: 'Nông Văn Thành',
      rankPosition: 'Thượng sĩ - Phó trung đội trưởng',
      unit: 'Tiểu đoàn 3, Trung đoàn 98',
      village: 'Thôn Nà Kèn - Nặm Trọ',
      phone: '0912888999',
      leaveType: 'Nghỉ phép năm',
      startDate: getLocalDateString(-1),
      returnDate: getLocalDateString(7),
      permitNumber: 'GP-098/112',
      permitImageUrl: null,
      villagePresenceStatus: 'Mới khai báo',
      villagePresenceAt: null,
      villageReportedReturn: false,
      villageReportedReturnAt: null,
      returned: false,
      returnedAt: null,
      confirmedBy: null,
      disciplineNote: '',
      createdAt: new Date(Date.now() - 1 * 86400000).toISOString(),
    },
    {
      id: 'LT-2026-0005',
      fullName: 'Đặng Văn Long',
      rankPosition: 'Hạ sĩ - Chiến sĩ',
      unit: 'Trung đoàn 82, Quân khu 2',
      village: 'Thôn Bản Pình',
      phone: '0988777666',
      leaveType: 'Nghỉ phép năm',
      startDate: getLocalDateString(-10),
      returnDate: getLocalDateString(-3),
      permitNumber: 'GP-082/019',
      permitImageUrl: null,
      villagePresenceStatus: 'Thôn đã nắm',
      villagePresenceAt: new Date(Date.now() - 9 * 86400000).toISOString(),
      villageReportedReturn: true,
      villageReportedReturnAt: new Date(Date.now() - 3 * 86400000).toISOString(),
      returned: true,
      returnedAt: new Date(Date.now() - 3 * 86400000).toISOString(),
      confirmedBy: 'Cán bộ Ban CHQS xã',
      disciplineNote: 'Chấp hành nghiêm kỷ luật, trả phép đúng thời gian quy định.',
      createdAt: new Date(Date.now() - 10 * 86400000).toISOString(),
    },
  ];
  fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2), 'utf8');
  return initial;
}

function readDeclarations() {
  ensureDirs();
  if (!fs.existsSync(DATA_FILE)) {
    return seedInitialData();
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(raw).map(normalizeRecord);
  } catch (err) {
    console.error('Failed to read declarations.json:', err);
    return [];
  }
}

function writeDeclarations(items) {
  ensureDirs();
  fs.writeFileSync(DATA_FILE, JSON.stringify(items, null, 2), 'utf8');
}

function saveBase64Image(dataUrl, id) {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
  if (!match) return null;
  const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 6 * 1024 * 1024) {
    throw new Error('Ảnh vượt quá dung lượng cho phép (tối đa 6MB).');
  }
  // Trên Vercel Serverless (/var/task là read-only), giữ trực tiếp dạng Base64 Data URL trong bộ nhớ
  // thay vì tạo thư mục uploads trên đĩa (ảnh đã được nén < 500KB ở trình duyệt).
  if (IS_SERVERLESS || !UPLOADS_DIR) {
    return dataUrl;
  }
  try {
    ensureDirs();
    const filename = `${id}-${Date.now()}.${ext}`;
    fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);
    return `/uploads/${filename}`;
  } catch (_) {
    return dataUrl;
  }
}

function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  if (!token) {
    return res.status(401).json({ error: 'Vui lòng đăng nhập để truy cập trang quản lý.' });
  }
  const session = verifyToken(token);
  if (!session) {
    return res.status(401).json({ error: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' });
  }
  req.userRole = session.role;
  req.userRoleLabel = session.roleLabel;
  req.userVillage = session.village;
  next();
}

function requireAdmin(req, res, next) {
  if (req.userRole !== 'admin') {
    return res.status(403).json({ error: 'Chức năng này chỉ dành cho Cán bộ Ban CHQS xã.' });
  }
  next();
}

app.use(express.json({ limit: '10mb' }));
app.use(express.text({ type: 'text/plain', limit: '10mb' }));
app.use((req, res, next) => {
  if (typeof req.body === 'string' && req.body.trim().startsWith('{')) {
    try {
      req.body = JSON.parse(req.body);
    } catch (_) {}
  }
  next();
});
if (UPLOADS_DIR) {
  app.use('/uploads', express.static(UPLOADS_DIR));
}
app.use(express.static(PUBLIC_DIR, { dotfiles: 'allow' }));

// Public config
app.get('/api/config', (req, res) => {
  res.json({
    commune: 'Xã Lâm Thượng',
    command: 'Ban CHQS xã Lâm Thượng',
    villages: VILLAGES,
    leaveTypes: LEAVE_TYPES,
    today: getLocalDateString(0),
    gasConnected: Boolean(getGasUrl()),
    publicBaseUrl: getPublicBaseUrl(),
  });
});

// Admin only: Google Apps Script config & Code.gs viewer
app.get('/api/admin/gas-config', requireAuth, requireAdmin, (req, res) => {
  const gasWebAppUrl = getGasUrl();
  res.json({
    gasWebAppUrl,
    connected: Boolean(gasWebAppUrl),
  });
});

app.put('/api/admin/gas-config', requireAuth, requireAdmin, async (req, res) => {
  try {
    const rawUrl = String((req.body && req.body.gasWebAppUrl) || '').trim();
    if (rawUrl && !/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/i.test(rawUrl)) {
      return res.status(400).json({
        error: 'Đường link không hợp lệ. Vui lòng dán đúng Google Apps Script Web App URL (dạng https://script.google.com/macros/s/.../exec).',
      });
    }

    if (rawUrl) {
      // Test connection via doGet before saving
      const testRes = await fetch(rawUrl, { method: 'GET', redirect: 'follow' });
      const testData = await testRes.json();
      if (!testData || !testData.ok) {
        throw new Error((testData && testData.error) || 'Không thể kết nối tới Google Apps Script URL.');
      }
    }

    saveGasUrl(rawUrl);
    res.json({
      gasWebAppUrl: rawUrl,
      connected: Boolean(rawUrl),
    });
  } catch (err) {
    res.status(400).json({
      error: `Kết nối Google Sheets thất bại: ${err.message}`,
    });
  }
});

app.get('/api/admin/gas-script', requireAuth, requireAdmin, (req, res) => {
  try {
    const code = fs.existsSync(GAS_SCRIPT_FILE) ? fs.readFileSync(GAS_SCRIPT_FILE, 'utf8') : '';
    res.json({ code });
  } catch (err) {
    res.status(500).json({ error: 'Không thể đọc tệp Code.gs.' });
  }
});

// QR Code generator (defaults to official public domain https://banchqs-lamthuong.vercel.app/#khai-bao)
app.get('/api/qr', async (req, res) => {
  try {
    const requestedUrl = String(req.query.url || '').trim();
    const targetUrl = requestedUrl || `${getPublicBaseUrl()}/#khai-bao`;

    const dataUrl = await QRCode.toDataURL(targetUrl, {
      width: 320,
      margin: 2,
      color: { dark: '#1B4D3E', light: '#FFFFFF' },
    });
    res.json({ url: targetUrl, qrDataUrl: dataUrl });
  } catch (err) {
    res.status(500).json({ error: 'Không thể tạo mã QR.' });
  }
});

// 2-level Auth login
app.post('/api/auth/login', (req, res) => {
  const { loginType, password, village } = req.body || {};

  if (loginType === 'village_leader') {
    if (!village || !VILLAGES.includes(village)) {
      return res.status(400).json({ error: 'Vui lòng chọn Thôn.' });
    }
    const expectedCode = VILLAGE_ACCESS_CODES[village];
    if (!password || password !== expectedCode) {
      return res.status(401).json({ error: `Mã truy cập của ${village} không chính xác.` });
    }
    const roleLabel = `Thôn đội trưởng - ${village}`;
    const token = signToken({
      role: 'village_leader',
      roleLabel,
      village,
    });
    return res.json({ token, role: 'village_leader', roleLabel, village });
  }

  // Default: admin (Cán bộ Ban CHQS xã)
  if (!password || password !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Mật khẩu quản trị Ban CHQS xã không chính xác.' });
  }
  const roleLabel = 'Cán bộ Ban CHQS xã';
  const token = signToken({
    role: 'admin',
    roleLabel,
    village: null,
  });
  res.json({ token, role: 'admin', roleLabel, village: null });
});

app.post('/api/auth/logout', (req, res) => {
  res.json({ ok: true });
});

// Public: Submit declaration
app.post('/api/declarations', async (req, res) => {
  try {
    const {
      fullName,
      rankPosition,
      unit,
      village,
      phone,
      leaveType,
      startDate,
      returnDate,
      permitNumber,
      permitImage,
      senderNote,
    } = req.body || {};

    const requiredFields = [
      ['fullName', 'Họ và tên chiến sĩ'],
      ['rankPosition', 'Cấp bậc, chức vụ'],
      ['unit', 'Đơn vị công tác'],
      ['village', 'Thôn cư trú'],
      ['phone', 'Số điện thoại liên hệ'],
      ['leaveType', 'Hình thức nghỉ'],
      ['startDate', 'Ngày bắt đầu nghỉ phép'],
      ['returnDate', 'Ngày phải trả phép'],
      ['permitNumber', 'Số giấy nghỉ phép'],
    ];

    for (const [key, label] of requiredFields) {
      if (!req.body || !String(req.body[key] || '').trim()) {
        return res.status(400).json({ error: `Vui lòng nhập đầy đủ: ${label}.` });
      }
    }

    if (parseYMD(returnDate) < parseYMD(startDate)) {
      return res.status(400).json({ error: 'Ngày phải trả phép không được nhỏ hơn ngày bắt đầu nghỉ phép.' });
    }

    const year = new Date().getFullYear();
    const gasUrl = getGasUrl();

    if (gasUrl) {
      const id = `LT-${year}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      const recordForGas = {
        id,
        fullName: String(fullName).trim(),
        rankPosition: String(rankPosition).trim(),
        unit: String(unit).trim(),
        village: String(village).trim(),
        phone: String(phone).trim(),
        leaveType: String(leaveType).trim(),
        startDate: String(startDate).trim(),
        returnDate: String(returnDate).trim(),
        permitNumber: String(permitNumber).trim(),
        permitImageBase64: permitImage || '',
        villagePresenceStatus: 'Mới khai báo',
        villagePresenceAt: '',
        villageReportedReturn: false,
        villageReportedReturnAt: '',
        returned: false,
        returnedAt: '',
        confirmedBy: '',
        disciplineNote: '',
        createdAt: new Date().toISOString(),
        senderNote: String(senderNote || '').trim(),
      };

      const gasRes = await gasPost({ action: 'create', record: recordForGas });
      const saved = normalizeRecord(gasRes.item || recordForGas);
      if (!saved.senderNote && recordForGas.senderNote) {
        saved.senderNote = recordForGas.senderNote;
      }
      return res.status(201).json({
        ...saved,
        ...computeStatus(saved),
      });
    }

    const items = readDeclarations();
    const seq = String(items.length + 1).padStart(4, '0');
    const id = `LT-${year}-${seq}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    let permitImageUrl = null;
    if (permitImage) {
      permitImageUrl = saveBase64Image(permitImage, id);
    }

    const newRecord = {
      id,
      fullName: String(fullName).trim(),
      rankPosition: String(rankPosition).trim(),
      unit: String(unit).trim(),
      village: String(village).trim(),
      phone: String(phone).trim(),
      leaveType: String(leaveType).trim(),
      startDate: String(startDate).trim(),
      returnDate: String(returnDate).trim(),
      permitNumber: String(permitNumber).trim(),
      permitImageUrl,
      villagePresenceStatus: 'Mới khai báo',
      villagePresenceAt: null,
      villageReportedReturn: false,
      villageReportedReturnAt: null,
      returned: false,
      returnedAt: null,
      confirmedBy: null,
      disciplineNote: '',
      senderNote: String(senderNote || '').trim(),
      createdAt: new Date().toISOString(),
    };

    items.unshift(newRecord);
    writeDeclarations(items);

    res.status(201).json({
      ...newRecord,
      ...computeStatus(newRecord),
    });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Lỗi khi lưu khai báo.' });
  }
});

// Protected: List declarations with role-based scoping
app.get('/api/declarations', requireAuth, async (req, res) => {
  try {
    const { village, status, q } = req.query;
    const gasUrl = getGasUrl();
    const rawItems = gasUrl ? await gasGet() : readDeclarations();

    let scopedItems = rawItems.map((item) => ({
      ...item,
      ...computeStatus(item),
    }));

    // Enforce strict village scope for Thôn đội trưởng
    if (req.userRole === 'village_leader') {
      scopedItems = scopedItems.filter((i) => i.village === req.userVillage);
    }

    const summary = {
      total: scopedItems.length,
      active: scopedItems.filter((i) => i.statusKey === 'active').length,
      warning: scopedItems.filter((i) => i.statusKey === 'warning').length,
      overdue: scopedItems.filter((i) => i.statusKey === 'overdue').length,
      returned: scopedItems.filter((i) => i.statusKey === 'returned').length,
    };

    let filtered = scopedItems;
    if (req.userRole === 'admin' && village && village !== 'all') {
      filtered = filtered.filter((i) => i.village === village);
    }
    if (status && status !== 'all') {
      filtered = filtered.filter((i) => i.statusKey === status);
    }
    if (q && q.trim()) {
      const term = q.trim().toLowerCase();
      filtered = filtered.filter(
        (i) =>
          i.fullName.toLowerCase().includes(term) ||
          i.unit.toLowerCase().includes(term) ||
          i.phone.toLowerCase().includes(term) ||
          i.permitNumber.toLowerCase().includes(term) ||
          i.village.toLowerCase().includes(term) ||
          (i.senderNote || '').toLowerCase().includes(term)
      );
    }

    const priority = { overdue: 0, warning: 1, active: 2, returned: 3 };
    filtered.sort((a, b) => {
      const pDiff = priority[a.statusKey] - priority[b.statusKey];
      if (pDiff !== 0) return pDiff;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    res.json({
      items: filtered,
      summary,
      today: getLocalDateString(0),
      role: req.userRole,
      roleLabel: req.userRoleLabel,
      village: req.userVillage,
      gasConnected: Boolean(gasUrl),
    });
  } catch (err) {
    res.status(502).json({ error: err.message || 'Lỗi đồng bộ dữ liệu.' });
  }
});

// Admin only: Edit declaration record
app.put('/api/declarations/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const {
      fullName,
      rankPosition,
      unit,
      village,
      phone,
      leaveType,
      startDate,
      returnDate,
      permitNumber,
      disciplineNote,
      senderNote,
    } = req.body || {};

    if (!fullName || !rankPosition || !unit || !village || !phone || !leaveType || !startDate || !returnDate || !permitNumber) {
      return res.status(400).json({ error: 'Vui lòng điền đầy đủ các thông tin bắt buộc.' });
    }
    if (parseYMD(returnDate) < parseYMD(startDate)) {
      return res.status(400).json({ error: 'Ngày phải trả phép không được nhỏ hơn ngày bắt đầu nghỉ phép.' });
    }

    const updatedFields = {
      fullName: String(fullName).trim(),
      rankPosition: String(rankPosition).trim(),
      unit: String(unit).trim(),
      village: String(village).trim(),
      phone: String(phone).trim(),
      leaveType: String(leaveType).trim(),
      startDate: String(startDate).trim(),
      returnDate: String(returnDate).trim(),
      permitNumber: String(permitNumber).trim(),
    };
    if (disciplineNote !== undefined) {
      updatedFields.disciplineNote = String(disciplineNote).trim();
    }
    if (senderNote !== undefined) {
      updatedFields.senderNote = String(senderNote).trim();
    }

    if (getGasUrl()) {
      const gasRes = await gasPost({ action: 'update', id: req.params.id, record: updatedFields });
      const saved = normalizeRecord(gasRes.item);
      return res.json({ ...saved, ...computeStatus(saved) });
    }

    const items = readDeclarations();
    const idx = items.findIndex((i) => i.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Không tìm thấy hồ sơ quân nhân.' });
    }

    items[idx] = { ...items[idx], ...updatedFields };
    writeDeclarations(items);

    res.json({
      ...items[idx],
      ...computeStatus(items[idx]),
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Admin only: Delete duplicate declaration record
app.delete('/api/declarations/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    if (getGasUrl()) {
      await gasPost({ action: 'delete', id: req.params.id });
      return res.json({ ok: true });
    }
    const items = readDeclarations();
    const idx = items.findIndex((i) => i.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Không tìm thấy hồ sơ quân nhân.' });
    }
    items.splice(idx, 1);
    writeDeclarations(items);
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Admin only: Stamp confirmation ("Đã đóng dấu xác nhận trả phép")
app.patch('/api/declarations/:id/confirm-return', requireAuth, requireAdmin, async (req, res) => {
  try {
    const nextReturned = req.body && typeof req.body.returned === 'boolean' ? req.body.returned : true;
    const returnedAt = nextReturned ? new Date().toISOString() : null;
    const confirmedBy = nextReturned ? req.userRoleLabel : null;

    if (getGasUrl()) {
      const gasRes = await gasPost({
        action: 'confirmReturn',
        id: req.params.id,
        returned: nextReturned,
        returnedAt: returnedAt || '',
        confirmedBy: confirmedBy || '',
      });
      const saved = normalizeRecord(gasRes.item);
      return res.json({ ...saved, ...computeStatus(saved) });
    }

    const items = readDeclarations();
    const idx = items.findIndex((i) => i.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Không tìm thấy hồ sơ quân nhân.' });
    }

    items[idx].returned = nextReturned;
    items[idx].returnedAt = returnedAt;
    items[idx].confirmedBy = confirmedBy;
    writeDeclarations(items);

    res.json({
      ...items[idx],
      ...computeStatus(items[idx]),
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Village leader (or Admin): Confirm presence in village ("Xác nhận có mặt tại thôn")
app.patch('/api/declarations/:id/village-presence', requireAuth, async (req, res) => {
  try {
    const nowIso = new Date().toISOString();
    if (getGasUrl()) {
      const all = await gasGet();
      const target = all.find((i) => i.id === req.params.id);
      if (!target) return res.status(404).json({ error: 'Không tìm thấy hồ sơ quân nhân.' });
      if (req.userRole === 'village_leader' && target.village !== req.userVillage) {
        return res.status(403).json({ error: 'Bạn chỉ có quyền thao tác với quân nhân thuộc thôn của mình.' });
      }
      const gasRes = await gasPost({ action: 'villagePresence', id: req.params.id, villagePresenceAt: nowIso });
      const saved = normalizeRecord(gasRes.item);
      return res.json({ ...saved, ...computeStatus(saved) });
    }

    const items = readDeclarations();
    const idx = items.findIndex((i) => i.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Không tìm thấy hồ sơ quân nhân.' });
    }
    if (req.userRole === 'village_leader' && items[idx].village !== req.userVillage) {
      return res.status(403).json({ error: 'Bạn chỉ có quyền thao tác với quân nhân thuộc thôn của mình.' });
    }

    items[idx].villagePresenceStatus = 'Thôn đã nắm';
    items[idx].villagePresenceAt = nowIso;
    writeDeclarations(items);

    res.json({
      ...items[idx],
      ...computeStatus(items[idx]),
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Village leader (or Admin): Report soldier returned ("Báo đã trả phép")
app.patch('/api/declarations/:id/village-report-return', requireAuth, async (req, res) => {
  try {
    const nowIso = new Date().toISOString();
    const note = req.body && req.body.disciplineNote !== undefined ? String(req.body.disciplineNote).trim() : undefined;

    if (getGasUrl()) {
      const all = await gasGet();
      const target = all.find((i) => i.id === req.params.id);
      if (!target) return res.status(404).json({ error: 'Không tìm thấy hồ sơ quân nhân.' });
      if (req.userRole === 'village_leader' && target.village !== req.userVillage) {
        return res.status(403).json({ error: 'Bạn chỉ có quyền thao tác với quân nhân thuộc thôn của mình.' });
      }
      const gasRes = await gasPost({
        action: 'villageReportReturn',
        id: req.params.id,
        villageReportedReturnAt: nowIso,
        disciplineNote: note,
      });
      const saved = normalizeRecord(gasRes.item);
      return res.json({ ...saved, ...computeStatus(saved) });
    }

    const items = readDeclarations();
    const idx = items.findIndex((i) => i.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Không tìm thấy hồ sơ quân nhân.' });
    }
    if (req.userRole === 'village_leader' && items[idx].village !== req.userVillage) {
      return res.status(403).json({ error: 'Bạn chỉ có quyền thao tác với quân nhân thuộc thôn của mình.' });
    }

    items[idx].villageReportedReturn = true;
    items[idx].villageReportedReturnAt = nowIso;
    if (note !== undefined) {
      items[idx].disciplineNote = note;
    }
    writeDeclarations(items);

    res.json({
      ...items[idx],
      ...computeStatus(items[idx]),
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Protected: Update village discipline note
app.patch('/api/declarations/:id/note', requireAuth, async (req, res) => {
  try {
    const note = String((req.body && req.body.disciplineNote) || '').trim();

    if (getGasUrl()) {
      const all = await gasGet();
      const target = all.find((i) => i.id === req.params.id);
      if (!target) return res.status(404).json({ error: 'Không tìm thấy hồ sơ quân nhân.' });
      if (req.userRole === 'village_leader' && target.village !== req.userVillage) {
        return res.status(403).json({ error: 'Bạn chỉ có quyền cập nhật ghi chú cho quân nhân thuộc thôn của mình.' });
      }
      const gasRes = await gasPost({ action: 'updateNote', id: req.params.id, disciplineNote: note });
      const saved = normalizeRecord(gasRes.item);
      return res.json({ ...saved, ...computeStatus(saved) });
    }

    const items = readDeclarations();
    const idx = items.findIndex((i) => i.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Không tìm thấy hồ sơ quân nhân.' });
    }
    if (req.userRole === 'village_leader' && items[idx].village !== req.userVillage) {
      return res.status(403).json({ error: 'Bạn chỉ có quyền cập nhật ghi chú cho quân nhân thuộc thôn của mình.' });
    }

    items[idx].disciplineNote = note;
    writeDeclarations(items);

    res.json({
      ...items[idx],
      ...computeStatus(items[idx]),
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Admin only: Export Excel (.xlsx)
app.get('/api/export-excel', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { village, status } = req.query;
    const rawItems = getGasUrl() ? await gasGet() : readDeclarations();
    let items = rawItems.map((item) => ({
      ...item,
      ...computeStatus(item),
    }));

  if (village && village !== 'all') {
    items = items.filter((i) => i.village === village);
  }
  if (status && status !== 'all') {
    items = items.filter((i) => i.statusKey === status);
  }

  const rows = items.map((item, idx) => ({
    'STT': idx + 1,
    'Mã khai báo': item.id,
    'Họ và tên chiến sĩ': item.fullName,
    'Cấp bậc, chức vụ': item.rankPosition,
    'Đơn vị công tác': item.unit,
    'Thôn cư trú': item.village,
    'Số điện thoại': item.phone,
    'Hình thức nghỉ': item.leaveType,
    'Ngày bắt đầu nghỉ phép': item.startDate,
    'Ngày phải trả phép': item.returnDate,
    'Số giấy nghỉ phép': item.permitNumber,
    'Trạng thái nắm của thôn': item.villagePresenceStatus,
    'Thôn báo đã trả phép': item.villageReportedReturn ? 'Đã báo trả phép' : 'Chưa báo',
    'Trạng thái phép': item.statusLabel,
    'Đã đóng dấu xác nhận trả phép': item.returned ? 'Đã đóng dấu' : 'Chưa đóng dấu',
    'Thời gian đóng dấu': item.returnedAt ? new Date(item.returnedAt).toLocaleString('vi-VN') : '',
    'Người xác nhận': item.confirmedBy || '',
    'Ghi chú / Nội dung gửi Ban CHQS xã': item.senderNote || '',
    'Nhận xét chấp hành kỷ luật của thôn': item.disciplineNote || '',
    'Thời gian khai báo': new Date(item.createdAt).toLocaleString('vi-VN'),
  }));

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = [
    { wch: 5 },
    { wch: 18 },
    { wch: 22 },
    { wch: 24 },
    { wch: 30 },
    { wch: 22 },
    { wch: 14 },
    { wch: 18 },
    { wch: 16 },
    { wch: 16 },
    { wch: 16 },
    { wch: 18 },
    { wch: 18 },
    { wch: 36 },
    { wch: 20 },
    { wch: 20 },
    { wch: 22 },
    { wch: 36 },
    { wch: 38 },
    { wch: 20 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'QuanNhanNghiPhep');
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

  const fileDate = getLocalDateString(0);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="Quan-nhan-nghi-phep-Lam-Thuong-${fileDate}.xlsx"`);
    res.send(buf);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Lỗi xuất file Excel.' });
  }
});

// ==================== ĐƠN VỊ THÔNG BÁO PHÉP ====================
// Public: Unit submits advance leave/pass notice
app.post('/api/unit-notices', async (req, res) => {
  try {
    const {
      unit,
      notifierName,
      notifierPhone,
      fullName,
      rankPosition,
      village,
      leaveType,
      startDate,
      returnDate,
      permitNumber,
      permitImage,
      note,
    } = req.body || {};

    const requiredFields = [
      ['unit', 'Đơn vị giải quyết phép/tranh thủ'],
      ['notifierName', 'Cán bộ/Người thông báo'],
      ['notifierPhone', 'Số điện thoại liên hệ của đơn vị'],
      ['fullName', 'Họ tên quân nhân'],
    ];

    for (const [key, label] of requiredFields) {
      if (!req.body || !String(req.body[key] || '').trim()) {
        return res.status(400).json({ error: `Vui lòng nhập đầy đủ: ${label}.` });
      }
    }

    if (startDate && returnDate && parseYMD(returnDate) < parseYMD(startDate)) {
      return res.status(400).json({ error: 'Đến ngày không được nhỏ hơn Từ ngày.' });
    }

    const year = new Date().getFullYear();
    const id = `DV-${year}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const createdAt = new Date().toISOString();

    const baseRecord = {
      id,
      unit: String(unit).trim(),
      notifierName: String(notifierName).trim(),
      notifierPhone: String(notifierPhone).trim(),
      fullName: String(fullName).trim(),
      rankPosition: String(rankPosition || '').trim(),
      village: String(village || '').trim(),
      leaveType: String(leaveType || 'Nghỉ phép').trim(),
      startDate: String(startDate || '').trim(),
      returnDate: String(returnDate || '').trim(),
      permitNumber: String(permitNumber || '').trim(),
      note: String(note || '').trim(),
      receivedConfirmed: false,
      receivedConfirmedAt: '',
      receivedConfirmedBy: '',
      createdAt,
    };

    if (getGasUrl()) {
      const gasAttempt = await gasPostUnitNotice({
        action: 'createUnitNotice',
        record: {
          ...baseRecord,
          permitImageBase64: permitImage || '',
        },
      });
      if (gasAttempt.supported) {
        const saved = normalizeUnitNotice(gasAttempt.data.item || baseRecord);
        return res.status(201).json({
          ...saved,
          storageMode: 'google_sheets',
          emailSent: Boolean(gasAttempt.data.emailSent),
          emailError: gasAttempt.data.emailError || '',
        });
      }
    }

    let permitImageUrl = null;
    if (permitImage) {
      permitImageUrl = saveBase64Image(permitImage, id);
    }

    const localRecord = normalizeUnitNotice({
      ...baseRecord,
      permitImageUrl,
    });

    const items = readUnitNotices();
    items.unshift(localRecord);
    writeUnitNotices(items);

    res.status(201).json({
      ...localRecord,
      storageMode: getGasUrl() ? 'local_fallback' : 'local',
    });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Lỗi khi gửi thông báo từ đơn vị.' });
  }
});

// Protected: List unit notices (scoped for village_leader, full for admin)
app.get('/api/unit-notices', requireAuth, async (req, res) => {
  try {
    const { village, leaveType, q } = req.query;
    const gasUrl = getGasUrl();

    let rawItems = [];
    let storageMode = 'local';

    if (gasUrl) {
      const gasResult = await gasGetUnitNotices();
      if (gasResult.supported) {
        rawItems = gasResult.items;
        storageMode = 'google_sheets';
      } else {
        rawItems = readUnitNotices();
        storageMode = 'local_fallback';
      }
    } else {
      rawItems = readUnitNotices();
      storageMode = 'local';
    }

    let declarations = [];
    try {
      declarations = gasUrl ? await gasGet() : readDeclarations();
    } catch (_) {
      declarations = [];
    }

    let scoped = rawItems.map((item) => {
      const matched = findMatchingDeclaration(item, declarations);
      return {
        ...item,
        matchedDeclaration: Boolean(matched),
        matchedDeclarationId: matched ? matched.id : null,
      };
    });

    if (req.userRole === 'village_leader') {
      scoped = scoped.filter((i) => i.village === req.userVillage);
    }

    const summary = {
      total: scoped.length,
      confirmed: scoped.filter((i) => i.receivedConfirmed).length,
      pending: scoped.filter((i) => !i.receivedConfirmed).length,
      matched: scoped.filter((i) => i.matchedDeclaration).length,
    };

    let filtered = scoped;
    if (req.userRole === 'admin' && village && village !== 'all') {
      filtered = filtered.filter((i) => i.village === village);
    }
    if (leaveType && leaveType !== 'all') {
      filtered = filtered.filter((i) => i.leaveType === leaveType);
    }
    if (q && q.trim()) {
      const term = q.trim().toLowerCase();
      filtered = filtered.filter(
        (i) =>
          i.unit.toLowerCase().includes(term) ||
          i.notifierName.toLowerCase().includes(term) ||
          i.notifierPhone.toLowerCase().includes(term) ||
          i.fullName.toLowerCase().includes(term) ||
          i.permitNumber.toLowerCase().includes(term) ||
          i.village.toLowerCase().includes(term) ||
          (i.note || '').toLowerCase().includes(term)
      );
    }

    filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    res.json({
      items: filtered,
      summary,
      storageMode,
      gasConnected: Boolean(gasUrl),
    });
  } catch (err) {
    res.status(502).json({ error: err.message || 'Lỗi tải danh sách Đơn vị thông báo phép.' });
  }
});

// Admin only: Toggle Ban CHQS xã received/verified confirmation on a unit notice
app.patch('/api/unit-notices/:id/confirm', requireAuth, requireAdmin, async (req, res) => {
  try {
    const nextConfirmed = req.body && typeof req.body.receivedConfirmed === 'boolean' ? req.body.receivedConfirmed : true;
    const confirmedAt = nextConfirmed ? new Date().toISOString() : '';
    const confirmedBy = nextConfirmed ? req.userRoleLabel : '';

    if (getGasUrl()) {
      const gasAttempt = await gasPostUnitNotice({
        action: 'confirmUnitNotice',
        id: req.params.id,
        receivedConfirmed: nextConfirmed,
        receivedConfirmedAt: confirmedAt,
        receivedConfirmedBy: confirmedBy,
      });
      if (gasAttempt.supported) {
        return res.json(normalizeUnitNotice(gasAttempt.data.item));
      }
    }

    const items = readUnitNotices();
    const idx = items.findIndex((i) => i.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Không tìm thấy thông báo đơn vị.' });
    }
    items[idx].receivedConfirmed = nextConfirmed;
    items[idx].receivedConfirmedAt = confirmedAt || null;
    items[idx].receivedConfirmedBy = confirmedBy;
    writeUnitNotices(items);
    res.json(items[idx]);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Admin only: Delete a unit notice
app.delete('/api/unit-notices/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    if (getGasUrl()) {
      const gasAttempt = await gasPostUnitNotice({
        action: 'deleteUnitNotice',
        id: req.params.id,
      });
      if (gasAttempt.supported) {
        return res.json({ ok: true });
      }
    }

    const items = readUnitNotices();
    const idx = items.findIndex((i) => i.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Không tìm thấy thông báo đơn vị.' });
    }
    items.splice(idx, 1);
    writeUnitNotices(items);
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Admin only: Export Unit Notices Excel (.xlsx)
app.get('/api/unit-notices/export-excel', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { village, leaveType } = req.query;
    const gasUrl = getGasUrl();
    let items = [];
    if (gasUrl) {
      const gasResult = await gasGetUnitNotices();
      items = gasResult.supported ? gasResult.items : readUnitNotices();
    } else {
      items = readUnitNotices();
    }

    if (village && village !== 'all') {
      items = items.filter((i) => i.village === village);
    }
    if (leaveType && leaveType !== 'all') {
      items = items.filter((i) => i.leaveType === leaveType);
    }

    const rows = items.map((item, idx) => ({
      'STT': idx + 1,
      'Mã thông báo': item.id,
      'Đơn vị giải quyết phép/tranh thủ': item.unit,
      'Cán bộ/Người thông báo': item.notifierName,
      'SĐT liên hệ của đơn vị': item.notifierPhone,
      'Họ tên quân nhân': item.fullName,
      'Cấp bậc/Chức vụ': item.rankPosition || '',
      'Thôn/Bản về nghỉ': item.village || '',
      'Loại': item.leaveType,
      'Từ ngày': item.startDate || '',
      'Đến ngày': item.returnDate || '',
      'Số giấy phép/Quyết định': item.permitNumber || '',
      'Trạng thái tiếp nhận': item.receivedConfirmed ? 'Đã tiếp nhận' : 'Mới nhận',
      'Ghi chú / Nội dung gửi Ban CHQS xã': item.note || '',
      'Thời gian thông báo': new Date(item.createdAt).toLocaleString('vi-VN'),
    }));

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [
      { wch: 5 },
      { wch: 16 },
      { wch: 30 },
      { wch: 24 },
      { wch: 16 },
      { wch: 22 },
      { wch: 22 },
      { wch: 22 },
      { wch: 14 },
      { wch: 14 },
      { wch: 14 },
      { wch: 20 },
      { wch: 18 },
      { wch: 28 },
      { wch: 20 },
    ];
    XLSX.utils.book_append_sheet(wb, ws, 'DonViThongBao');
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    const fileDate = getLocalDateString(0);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="Don-vi-thong-bao-phep-Lam-Thuong-${fileDate}.xlsx"`);
    res.send(buf);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Lỗi xuất Excel Đơn vị thông báo phép.' });
  }
});

if (require.main === module) {
  app.listen(PORT, () => {
    ensureDirs();
    readDeclarations();
    console.log(`Server Ban CHQS xa Lam Thuong dang chay tai http://localhost:${PORT}`);
  });
}

module.exports = app;
