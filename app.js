/**
 * EcoScan AI — Main Vanilla JavaScript Application (Pure HTML/CSS/JS)
 * พร้อมระบบล็อกอิน (User / Admin) และระบบหลังบ้าน (Admin Backend Panel)
 */
import { WASTE_CATEGORIES, evaluateWasteImage } from './ai-engine.js';
import {
  cloudDeleteReward,
  cloudDeleteSubmission,
  cloudInsertSubmission,
  cloudSaveBackendConfig,
  cloudUpsertReward,
  cloudUpsertUser,
  cloudUpsertVoucher,
  getSavedSupabaseCreds,
  pullFullStateFromCloud,
  pushEntireLocalStateToCloud,
  saveLocalSupabaseCreds,
} from './db.js?v=4';

const STORAGE_KEY = 'ecoscan_ai_html_v3';

const DEFAULT_REWARDS = [
  {
    id: 'rew-coffee-30',
    titleTh: 'ส่วนลดเครื่องดื่ม 30 บาท (นำแก้วมาเอง)',
    partnerTh: 'GreenBrew Café',
    descriptionTh: 'ใช้เป็นส่วนลดเครื่องดื่มทุกเมนูที่ร้านกาแฟพันธมิตรรักษ์โลกทั่วประเทศ',
    category: 'voucher',
    pointsCost: 80,
    stock: 48,
    badgeTh: 'ยอดนิยม',
    accentGradient: 'from-emerald-500 to-teal-600',
    icon: 'coffee',
  },
  {
    id: 'rew-transit-50',
    titleTh: 'คูปองเติมเงินรถไฟฟ้า 50 บาท',
    partnerTh: 'EcoTransit Pass',
    descriptionTh: 'สนับสนุนการเดินทางคาร์บอนต่ำ ใช้เติมบัตรรถไฟฟ้า BTS / MRT ที่ร่วมรายการ',
    category: 'transit',
    pointsCost: 150,
    stock: 25,
    badgeTh: 'คุ้มค่า',
    accentGradient: 'from-sky-500 to-blue-600',
    icon: 'train',
  },
  {
    id: 'rew-mangrove-1',
    titleTh: 'บริจาคปลูกป่าชายเลน 1 ต้น ในชื่อคุณ',
    partnerTh: 'มูลนิธิฟื้นฟูชายฝั่งไทย',
    descriptionTh: 'ช่วยดูดซับ CO₂ ได้เฉลี่ย 10 กก./ปี พร้อมรับใบประกาศนียบัตรดิจิทัล',
    category: 'donation',
    pointsCost: 120,
    stock: 999,
    badgeTh: 'ลดคาร์บอน',
    accentGradient: 'from-green-600 to-emerald-700',
    icon: 'tree-pine',
  },
  {
    id: 'rew-tote-bag',
    titleTh: 'กระเป๋าผ้าแคนวาสจากขวด PET รีไซเคิล',
    partnerTh: 'EcoScan Official Store',
    descriptionTh: 'ผลิตจากเส้นใยขวดพลาสติกรีไซเคิล 12 ขวด แข็งแรง ซักได้ ใช้แทนถุงพลาสติก',
    category: 'eco_goods',
    pointsCost: 220,
    stock: 14,
    accentGradient: 'from-amber-500 to-orange-600',
    icon: 'shopping-bag',
  },
  {
    id: 'rew-mart-50',
    titleTh: 'คูปองส่วนลดซูเปอร์มาร์เก็ต 50 บาท',
    partnerTh: 'FreshMart Thailand',
    descriptionTh: 'ใช้ลดราคาสินค้าอุปโภคบริโภคเมื่อซื้อครบ 200 บาทขึ้นไป',
    category: 'voucher',
    pointsCost: 160,
    stock: 32,
    accentGradient: 'from-violet-500 to-purple-600',
    icon: 'shopping-cart',
  },
  {
    id: 'rew-tumbler',
    titleTh: 'กระบอกน้ำสเตนเลสเก็บอุณหภูมิ 500 ml',
    partnerTh: 'EcoScan Official Store',
    descriptionTh: 'เก็บความเย็นนาน 12 ชม. ลดการใช้แก้วพลาสติกแบบใช้ครั้งเดียวทิ้ง',
    category: 'eco_goods',
    pointsCost: 380,
    stock: 9,
    badgeTh: 'จำนวนจำกัด',
    accentGradient: 'from-cyan-600 to-teal-700',
    icon: 'cup-soda',
  },
  {
    id: 'rew-ev-charge',
    titleTh: 'เครดิตชาร์จรถไฟฟ้า EV 60 บาท',
    partnerTh: 'VoltGreen Station',
    descriptionTh: 'แลกรับเครดิตชาร์จไฟสำหรับรถยนต์หรือมอเตอร์ไซค์ไฟฟ้า ณ สถานีที่ร่วมรายการ',
    category: 'transit',
    pointsCost: 190,
    stock: 20,
    accentGradient: 'from-lime-600 to-emerald-600',
    icon: 'zap',
  },
  {
    id: 'rew-mystery-box',
    titleTh: 'กล่องสุ่มสินค้ารักษ์โลก Eco Box',
    partnerTh: 'GreenCraft Community',
    descriptionTh: 'รวมผลิตภัณฑ์อัพไซเคิลจากชุมชนท้องถิ่น เช่น สมุดกระดาษรีไซเคิล สบู่ธรรมชาติ',
    category: 'eco_goods',
    pointsCost: 300,
    stock: 7,
    accentGradient: 'from-rose-500 to-pink-600',
    icon: 'gift',
  },
];

const ECO_MISSIONS = [
  {
    id: 'mission-first-scan',
    titleTh: 'เริ่มต้นเส้นทางรักษ์โลก',
    descriptionTh: 'สแกนและยืนยันเก็บขยะชิ้นแรกของคุณ',
    rewardPoints: 30,
    target: 1,
    unitTh: 'ชิ้น',
    type: 'total_items',
  },
  {
    id: 'mission-recycle-3',
    titleTh: 'นักคัดแยกมือโปร',
    descriptionTh: 'เก็บขยะรีไซเคิล (พลาสติก/กระป๋อง/กระดาษ/แก้ว/E-Waste) ครบ 3 ชิ้น',
    rewardPoints: 60,
    target: 3,
    unitTh: 'ชิ้น',
    type: 'recyclable_items',
  },
  {
    id: 'mission-co2-300',
    titleTh: 'ผู้พิทักษ์อากาศบริสุทธิ์',
    descriptionTh: 'ช่วยลดการปล่อยก๊าซ CO₂ สะสมครบ 300 กรัม',
    rewardPoints: 50,
    target: 300,
    unitTh: 'กรัม CO₂',
    type: 'co2_grams',
  },
  {
    id: 'mission-points-250',
    titleTh: 'สะสมแต้ม Eco Warrior',
    descriptionTh: 'สะสมคะแนนรักษ์โลกรวมตลอดกาลครบ 250 แต้ม',
    rewardPoints: 80,
    target: 250,
    unitTh: 'แต้ม',
    type: 'lifetime_points',
  },
];

const ECO_LEVELS = [
  { level: 1, nameTh: 'เมล็ดพันธุ์สีเขียว', minPoints: 0, badge: '🌱' },
  { level: 2, nameTh: 'ต้นกล้ารักษ์โลก', minPoints: 120, badge: '🌿' },
  { level: 3, nameTh: 'ผู้พิทักษ์สิ่งแวดล้อม', minPoints: 300, badge: '🌳' },
  { level: 4, nameTh: 'Eco Champion', minPoints: 600, badge: '🏆' },
  { level: 5, nameTh: 'ฮีโร่โลกสีเขียว', minPoints: 1000, badge: '🌍' },
];

const COMMUNITY_LEADERBOARD = [
  { id: 'bot-1', name: 'พิมพ์ชนก รักษ์ป่า', avatarEmoji: '🦊', lifetimePoints: 940, itemsCount: 31, co2Kg: 4.12 },
  { id: 'bot-2', name: 'ธนกฤต กรีนไลฟ์', avatarEmoji: '🐢', lifetimePoints: 725, itemsCount: 24, co2Kg: 3.05 },
  { id: 'bot-3', name: 'ณัฐณิชา อีโค', avatarEmoji: '🐼', lifetimePoints: 510, itemsCount: 18, co2Kg: 2.28 },
  { id: 'bot-4', name: 'ภูริพัฒน์ แยกขยะไว', avatarEmoji: '🦉', lifetimePoints: 265, itemsCount: 10, co2Kg: 1.19 },
  { id: 'bot-5', name: 'กานต์ธีรา ใจสีเขียว', avatarEmoji: '🐝', lifetimePoints: 135, itemsCount: 5, co2Kg: 0.62 },
];

const SAMPLE_WASTE_PRESETS = [
  {
    id: 'sample-pet',
    labelTh: 'ขวดน้ำ PET ใส',
    category: 'plastic_pet',
    hintKey: 'pet-bottle-clean',
    bgGradient: ['#E0F2FE', '#BAE6FD'],
    accentColor: '#0284C7',
    emoji: '🧴',
    subtitleTh: 'บีบแบนแล้ว ล้างสะอาด',
  },
  {
    id: 'sample-can',
    labelTh: 'กระป๋องอะลูมิเนียม',
    category: 'aluminum_can',
    hintKey: 'aluminum-can-clean',
    bgGradient: ['#FEF3C7', '#FDE68A'],
    accentColor: '#D97706',
    emoji: '🥫',
    subtitleTh: 'กระป๋องน้ำอัดลมเปล่า',
  },
  {
    id: 'sample-box',
    labelTh: 'กล่องลังกระดาษ',
    category: 'paper_cardboard',
    hintKey: 'cardboard-box',
    bgGradient: ['#FFEDD5', '#FED7AA'],
    accentColor: '#EA580C',
    emoji: '📦',
    subtitleTh: 'พับแบน แกะเทปกาวแล้ว',
  },
  {
    id: 'sample-ewaste',
    labelTh: 'สายชาร์จ / E-Waste',
    category: 'ewaste',
    hintKey: 'ewaste-charger',
    bgGradient: ['#FFE4E6', '#FECDD3'],
    accentColor: '#E11D48',
    emoji: '🔌',
    subtitleTh: 'อุปกรณ์อิเล็กทรอนิกส์เสีย',
  },
];

const AVATAR_OPTIONS = ['🌱', '🌿', '🦊', '🐢', '🐼', '🦉', '🐝', '🌍', '👑'];

// ==================== DEFAULT SCORING & DB STATE ====================
function buildDefaultScoringRules() {
  const categories = {};
  for (const [id, meta] of Object.entries(WASTE_CATEGORIES)) {
    categories[id] = {
      basePoints: meta.basePoints,
      co2PerItemGrams: meta.co2PerItemGrams,
    };
  }
  return {
    cleanBonusExcellent: 10,
    cleanBonusGood: 5,
    categories,
  };
}

/** Lightweight salted password hash (for local demo DB persistence) */
async function hashPassword(password) {
  const salted = `ecoscan_salt_v1::${password}`;
  try {
    const data = new TextEncoder().encode(salted);
    const buf = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    return `plain:${salted}`;
  }
}

function getDefaultState() {
  return {
    currentUserId: null, // เริ่มต้นยังไม่ล็อกอิน เพื่อให้ทดลองเข้าสู่ระบบ Admin / User ได้ชัด
    users: [
      {
        id: 'usr-admin',
        username: 'admin',
        passwordPlainSeed: 'admin1234',
        passwordHash: null,
        role: 'admin',
        name: 'ผู้ดูแลระบบ (Admin)',
        avatarEmoji: '👑',
        pointsBalance: 500,
        lifetimePoints: 500,
        claimedMissionIds: [],
        createdAt: new Date().toISOString(),
      },
      {
        id: 'usr-demo',
        username: 'user',
        passwordPlainSeed: 'user1234',
        passwordHash: null,
        role: 'user',
        name: 'สมาชิก EcoScan',
        avatarEmoji: '🌱',
        pointsBalance: 120,
        lifetimePoints: 120,
        claimedMissionIds: [],
        createdAt: new Date().toISOString(),
      },
    ],
    submissions: [],
    vouchers: [],
    rewards: structuredClone(DEFAULT_REWARDS),
    backendConfig: {
      siteName: 'EcoScan',
      siteTagline: 'เก็บขยะประเมินแต้มด้วย Vision AI',
      enableAntiDuplicate: true,
      welcomeBonusPoints: 120,
      aiSettings: {
        mode: 'auto', // 'auto' | 'clip' | 'gemini'
        geminiApiKey: '',
        geminiModel: 'gemini-2.5-flash',
      },
      scoringRules: buildDefaultScoringRules(),
    },
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw);
    const defaults = getDefaultState();
    return {
      currentUserId: parsed.currentUserId || null,
      users: Array.isArray(parsed.users) && parsed.users.length > 0 ? parsed.users : defaults.users,
      submissions: Array.isArray(parsed.submissions) ? parsed.submissions : [],
      vouchers: Array.isArray(parsed.vouchers) ? parsed.vouchers : [],
      rewards: Array.isArray(parsed.rewards) ? parsed.rewards : defaults.rewards,
      backendConfig: {
        ...defaults.backendConfig,
        ...(parsed.backendConfig || {}),
        aiSettings: {
          ...defaults.backendConfig.aiSettings,
          ...(parsed.backendConfig?.aiSettings || {}),
        },
        scoringRules: {
          ...defaults.backendConfig.scoringRules,
          ...(parsed.backendConfig?.scoringRules || {}),
          categories: {
            ...defaults.backendConfig.scoringRules.categories,
            ...(parsed.backendConfig?.scoringRules?.categories || {}),
          },
        },
      },
    };
  } catch {
    return getDefaultState();
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    state.submissions = state.submissions.slice(0, 25);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }
}

let state = loadState();
let activeTab = 'scanner';
let rewardsSubView = 'store';
let selectedRewardCategory = 'all';
let adminSubTab = 'system'; // 'system' | 'scoring' | 'rewards' | 'moderation' | 'users' | 'cloud'
let authModalMode = 'login';
let regDraftAvatar = '🌱';
let profileDraftAvatar = '🌱';

const cloudStatus = {
  connected: false,
  syncing: false,
  lastSyncedAt: null,
  error: null,
  source: 'none',
};

function runCloudWrite(fn) {
  if (!cloudStatus.connected) return;
  void Promise.resolve()
    .then(fn)
    .catch((err) => {
      cloudStatus.error = err?.message || 'ซิงก์ข้อมูลขึ้นคลาวด์ไม่สำเร็จ';
      showToast(`⚠️ ซิงก์ Supabase ไม่สำเร็จ: ${cloudStatus.error}`);
    });
}

async function syncFromCloud(silent = true) {
  const creds = getSavedSupabaseCreds();
  cloudStatus.source = creds.source;
  if (!creds.url || !creds.anonKey) {
    cloudStatus.connected = false;
    cloudStatus.syncing = false;
    cloudStatus.error = null;
    renderNavbar();
    return false;
  }

  cloudStatus.syncing = true;
  cloudStatus.error = null;
  renderNavbar();

  try {
    await ensureSeededPasswordHashes();
    const defaults = getDefaultState();
    for (const u of defaults.users) {
      if (!u.passwordHash && u.passwordPlainSeed) {
        u.passwordHash = await hashPassword(u.passwordPlainSeed);
        delete u.passwordPlainSeed;
      }
    }

    const res = await pullFullStateFromCloud(defaults);
    if (res.connected) {
      if (Array.isArray(res.users) && res.users.length > 0) state.users = res.users;
      if (Array.isArray(res.rewards)) state.rewards = res.rewards;
      if (Array.isArray(res.submissions)) state.submissions = res.submissions;
      if (Array.isArray(res.vouchers)) state.vouchers = res.vouchers;
      if (res.backendConfig) {
        state.backendConfig = {
          ...defaults.backendConfig,
          ...res.backendConfig,
          aiSettings: {
            ...defaults.backendConfig.aiSettings,
            ...(res.backendConfig.aiSettings || {}),
          },
          scoringRules: {
            ...defaults.backendConfig.scoringRules,
            ...(res.backendConfig.scoringRules || {}),
            categories: {
              ...defaults.backendConfig.scoringRules.categories,
              ...(res.backendConfig.scoringRules?.categories || {}),
            },
          },
        };
      }
      if (state.currentUserId && !state.users.some((u) => u.id === state.currentUserId)) {
        state.currentUserId = null;
      }
      cloudStatus.connected = true;
      cloudStatus.lastSyncedAt = new Date().toISOString();
      cloudStatus.error = null;
      saveState();
      if (!silent) showToast('ซิงก์ข้อมูลล่าสุดจาก Supabase Cloud เรียบร้อยแล้ว!');
      return true;
    }
    cloudStatus.connected = false;
    return false;
  } catch (err) {
    cloudStatus.connected = false;
    cloudStatus.error = err?.message || 'เชื่อมต่อ Supabase ไม่สำเร็จ';
    if (!silent) showToast(`⚠️ ${cloudStatus.error}`);
    return false;
  } finally {
    cloudStatus.syncing = false;
    renderAll();
  }
}

// Scanner transient state
const scanner = {
  imageDataUrl: null,
  imageHash: null,
  sampleHintKey: null,
  isAnalyzing: false,
  analysisError: null,
  evaluation: null,
  isDuplicate: false,
  claimedSuccess: false,
  cameraStream: null,
};

// ==================== HELPERS ====================
function getCurrentUser() {
  if (!state.currentUserId) return null;
  return state.users.find((u) => u.id === state.currentUserId) || null;
}

function isAdmin() {
  const user = getCurrentUser();
  return user?.role === 'admin';
}

function getCategoryPoints(catId) {
  return (
    state.backendConfig.scoringRules?.categories?.[catId]?.basePoints ??
    WASTE_CATEGORIES[catId]?.basePoints ??
    10
  );
}

function getCategoryCo2(catId) {
  return (
    state.backendConfig.scoringRules?.categories?.[catId]?.co2PerItemGrams ??
    WASTE_CATEGORIES[catId]?.co2PerItemGrams ??
    50
  );
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function refreshIcons() {
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

function getEcoLevel(lifetimePoints) {
  let current = ECO_LEVELS[0];
  let next = ECO_LEVELS[1] || null;
  for (let i = 0; i < ECO_LEVELS.length; i++) {
    if (lifetimePoints >= ECO_LEVELS[i].minPoints) {
      current = ECO_LEVELS[i];
      next = ECO_LEVELS[i + 1] || null;
    }
  }
  const progressPercent = next
    ? Math.min(
        100,
        Math.round(((lifetimePoints - current.minPoints) / (next.minPoints - current.minPoints)) * 100),
      )
    : 100;
  return { current, next, progressPercent };
}

async function computeImageHash(dataUrl) {
  try {
    const data = new TextEncoder().encode(dataUrl);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    return `hash-${dataUrl.length}-${dataUrl.slice(30, 80)}`;
  }
}

function compressImageToDataUrl(fileOrBlob, maxDimension = 640) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์ภาพได้'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('ไฟล์นี้ไม่ใช่รูปภาพที่รองรับ'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(reader.result);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.74));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(fileOrBlob);
  });
}

function generateSampleWasteImage(preset) {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 480;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  const grad = ctx.createLinearGradient(0, 0, 640, 480);
  grad.addColorStop(0, preset.bgGradient[0]);
  grad.addColorStop(1, preset.bgGradient[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 640, 480);

  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.arc(320, 210, 128, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = preset.accentColor;
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.arc(320, 210, 142, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.font = '120px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(preset.emoji, 320, 214);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.beginPath();
  ctx.roundRect(24, 24, 210, 36, 18);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 15px "Noto Sans Thai", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SAMPLE PHOTO • TEST', 42, 43);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.beginPath();
  ctx.roundRect(120, 365, 400, 82, 20);
  ctx.fill();

  ctx.fillStyle = '#0F172A';
  ctx.font = '700 24px "Noto Sans Thai", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(preset.labelTh, 320, 398);

  ctx.fillStyle = '#475569';
  ctx.font = '500 16px "Noto Sans Thai", sans-serif';
  ctx.fillText(preset.subtitleTh, 320, 427);

  return canvas.toDataURL('image/png');
}

function generateVoucherCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const block = (n) =>
    Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `ECO-${block(4)}-${block(4)}`;
}

let toastTimer = null;
function showToast(msg) {
  const box = document.getElementById('toast-container');
  const txt = document.getElementById('toast-text');
  if (!box || !txt) return;
  txt.textContent = msg;
  box.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.add('hidden'), 3400);
}

/** Migrate seeded plaintext demo passwords to SHA-256 hashes once */
async function ensureSeededPasswordHashes() {
  let changed = false;
  for (const user of state.users) {
    if (!user.passwordHash && user.passwordPlainSeed) {
      user.passwordHash = await hashPassword(user.passwordPlainSeed);
      delete user.passwordPlainSeed;
      changed = true;
    }
  }
  if (changed) saveState();
}

// ==================== AUTH MODAL & SESSION ====================
function showAuthError(msg) {
  const box = document.getElementById('auth-error-box');
  if (!msg) {
    box.classList.add('hidden');
    box.textContent = '';
    return;
  }
  box.textContent = msg;
  box.classList.remove('hidden');
}

function renderRegAvatarPicker() {
  const el = document.getElementById('reg-avatar-picker');
  el.innerHTML = AVATAR_OPTIONS.filter((e) => e !== '👑')
    .map(
      (emoji) => `
      <button type="button" data-reg-avatar="${emoji}" class="reg-av-btn flex h-9 w-9 items-center justify-center rounded-xl border text-base transition ${
        regDraftAvatar === emoji
          ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-200'
          : 'border-slate-200 bg-white hover:bg-slate-50'
      }">${emoji}</button>
    `,
    )
    .join('');

  el.querySelectorAll('.reg-av-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      regDraftAvatar = btn.dataset.regAvatar;
      renderRegAvatarPicker();
    });
  });
}

function setAuthModalMode(mode) {
  authModalMode = mode;
  showAuthError('');
  const loginTab = document.getElementById('btn-auth-tab-login');
  const regTab = document.getElementById('btn-auth-tab-register');
  const loginForm = document.getElementById('login-form');
  const regForm = document.getElementById('register-form');

  if (mode === 'login') {
    loginTab.className = 'rounded-xl bg-white py-2 text-xs font-extrabold text-emerald-700 shadow-xs transition';
    regTab.className = 'rounded-xl py-2 text-xs font-extrabold text-slate-500 transition hover:text-slate-800';
    loginForm.classList.remove('hidden');
    regForm.classList.add('hidden');
  } else {
    regTab.className = 'rounded-xl bg-white py-2 text-xs font-extrabold text-emerald-700 shadow-xs transition';
    loginTab.className = 'rounded-xl py-2 text-xs font-extrabold text-slate-500 transition hover:text-slate-800';
    regForm.classList.remove('hidden');
    loginForm.classList.add('hidden');
    renderRegAvatarPicker();
  }
}

function openAuthModal(defaultMode = 'login', notice = '') {
  setAuthModalMode(defaultMode);
  if (notice) showAuthError(notice);
  document.getElementById('auth-modal').classList.remove('hidden');
  refreshIcons();
}

function closeAuthModal() {
  document.getElementById('auth-modal').classList.add('hidden');
  showAuthError('');
}

async function handleLoginSubmit(e) {
  e.preventDefault();
  await ensureSeededPasswordHashes();
  const username = document.getElementById('login-username').value.trim().toLowerCase();
  const password = document.getElementById('login-password').value;

  const user = state.users.find((u) => u.username.toLowerCase() === username);
  if (!user) {
    showAuthError('ไม่พบชื่อผู้ใช้นี้ในระบบ กรุณาตรวจสอบอีกครั้ง');
    return;
  }

  const inputHash = await hashPassword(password);
  if (user.passwordHash !== inputHash) {
    showAuthError('รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่');
    return;
  }

  state.currentUserId = user.id;
  saveState();
  closeAuthModal();
  document.getElementById('login-form').reset();

  if (user.role === 'admin') {
    activeTab = 'admin';
    showToast(`ยินดีต้อนรับ ${user.name} — เปิดสิทธิ์เข้าหลังบ้าน (Admin) แล้ว!`);
  } else {
    showToast(`เข้าสู่ระบบสำเร็จ! ยินดีต้อนรับ ${user.name}`);
  }
  renderAll();
}

async function handleRegisterSubmit(e) {
  e.preventDefault();
  await ensureSeededPasswordHashes();
  const name = document.getElementById('reg-name').value.trim();
  const username = document.getElementById('reg-username').value.trim().toLowerCase();
  const password = document.getElementById('reg-password').value;

  if (!/^[a-z0-9_.-]{3,24}$/.test(username)) {
    showAuthError('Username ต้องเป็นภาษาอังกฤษ/ตัวเลข 3-24 ตัวอักษร (ไม่มีช่องว่าง)');
    return;
  }
  if (state.users.some((u) => u.username.toLowerCase() === username)) {
    showAuthError('Username นี้มีผู้ใช้งานแล้ว กรุณาเลือกชื่ออื่น');
    return;
  }

  const welcomePts = Math.max(0, Number(state.backendConfig.welcomeBonusPoints) || 0);
  const newUser = {
    id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    username,
    passwordHash: await hashPassword(password),
    role: 'user',
    name: name || username,
    avatarEmoji: regDraftAvatar || '🌱',
    pointsBalance: welcomePts,
    lifetimePoints: welcomePts,
    claimedMissionIds: [],
    createdAt: new Date().toISOString(),
  };

  state.users.push(newUser);
  state.currentUserId = newUser.id;
  saveState();
  runCloudWrite(() => cloudUpsertUser(newUser));
  closeAuthModal();
  document.getElementById('register-form').reset();
  showToast(`สมัครสมาชิกสำเร็จ! รับโบนัสต้อนรับ +${welcomePts} แต้ม`);
  renderAll();
}

function handleLogout() {
  state.currentUserId = null;
  saveState();
  if (activeTab === 'admin') {
    activeTab = 'scanner';
  }
  showToast('ออกจากระบบเรียบร้อยแล้ว');
  renderAll();
}

// ==================== PROFILE MODAL ====================
function renderProfileAvatarPicker() {
  const el = document.getElementById('profile-avatar-picker');
  const allowCrown = isAdmin();
  el.innerHTML = AVATAR_OPTIONS.filter((e) => allowCrown || e !== '👑')
    .map(
      (emoji) => `
      <button type="button" data-prof-avatar="${emoji}" class="prof-av-btn flex h-10 w-10 items-center justify-center rounded-xl border text-lg transition ${
        profileDraftAvatar === emoji
          ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-200'
          : 'border-slate-200 bg-white hover:bg-slate-50'
      }">${emoji}</button>
    `,
    )
    .join('');

  el.querySelectorAll('.prof-av-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      profileDraftAvatar = btn.dataset.profAvatar;
      renderProfileAvatarPicker();
    });
  });
}

function openProfileModal() {
  const user = getCurrentUser();
  if (!user) {
    openAuthModal('login');
    return;
  }
  profileDraftAvatar = user.avatarEmoji;
  document.getElementById('profile-edit-name').value = user.name;
  renderProfileAvatarPicker();
  document.getElementById('profile-modal').classList.remove('hidden');
  refreshIcons();
}

function closeProfileModal() {
  document.getElementById('profile-modal').classList.add('hidden');
}

// ==================== NAVBAR & TAB SWITCHING ====================
function renderNavbar() {
  const user = getCurrentUser();
  const admin = isAdmin();
  const cfg = state.backendConfig;

  document.getElementById('brand-site-name').textContent = cfg.siteName || 'EcoScan';
  document.getElementById('brand-site-tagline').textContent =
    cfg.siteTagline || 'เก็บขยะประเมินแต้มด้วย Vision AI';

  const isGemini =
    cfg.aiSettings.mode === 'gemini' ||
    (cfg.aiSettings.mode === 'auto' && (cfg.aiSettings.geminiApiKey || '').trim().length > 10);
  document.getElementById('hero-ai-status-text').textContent = isGemini
    ? `เชื่อมต่อ Gemini Vision (${cfg.aiSettings.geminiModel}) พร้อมวิเคราะห์ภาพจริง`
    : 'CLIP Vision AI ในเบราว์เซอร์ (วิเคราะห์ภาพจริงฟรี ไม่ต้องใช้ API Key)';

  // Cloud DB Status Pill
  const cloudBtn = document.getElementById('btn-cloud-status');
  const cloudTxt = document.getElementById('cloud-status-text');
  if (cloudBtn && cloudTxt) {
    if (cloudStatus.syncing) {
      cloudBtn.className =
        'hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-[11px] font-bold text-sky-700 transition md:flex';
      cloudTxt.textContent = 'กำลังซิงก์...';
    } else if (cloudStatus.connected) {
      cloudBtn.className =
        'hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 transition hover:bg-emerald-100 md:flex';
      cloudTxt.textContent = 'Supabase Cloud';
    } else {
      cloudBtn.className =
        'hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-800 transition hover:bg-amber-100 md:flex';
      cloudTxt.textContent = 'Local Mode';
    }
  }

  // Admin tab visibility (ONLY for logged-in admin!)
  const adminDeskBtn = document.getElementById('nav-admin-desktop');
  const adminMobBtn = document.getElementById('nav-admin-mobile');
  const mobGrid = document.getElementById('mobile-nav-grid');

  if (admin) {
    adminDeskBtn.classList.remove('hidden');
    adminDeskBtn.classList.add('flex');
    adminMobBtn.classList.remove('hidden');
    adminMobBtn.classList.add('flex');
    mobGrid.classList.remove('grid-cols-4');
    mobGrid.classList.add('grid-cols-5');
  } else {
    adminDeskBtn.classList.add('hidden');
    adminDeskBtn.classList.remove('flex');
    adminMobBtn.classList.add('hidden');
    adminMobBtn.classList.remove('flex');
    mobGrid.classList.remove('grid-cols-5');
    mobGrid.classList.add('grid-cols-4');
    if (activeTab === 'admin') {
      activeTab = 'scanner';
    }
  }

  // Auth Controls vs Guest Banner
  const guestBanner = document.getElementById('guest-banner');
  const btnOpenAuth = document.getElementById('btn-open-auth');
  const navUserControls = document.getElementById('nav-user-controls');
  const navPointsPill = document.getElementById('nav-points-pill');

  if (user) {
    const levelInfo = getEcoLevel(user.lifetimePoints);
    const myUnusedVouchers = state.vouchers.filter((v) => v.userId === user.id && !v.used).length;

    guestBanner.classList.add('hidden');
    guestBanner.classList.remove('flex');
    btnOpenAuth.classList.add('hidden');
    btnOpenAuth.classList.remove('inline-flex');
    navUserControls.classList.remove('hidden');
    navUserControls.classList.add('flex');
    navPointsPill.classList.remove('hidden');
    navPointsPill.classList.add('flex');

    document.getElementById('nav-points-balance').textContent = user.pointsBalance.toLocaleString();
    document.getElementById('rewards-points-balance').textContent =
      user.pointsBalance.toLocaleString();
    document.getElementById('nav-user-avatar').textContent = user.avatarEmoji;
    document.getElementById('nav-user-name').textContent = user.name;
    document.getElementById('nav-level-badge').textContent = `Lv.${levelInfo.current.level}`;

    const roleBadge = document.getElementById('nav-user-role-badge');
    if (admin) {
      roleBadge.textContent = 'ADMIN';
      roleBadge.className = 'rounded bg-violet-100 px-1.5 py-0.5 text-[9px] font-extrabold text-violet-700';
    } else {
      roleBadge.textContent = 'USER';
      roleBadge.className = 'rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-700';
    }

    for (const id of ['desktop-voucher-badge', 'mobile-voucher-badge']) {
      const el = document.getElementById(id);
      if (myUnusedVouchers > 0) {
        el.textContent = String(myUnusedVouchers);
        el.classList.remove('hidden');
        el.classList.add('flex');
      } else {
        el.classList.add('hidden');
        el.classList.remove('flex');
      }
    }
  } else {
    guestBanner.classList.remove('hidden');
    guestBanner.classList.add('flex');
    btnOpenAuth.classList.remove('hidden');
    btnOpenAuth.classList.add('inline-flex');
    navUserControls.classList.add('hidden');
    navUserControls.classList.remove('flex');
    navPointsPill.classList.add('hidden');
    navPointsPill.classList.remove('flex');
    document.getElementById('rewards-points-balance').textContent = '0';

    for (const id of ['desktop-voucher-badge', 'mobile-voucher-badge']) {
      const el = document.getElementById(id);
      el.classList.add('hidden');
      el.classList.remove('flex');
    }
  }

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    const tabId = btn.dataset.navTab;
    const isAct = tabId === activeTab;
    const isAdminTab = tabId === 'admin';
    if (isAdminTab && !admin) return;
    btn.className = `nav-btn relative flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
      isAct
        ? isAdminTab
          ? 'bg-violet-600 text-white shadow-sm'
          : 'bg-white text-emerald-700 shadow-sm'
        : isAdminTab
          ? 'text-violet-700 hover:bg-violet-100/70'
          : 'text-slate-600 hover:text-slate-900'
    }`;
  });

  document.querySelectorAll('.mobile-nav-btn').forEach((btn) => {
    const tabId = btn.dataset.navTab;
    if (tabId === 'admin' && !admin) return;
    const isAct = tabId === activeTab;
    btn.className = `mobile-nav-btn relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition ${
      isAct
        ? tabId === 'admin'
          ? 'bg-violet-100 text-violet-700'
          : 'bg-emerald-50 text-emerald-700'
        : tabId === 'admin'
          ? 'text-violet-600'
          : 'text-slate-500'
    }`;
  });

  document.querySelectorAll('.tab-panel').forEach((panel) => {
    panel.classList.toggle('active', panel.id === `tab-${activeTab}`);
  });
}

function switchTab(tab) {
  if (tab === 'admin' && !isAdmin()) {
    openAuthModal('login', 'หน้านี้จำกัดเฉพาะผู้ดูแลระบบ (Admin) กรุณาเข้าสู่ระบบด้วยบัญชี Admin');
    return;
  }
  activeTab = tab;
  renderAll();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ==================== SCANNER VIEW ====================
function stopCamera() {
  if (scanner.cameraStream) {
    scanner.cameraStream.getTracks().forEach((t) => t.stop());
    scanner.cameraStream = null;
  }
  document.getElementById('camera-container').classList.add('hidden');
}

function resetScanner() {
  stopCamera();
  scanner.imageDataUrl = null;
  scanner.imageHash = null;
  scanner.sampleHintKey = null;
  scanner.isAnalyzing = false;
  scanner.analysisError = null;
  scanner.evaluation = null;
  scanner.isDuplicate = false;
  scanner.claimedSuccess = false;
  document.getElementById('file-input').value = '';
  renderScanner();
}

async function openCamera() {
  const errBox = document.getElementById('camera-error-box');
  const errText = document.getElementById('camera-error-text');
  errBox.classList.add('hidden');

  if (!navigator.mediaDevices?.getUserMedia) {
    errText.textContent = 'เบราว์เซอร์นี้ไม่รองรับการเปิดกล้อง กรุณาใช้การอัปโหลดรูปภาพแทน';
    errBox.classList.remove('hidden');
    errBox.classList.add('flex');
    return;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    });
    scanner.cameraStream = stream;
    const video = document.getElementById('camera-video');
    video.srcObject = stream;
    await video.play();
    document.getElementById('dropzone').classList.add('hidden');
    document.getElementById('preview-container').classList.add('hidden');
    document.getElementById('camera-container').classList.remove('hidden');
  } catch {
    errText.textContent = 'ไม่สามารถเข้าถึงกล้องได้ กรุณาอนุญาตสิทธิ์กล้องหรืออัปโหลดรูปจากเครื่อง';
    errBox.classList.remove('hidden');
    errBox.classList.add('flex');
  }
}

async function captureFromCamera() {
  const video = document.getElementById('camera-video');
  const rawW = video.videoWidth || 640;
  const rawH = video.videoHeight || 480;
  const scale = Math.min(1, 640 / Math.max(rawW, rawH));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(rawW * scale));
  canvas.height = Math.max(1, Math.round(rawH * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.74);
  stopCamera();
  await analyzeImage(dataUrl, null);
}

async function handleFileSelected(file) {
  if (!file || !file.type.startsWith('image/')) {
    scanner.analysisError = 'กรุณาอัปโหลดไฟล์รูปภาพ (JPG, PNG, WEBP)';
    renderEvaluationCard();
    return;
  }
  try {
    stopCamera();
    const compressed = await compressImageToDataUrl(file, 640);
    await analyzeImage(compressed, null);
  } catch (err) {
    scanner.analysisError = err.message || 'ไม่สามารถอ่านรูปภาพได้';
    renderEvaluationCard();
  }
}

async function analyzeImage(dataUrl, sampleHintKey) {
  scanner.imageDataUrl = dataUrl;
  scanner.sampleHintKey = sampleHintKey;
  scanner.isAnalyzing = true;
  scanner.analysisError = null;
  scanner.evaluation = null;
  scanner.claimedSuccess = false;
  renderScanner();

  const statusLabel = document.getElementById('scanning-status-label');
  const progressBar = document.getElementById('scanning-progress-bar');

  const updateProgress = ({ message, percent }) => {
    if (statusLabel && message) statusLabel.textContent = message;
    if (progressBar && typeof percent === 'number') {
      progressBar.style.width = `${Math.max(6, Math.min(100, percent))}%`;
    }
  };

  try {
    const hash = await computeImageHash(dataUrl);
    scanner.imageHash = hash;
    scanner.isDuplicate =
      state.backendConfig.enableAntiDuplicate &&
      state.submissions.some((s) => s.imageHash === hash);

    const result = await evaluateWasteImage({
      imageDataUrl: dataUrl,
      sampleHintKey,
      settings: state.backendConfig.aiSettings,
      scoringRules: state.backendConfig.scoringRules,
      onProgress: updateProgress,
    });

    scanner.evaluation = result;
  } catch (err) {
    scanner.analysisError =
      err?.message || 'เกิดข้อผิดพลาดระหว่างประเมินภาพ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่';
  } finally {
    scanner.isAnalyzing = false;
    renderScanner();
  }
}

function claimCurrentEvaluation() {
  const user = getCurrentUser();
  if (!user) {
    openAuthModal('login', 'กรุณาเข้าสู่ระบบก่อนกดยืนยันรับคะแนนสะสม');
    return;
  }
  const ev = scanner.evaluation;
  if (!scanner.imageDataUrl || !scanner.imageHash || !ev || !ev.isWaste || scanner.isDuplicate) {
    return;
  }

  const record = {
    id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    userId: user.id,
    userName: user.name,
    createdAt: new Date().toISOString(),
    imageDataUrl: scanner.imageDataUrl,
    imageHash: scanner.imageHash,
    evaluation: ev,
  };

  user.pointsBalance += ev.totalPoints;
  user.lifetimePoints += ev.totalPoints;
  state.submissions.unshift(record);
  saveState();
  runCloudWrite(async () => {
    await cloudUpsertUser(user);
    await cloudInsertSubmission(record);
  });

  scanner.claimedSuccess = true;
  showToast(`ได้รับ +${ev.totalPoints} แต้ม จากการคัดแยก${ev.itemNameTh}!`);
  renderAll();
}

function renderSamplePresets() {
  const grid = document.getElementById('sample-presets-grid');
  grid.innerHTML = SAMPLE_WASTE_PRESETS.map((p) => {
    const basePts = getCategoryPoints(p.category);
    return `
      <button
        type="button"
        data-sample-id="${p.id}"
        ${scanner.isAnalyzing ? 'disabled' : ''}
        class="sample-preset-btn flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-left transition hover:border-emerald-300 hover:bg-emerald-50/70 disabled:opacity-50"
      >
        <span class="text-xl">${p.emoji}</span>
        <div class="min-w-0">
          <p class="truncate text-xs font-bold text-slate-800">${escapeHtml(p.labelTh)}</p>
          <p class="truncate text-[10px] text-slate-500">+${basePts} แต้ม</p>
        </div>
      </button>
    `;
  }).join('');

  grid.querySelectorAll('.sample-preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = SAMPLE_WASTE_PRESETS.find((x) => x.id === btn.dataset.sampleId);
      if (!preset) return;
      stopCamera();
      const imgUrl = generateSampleWasteImage(preset);
      if (imgUrl) void analyzeImage(imgUrl, preset.hintKey);
    });
  });
}

function renderEvaluationCard() {
  const card = document.getElementById('evaluation-card');
  const user = getCurrentUser();

  if (scanner.analysisError) {
    card.innerHTML = `
      <div class="animate-float-up flex flex-1 flex-col items-center justify-center py-8 text-center">
        <div class="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
          <i data-lucide="alert-triangle" class="h-7 w-7"></i>
        </div>
        <h3 class="text-base font-bold text-slate-900">ไม่สามารถประเมินภาพได้</h3>
        <p class="mt-1.5 max-w-xs text-xs leading-relaxed text-slate-600">${escapeHtml(scanner.analysisError)}</p>
        <div class="mt-4 flex flex-wrap justify-center gap-2">
          ${
            isAdmin()
              ? `<button type="button" id="btn-err-admin" class="rounded-xl bg-violet-600 px-4 py-2 text-xs font-bold text-white hover:bg-violet-700">ตั้งค่า AI หลังบ้าน</button>`
              : ''
          }
          ${
            scanner.imageDataUrl
              ? `<button type="button" id="btn-err-retry" class="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">ลองใหม่อีกครั้ง</button>`
              : ''
          }
        </div>
      </div>
    `;
    document.getElementById('btn-err-admin')?.addEventListener('click', () => switchTab('admin'));
    document.getElementById('btn-err-retry')?.addEventListener('click', () => {
      if (scanner.imageDataUrl) void analyzeImage(scanner.imageDataUrl, scanner.sampleHintKey);
    });
    refreshIcons();
    return;
  }

  if (scanner.isAnalyzing) {
    card.innerHTML = `
      <div class="flex flex-1 flex-col items-center justify-center py-12 text-center">
        <div class="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
          <i data-lucide="loader-2" class="h-8 w-8 animate-spin"></i>
        </div>
        <h3 class="text-base font-bold text-slate-900">AI Vision กำลังวิเคราะห์ภาพจริง</h3>
        <p class="mt-1 max-w-xs text-xs leading-relaxed text-slate-500">
          ครั้งแรกอาจใช้เวลาสักครู่เพื่อดาวน์โหลดโมเดล CLIP Vision ลงเบราว์เซอร์ (ครั้งถัดไปจะเร็วมากใน 1 วินาที)
        </p>
      </div>
    `;
    refreshIcons();
    return;
  }

  const ev = scanner.evaluation;
  if (!ev) {
    card.innerHTML = `
      <div class="flex flex-1 flex-col items-center justify-center py-8 text-center">
        <div class="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
          <i data-lucide="leaf" class="h-8 w-8"></i>
        </div>
        <h3 class="text-base font-bold text-slate-900">พร้อมประเมินขยะด้วย Vision AI แล้ว</h3>
        <p class="mt-1.5 max-w-xs text-xs leading-relaxed text-slate-500">
          ถ่ายรูปหรืออัปโหลดภาพขยะจริงได้เลย ระบบใช้โมเดล <strong>CLIP Vision AI</strong> แยกแยะวัตถุจริงในภาพ โดยเกณฑ์คะแนนและโหมด AI สามารถปรับแต่งได้ในระบบหลังบ้าน (Admin)
        </p>
        <div class="mt-6 w-full space-y-2 rounded-2xl bg-slate-50 p-4 text-left text-xs">
          <p class="font-bold text-slate-700">เกณฑ์คะแนนปัจจุบันต่อชิ้น:</p>
          <div class="grid grid-cols-2 gap-1.5 text-slate-600">
            <span>• ขยะ E-Waste: +${getCategoryPoints('ewaste')} แต้ม</span>
            <span>• อะลูมิเนียม: +${getCategoryPoints('aluminum_can')} แต้ม</span>
            <span>• ขวดแก้ว: +${getCategoryPoints('glass')} แต้ม</span>
            <span>• พลาสติก PET: +${getCategoryPoints('plastic_pet')} แต้ม</span>
            <span>• กระดาษ/ลัง: +${getCategoryPoints('paper_cardboard')} แต้ม</span>
            <span>• โบนัสสะอาด: +${state.backendConfig.scoringRules.cleanBonusExcellent} แต้ม</span>
          </div>
        </div>
      </div>
    `;
    refreshIcons();
    return;
  }

  if (!ev.isWaste) {
    card.innerHTML = `
      <div class="animate-float-up flex flex-1 flex-col items-center justify-center py-8 text-center">
        <div class="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
          <i data-lucide="trash-2" class="h-7 w-7"></i>
        </div>
        <h3 class="text-base font-bold text-slate-900">${escapeHtml(ev.itemNameTh)}</h3>
        <p class="mt-1.5 text-xs leading-relaxed text-slate-600">${escapeHtml(ev.rejectionReason)}</p>
        <p class="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">💡 ${escapeHtml(ev.recyclingTipTh)}</p>
        <button type="button" id="btn-rejected-reset" class="mt-4 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700">
          เลือกรูปขยะใหม่
        </button>
      </div>
    `;
    document.getElementById('btn-rejected-reset')?.addEventListener('click', resetScanner);
    refreshIcons();
    return;
  }

  const meta = WASTE_CATEGORIES[ev.category] || WASTE_CATEGORIES.general;
  const topPredHtml =
    Array.isArray(ev.topPredictions) && ev.topPredictions.length > 0
      ? `
        <div class="rounded-xl border border-slate-200/80 bg-white p-2.5">
          <p class="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-400">ผลวิเคราะห์ความน่าจะเป็นจาก CLIP Vision (Top 3):</p>
          <div class="space-y-1.5">
            ${ev.topPredictions
              .map(
                (p, i) => `
                <div class="space-y-0.5">
                  <div class="flex justify-between text-[11px]">
                    <span class="${i === 0 ? 'font-bold text-slate-800' : 'text-slate-500'} truncate pr-2">${escapeHtml(p.labelTh)}</span>
                    <span class="font-mono font-bold ${i === 0 ? 'text-emerald-700' : 'text-slate-400'}">${p.percent}%</span>
                  </div>
                  <div class="h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div class="h-full rounded-full ${i === 0 ? 'bg-emerald-500' : 'bg-slate-300'}" style="width: ${Math.max(4, p.percent)}%"></div>
                  </div>
                </div>
              `,
              )
              .join('')}
          </div>
        </div>
      `
      : '';

  card.innerHTML = `
    <div class="animate-float-up flex flex-1 flex-col justify-between space-y-4">
      <div class="space-y-3.5">
        <div class="flex items-start justify-between gap-3">
          <div>
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.badgeClass}">
                ${escapeHtml(meta.shortNameTh)}
              </span>
              <span class="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                <i data-lucide="shield-check" class="h-3 w-3 text-emerald-600"></i>
                แม่นยำ ${ev.confidence}%
              </span>
            </div>
            <h3 class="mt-2 text-lg font-extrabold text-slate-900">${escapeHtml(ev.itemNameTh)}</h3>
          </div>
          <div class="shrink-0 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 px-3.5 py-2 text-right text-white shadow-sm">
            <div class="text-[10px] font-semibold opacity-90">คะแนนที่จะได้รับ</div>
            <div class="text-xl font-extrabold">+${ev.totalPoints}</div>
          </div>
        </div>

        ${
          scanner.isDuplicate && !scanner.claimedSuccess
            ? `
          <div class="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <i data-lucide="alert-triangle" class="mt-0.5 h-4 w-4 shrink-0 text-amber-600"></i>
            <div>
              <p class="font-bold">ตรวจพบรูปภาพซ้ำในระบบ</p>
              <p class="mt-0.5 text-amber-800/90">รูปภาพนี้เคยส่งรับคะแนนไปแล้ว กรุณาถ่ายภาพขยะชิ้นใหม่เพื่อรับแต้มเพิ่ม</p>
            </div>
          </div>
        `
            : ''
        }

        <div class="grid grid-cols-3 gap-2.5">
          <div class="rounded-2xl bg-slate-50 p-3 text-center">
            <i data-lucide="scale" class="mx-auto mb-1 h-4 w-4 text-slate-500"></i>
            <div class="text-sm font-extrabold text-slate-900">~${ev.estimatedWeightGrams} ก.</div>
            <div class="text-[10px] font-medium text-slate-500">น้ำหนัก (${ev.estimatedQuantity} ชิ้น)</div>
          </div>
          <div class="rounded-2xl bg-emerald-50/70 p-3 text-center">
            <i data-lucide="wind" class="mx-auto mb-1 h-4 w-4 text-emerald-600"></i>
            <div class="text-sm font-extrabold text-emerald-800">-${ev.co2SavedGrams} ก.</div>
            <div class="text-[10px] font-medium text-emerald-700/80">ลดก๊าซ CO₂</div>
          </div>
          <div class="rounded-2xl bg-amber-50/70 p-3 text-center">
            <i data-lucide="coins" class="mx-auto mb-1 h-4 w-4 text-amber-600"></i>
            <div class="text-sm font-extrabold text-amber-800">+${ev.conditionBonus}</div>
            <div class="text-[10px] font-medium text-amber-700/80">โบนัสความสะอาด</div>
          </div>
        </div>

        <div class="space-y-2.5 rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5 text-xs">
          <div class="flex items-center justify-between gap-2">
            <span class="text-slate-500">สภาพความสะอาด:</span>
            <span class="text-right font-bold text-slate-800">${escapeHtml(ev.cleanlinessLabelTh)}</span>
          </div>
          <div class="flex items-center justify-between gap-2">
            <span class="text-slate-500">ถังที่ควรทิ้ง:</span>
            <span class="text-right font-bold text-emerald-700">${escapeHtml(meta.binLabelTh)}</span>
          </div>
          ${topPredHtml}
          <div class="rounded-xl bg-emerald-50 p-2.5 text-emerald-900">
            <span class="font-bold">💡 คำแนะนำการแยก: </span>${escapeHtml(ev.recyclingTipTh)}
          </div>
        </div>
      </div>

      <div class="pt-1">
        ${
          scanner.claimedSuccess
            ? `
          <div class="space-y-2.5">
            <div class="flex items-center justify-center gap-2 rounded-2xl bg-emerald-100 py-3.5 text-sm font-extrabold text-emerald-800">
              <i data-lucide="check-circle-2" class="h-5 w-5 text-emerald-600"></i>
              <span>รับคะแนน +${ev.totalPoints} แต้มเรียบร้อยแล้ว!</span>
            </div>
            <button type="button" id="btn-scan-next" class="w-full rounded-2xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50">
              สแกนขยะชิ้นถัดไป
            </button>
          </div>
        `
            : `
          <button
            type="button"
            id="btn-claim-points"
            ${scanner.isDuplicate ? 'disabled' : ''}
            class="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 py-3.5 text-sm font-extrabold text-white shadow-md shadow-emerald-600/25 transition hover:from-emerald-500 hover:to-teal-500 active:scale-[0.99] disabled:cursor-not-allowed disabled:from-slate-300 disabled:to-slate-300 disabled:shadow-none"
          >
            <i data-lucide="${user ? 'check-circle-2' : 'log-in'}" class="h-5 w-5"></i>
            <span>${
              scanner.isDuplicate
                ? 'ไม่สามารถรับคะแนนซ้ำได้'
                : user
                  ? `ยืนยันการทิ้งขยะและรับ +${ev.totalPoints} แต้ม`
                  : `เข้าสู่ระบบเพื่อรับ +${ev.totalPoints} แต้ม`
            }</span>
          </button>
        `
        }
      </div>
    </div>
  `;

  document.getElementById('btn-claim-points')?.addEventListener('click', claimCurrentEvaluation);
  document.getElementById('btn-scan-next')?.addEventListener('click', resetScanner);
  refreshIcons();
}

function renderScanner() {
  const dropzone = document.getElementById('dropzone');
  const previewContainer = document.getElementById('preview-container');
  const previewImg = document.getElementById('preview-image');
  const scanningOverlay = document.getElementById('scanning-overlay');
  const modelTag = document.getElementById('preview-model-tag');
  const modelName = document.getElementById('preview-model-name');
  const resetBtn = document.getElementById('btn-reset-scanner');

  if (scanner.imageDataUrl) {
    dropzone.classList.add('hidden');
    previewContainer.classList.remove('hidden');
    previewImg.src = scanner.imageDataUrl;
    resetBtn.classList.remove('hidden');
    resetBtn.classList.add('inline-flex');

    if (scanner.isAnalyzing) {
      scanningOverlay.classList.remove('hidden');
      modelTag.classList.add('hidden');
    } else {
      scanningOverlay.classList.add('hidden');
      if (scanner.evaluation) {
        modelName.textContent = scanner.evaluation.modelUsed;
        modelTag.classList.remove('hidden');
        modelTag.classList.add('flex');
      }
    }
  } else {
    if (!scanner.cameraStream) dropzone.classList.remove('hidden');
    previewContainer.classList.add('hidden');
    resetBtn.classList.add('hidden');
    resetBtn.classList.remove('inline-flex');
  }

  renderSamplePresets();
  renderEvaluationCard();

  const user = getCurrentUser();
  const mySubs = user ? state.submissions.filter((s) => s.userId === user.id) : [];
  const recentSec = document.getElementById('recent-scans-section');
  const recentGrid = document.getElementById('recent-scans-grid');
  if (mySubs.length > 0) {
    recentSec.classList.remove('hidden');
    recentGrid.innerHTML = mySubs
      .slice(0, 3)
      .map((sub) => {
        const meta = WASTE_CATEGORIES[sub.evaluation.category] || WASTE_CATEGORIES.general;
        return `
          <div class="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-2.5">
            <img src="${sub.imageDataUrl}" alt="${escapeHtml(sub.evaluation.itemNameTh)}" class="h-14 w-14 shrink-0 rounded-xl object-cover" />
            <div class="min-w-0 flex-1">
              <p class="truncate text-xs font-bold text-slate-900">${escapeHtml(sub.evaluation.itemNameTh)}</p>
              <p class="text-[11px] text-slate-500">${escapeHtml(meta.shortNameTh)}</p>
              <div class="mt-1 flex items-center gap-2 text-[11px] font-bold">
                <span class="text-amber-600">+${sub.evaluation.totalPoints} แต้ม</span>
                <span class="text-emerald-600">-${sub.evaluation.co2SavedGrams}g CO₂</span>
              </div>
            </div>
          </div>
        `;
      })
      .join('');
  } else {
    recentSec.classList.add('hidden');
  }
}

// ==================== REWARDS VIEW ====================
function renderRewards() {
  const user = getCurrentUser();
  const myVouchers = user ? state.vouchers.filter((v) => v.userId === user.id) : [];
  const balance = user ? user.pointsBalance : 0;

  const storeBtn = document.getElementById('btn-rewards-sub-store');
  const voucherBtn = document.getElementById('btn-rewards-sub-vouchers');
  document.getElementById('vouchers-tab-label').textContent = `คูปองของฉัน (${myVouchers.length})`;

  storeBtn.className = `flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
    rewardsSubView === 'store' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
  }`;
  voucherBtn.className = `flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
    rewardsSubView === 'vouchers' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
  }`;

  const filtersEl = document.getElementById('reward-category-filters');
  const gridEl = document.getElementById('rewards-grid');
  const vouchersEl = document.getElementById('vouchers-container');

  if (rewardsSubView === 'store') {
    filtersEl.classList.remove('hidden');
    gridEl.classList.remove('hidden');
    vouchersEl.classList.add('hidden');

    const cats = [
      { id: 'all', label: 'ทั้งหมด' },
      { id: 'voucher', label: 'คูปองส่วนลด' },
      { id: 'transit', label: 'เดินทางสีเขียว' },
      { id: 'eco_goods', label: 'ของรักษ์โลก' },
      { id: 'donation', label: 'บริจาคปลูกป่า' },
    ];
    filtersEl.innerHTML = cats
      .map(
        (c) => `
        <button type="button" data-rew-cat="${c.id}" class="rew-cat-btn rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
          selectedRewardCategory === c.id
            ? 'bg-emerald-600 text-white shadow-xs'
            : 'border border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:text-emerald-700'
        }">${c.label}</button>
      `,
      )
      .join('');

    filtersEl.querySelectorAll('.rew-cat-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedRewardCategory = btn.dataset.rewCat;
        renderRewards();
      });
    });

    const items =
      selectedRewardCategory === 'all'
        ? state.rewards
        : state.rewards.filter((r) => r.category === selectedRewardCategory);

    gridEl.innerHTML = items
      .map((r) => {
        const outOfStock = r.stock <= 0;
        const canAfford = user && !outOfStock && balance >= r.pointsCost;
        return `
          <div class="group flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md">
            <div>
              <div class="relative flex h-32 items-center justify-center bg-gradient-to-br ${r.accentGradient || 'from-emerald-500 to-teal-600'} p-4">
                <div class="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 text-white backdrop-blur-md transition group-hover:scale-110">
                  <i data-lucide="${escapeHtml(r.icon || 'gift')}" class="h-7 w-7"></i>
                </div>
                ${
                  r.badgeTh
                    ? `<span class="absolute top-3 right-3 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-800 shadow-xs">${escapeHtml(r.badgeTh)}</span>`
                    : ''
                }
              </div>
              <div class="p-4">
                <p class="text-[11px] font-bold text-emerald-700">${escapeHtml(r.partnerTh)}</p>
                <h3 class="mt-1 line-clamp-2 text-sm font-extrabold text-slate-900">${escapeHtml(r.titleTh)}</h3>
                <p class="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">${escapeHtml(r.descriptionTh)}</p>
              </div>
            </div>
            <div class="border-t border-slate-100 p-4 pt-3">
              <div class="mb-3 flex items-center justify-between">
                <div class="flex items-center gap-1 text-base font-extrabold text-amber-600">
                  <i data-lucide="coins" class="h-4 w-4 text-amber-500"></i>
                  <span>${r.pointsCost.toLocaleString()}</span>
                  <span class="text-[11px] font-semibold text-slate-400">แต้ม</span>
                </div>
                <span class="text-[11px] ${outOfStock ? 'font-bold text-rose-500' : 'text-slate-400'}">
                  ${outOfStock ? 'สิทธิ์หมดแล้ว' : `คงเหลือ ${r.stock} สิทธิ์`}
                </span>
              </div>
              <button
                type="button"
                data-redeem-id="${r.id}"
                ${!user || canAfford ? '' : 'disabled'}
                class="redeem-btn w-full rounded-xl py-2.5 text-xs font-extrabold transition ${
                  !user
                    ? 'bg-amber-500 text-white hover:bg-amber-600'
                    : canAfford
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'cursor-not-allowed bg-slate-100 text-slate-400'
                }"
              >
                ${
                  !user
                    ? 'เข้าสู่ระบบเพื่อแลก'
                    : outOfStock
                      ? 'สิทธิ์หมดแล้ว'
                      : canAfford
                        ? 'แลกรางวัลนี้'
                        : `ต้องการอีก ${(r.pointsCost - balance).toLocaleString()} แต้ม`
                }
              </button>
            </div>
          </div>
        `;
      })
      .join('');

    gridEl.querySelectorAll('.redeem-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!getCurrentUser()) {
          openAuthModal('login', 'กรุณาเข้าสู่ระบบก่อนแลกของรางวัล');
          return;
        }
        const reward = state.rewards.find((x) => x.id === btn.dataset.redeemId);
        if (reward) openRewardConfirmModal(reward);
      });
    });
  } else {
    filtersEl.classList.add('hidden');
    gridEl.classList.add('hidden');
    vouchersEl.classList.remove('hidden');

    if (!user) {
      vouchersEl.innerHTML = `
        <div class="rounded-3xl border border-dashed border-slate-300 bg-white py-14 text-center">
          <i data-lucide="lock" class="mx-auto mb-3 h-10 w-10 text-slate-300"></i>
          <p class="text-base font-bold text-slate-700">กรุณาเข้าสู่ระบบเพื่อดูคูปองของคุณ</p>
          <button type="button" id="btn-vch-login" class="mt-4 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-700">เข้าสู่ระบบ</button>
        </div>
      `;
      document.getElementById('btn-vch-login')?.addEventListener('click', () => openAuthModal('login'));
    } else if (myVouchers.length === 0) {
      vouchersEl.innerHTML = `
        <div class="rounded-3xl border border-dashed border-slate-300 bg-white py-14 text-center">
          <i data-lucide="ticket" class="mx-auto mb-3 h-10 w-10 text-slate-300"></i>
          <p class="text-base font-bold text-slate-700">ยังไม่มีคูปองที่แลกไว้</p>
          <button type="button" id="btn-empty-go-store" class="mt-4 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-700">ดูของรางวัลทั้งหมด</button>
        </div>
      `;
      document.getElementById('btn-empty-go-store')?.addEventListener('click', () => {
        rewardsSubView = 'store';
        renderRewards();
      });
    } else {
      vouchersEl.innerHTML = `
        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          ${myVouchers
            .map(
              (v) => `
            <div class="flex flex-col justify-between rounded-3xl border bg-white p-5 shadow-xs ${
              v.used ? 'border-slate-200 opacity-65' : 'border-emerald-200'
            }">
              <div>
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <span class="text-xs font-bold text-emerald-700">${escapeHtml(v.partnerTh)}</span>
                    <h3 class="mt-0.5 text-base font-extrabold text-slate-900">${escapeHtml(v.rewardTitleTh)}</h3>
                  </div>
                  <span class="rounded-full px-2.5 py-1 text-[11px] font-bold ${
                    v.used ? 'bg-slate-100 text-slate-500' : 'bg-emerald-100 text-emerald-700'
                  }">${v.used ? 'ใช้สิทธิ์แล้ว' : 'พร้อมใช้งาน'}</span>
                </div>
                <div class="mt-4 flex items-center justify-between rounded-2xl border border-dashed border-emerald-300 bg-emerald-50/70 px-4 py-3">
                  <div>
                    <div class="text-[10px] font-semibold text-emerald-700">รหัสคูปอง (Redeem Code)</div>
                    <div class="font-mono text-lg font-extrabold tracking-wider text-emerald-950">${escapeHtml(v.code)}</div>
                  </div>
                  <button type="button" data-copy-code="${escapeHtml(v.code)}" class="copy-code-btn inline-flex items-center gap-1 rounded-xl bg-white px-3 py-2 text-xs font-bold text-emerald-700 shadow-xs hover:bg-emerald-100">
                    <i data-lucide="copy" class="h-3.5 w-3.5"></i>
                    <span>คัดลอก</span>
                  </button>
                </div>
              </div>
              <div class="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                <span>แลกเมื่อ ${new Date(v.redeemedAt).toLocaleDateString('th-TH')} • ใช้ ${v.pointsSpent} แต้ม</span>
                <button type="button" data-toggle-voucher="${v.id}" class="toggle-voucher-btn font-bold text-emerald-700 hover:underline">
                  ${v.used ? 'เปลี่ยนเป็นยังไม่ใช้' : 'ทำเครื่องหมายว่าใช้แล้ว'}
                </button>
              </div>
            </div>
          `,
            )
            .join('')}
        </div>
      `;

      vouchersEl.querySelectorAll('.copy-code-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            await navigator.clipboard.writeText(btn.dataset.copyCode);
            showToast(`คัดลอกรหัส ${btn.dataset.copyCode} แล้ว`);
          } catch {
            // ignore
          }
        });
      });

      vouchersEl.querySelectorAll('.toggle-voucher-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          let updated = null;
          state.vouchers = state.vouchers.map((v) => {
            if (v.id === btn.dataset.toggleVoucher) {
              updated = { ...v, used: !v.used };
              return updated;
            }
            return v;
          });
          saveState();
          if (updated) runCloudWrite(() => cloudUpsertVoucher(updated));
          renderAll();
        });
      });
    }
  }
  refreshIcons();
}

function openRewardConfirmModal(reward) {
  const user = getCurrentUser();
  if (!user) return;
  const modal = document.getElementById('reward-modal');
  const body = document.getElementById('reward-modal-body');
  body.innerHTML = `
    <div class="flex items-start justify-between">
      <h3 class="text-lg font-extrabold text-slate-900">ยืนยันการแลกของรางวัล</h3>
      <button type="button" id="btn-close-rew-modal" class="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
        <i data-lucide="x" class="h-5 w-5"></i>
      </button>
    </div>
    <div class="mt-4 rounded-2xl bg-slate-50 p-4">
      <p class="text-xs font-bold text-emerald-700">${escapeHtml(reward.partnerTh)}</p>
      <p class="mt-0.5 text-base font-extrabold text-slate-900">${escapeHtml(reward.titleTh)}</p>
      <p class="mt-1 text-xs text-slate-600">${escapeHtml(reward.descriptionTh)}</p>
    </div>
    <div class="mt-4 flex items-center justify-between text-sm">
      <span class="text-slate-600">ใช้คะแนนทั้งหมด:</span>
      <span class="font-extrabold text-amber-600">-${reward.pointsCost.toLocaleString()} แต้ม</span>
    </div>
    <div class="mt-1 flex items-center justify-between text-xs text-slate-500">
      <span>คะแนนคงเหลือหลังแลก:</span>
      <span class="font-bold text-slate-800">${(user.pointsBalance - reward.pointsCost).toLocaleString()} แต้ม</span>
    </div>
    <div class="mt-6 flex gap-2.5">
      <button type="button" id="btn-cancel-rew" class="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50">ยกเลิก</button>
      <button type="button" id="btn-confirm-rew" class="flex-1 rounded-xl bg-emerald-600 py-2.5 text-sm font-extrabold text-white hover:bg-emerald-700">ยืนยันแลกรางวัล</button>
    </div>
  `;
  modal.classList.remove('hidden');
  refreshIcons();

  const close = () => modal.classList.add('hidden');
  document.getElementById('btn-close-rew-modal').addEventListener('click', close);
  document.getElementById('btn-cancel-rew').addEventListener('click', close);
  document.getElementById('btn-confirm-rew').addEventListener('click', () => {
    if (user.pointsBalance < reward.pointsCost || reward.stock <= 0) return;
    const voucher = {
      id: `vch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: user.id,
      userName: user.name,
      rewardId: reward.id,
      rewardTitleTh: reward.titleTh,
      partnerTh: reward.partnerTh,
      pointsSpent: reward.pointsCost,
      code: generateVoucherCode(),
      redeemedAt: new Date().toISOString(),
      used: false,
    };
    user.pointsBalance -= reward.pointsCost;
    reward.stock = Math.max(0, reward.stock - 1);
    state.vouchers.unshift(voucher);
    saveState();
    runCloudWrite(async () => {
      await cloudUpsertUser(user);
      await cloudUpsertReward(reward);
      await cloudUpsertVoucher(voucher);
    });
    renderAll();

    body.innerHTML = `
      <div class="text-center">
        <div class="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
          <i data-lucide="ticket" class="h-7 w-7"></i>
        </div>
        <h3 class="text-lg font-extrabold text-slate-900">แลกของรางวัลสำเร็จ!</h3>
        <p class="mt-1 text-xs text-slate-600">${escapeHtml(voucher.rewardTitleTh)}</p>
        <div class="mt-4 rounded-2xl border border-dashed border-emerald-300 bg-emerald-50 p-4">
          <div class="text-[11px] font-semibold text-emerald-700">รหัสคูปองของคุณ</div>
          <div class="mt-1 font-mono text-2xl font-extrabold tracking-widest text-emerald-950">${escapeHtml(voucher.code)}</div>
        </div>
        <div class="mt-5 flex gap-2.5">
          <button type="button" id="btn-go-vouchers" class="flex-1 rounded-xl border border-emerald-200 bg-emerald-50 py-2.5 text-xs font-extrabold text-emerald-700 hover:bg-emerald-100">ไปที่คูปองของฉัน</button>
          <button type="button" id="btn-ok-rew" class="flex-1 rounded-xl bg-emerald-600 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-700">ตกลง</button>
        </div>
      </div>
    `;
    refreshIcons();
    document.getElementById('btn-ok-rew').addEventListener('click', close);
    document.getElementById('btn-go-vouchers').addEventListener('click', () => {
      close();
      rewardsSubView = 'vouchers';
      renderRewards();
    });
  });
}

// ==================== DASHBOARD VIEW ====================
function renderDashboard() {
  const container = document.getElementById('dashboard-content');
  const user = getCurrentUser();
  if (!user) {
    container.innerHTML = `
      <div class="rounded-3xl border border-dashed border-slate-300 bg-white py-16 text-center">
        <i data-lucide="lock" class="mx-auto mb-3 h-10 w-10 text-slate-300"></i>
        <h2 class="text-lg font-extrabold text-slate-800">เข้าสู่ระบบเพื่อดูประวัติและสถิติของคุณ</h2>
        <p class="mt-1 text-xs text-slate-500">ระบบจะบันทึกแต้ม ประวัติการสแกน และปริมาณ CO₂ ที่คุณช่วยลดได้แยกตามบัญชีผู้ใช้</p>
        <button type="button" id="btn-dash-login" class="mt-4 rounded-xl bg-emerald-600 px-6 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-700">เข้าสู่ระบบ / สมัครสมาชิก</button>
      </div>
    `;
    document.getElementById('btn-dash-login')?.addEventListener('click', () => openAuthModal('login'));
    refreshIcons();
    return;
  }

  const mySubs = state.submissions.filter((s) => s.userId === user.id);
  const totalItems = mySubs.reduce((s, r) => s + (r.evaluation.estimatedQuantity || 1), 0);
  const totalWeightGrams = mySubs.reduce((s, r) => s + (r.evaluation.estimatedWeightGrams || 0), 0);
  const totalCo2Grams = mySubs.reduce((s, r) => s + (r.evaluation.co2SavedGrams || 0), 0);
  const levelInfo = getEcoLevel(user.lifetimePoints);

  const countsByCat = {};
  for (const sub of mySubs) {
    const c = sub.evaluation.category;
    countsByCat[c] = (countsByCat[c] || 0) + (sub.evaluation.estimatedQuantity || 1);
  }
  const sortedCats = Object.keys(WASTE_CATEGORIES)
    .map((id) => ({ meta: WASTE_CATEGORIES[id], count: countsByCat[id] || 0 }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count);
  const maxCat = sortedCats[0]?.count || 1;

  container.innerHTML = `
    <section class="rounded-3xl bg-gradient-to-br from-emerald-900 via-teal-900 to-slate-900 p-6 text-white shadow-md">
      <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div class="flex items-center gap-4">
          <div class="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15 text-3xl backdrop-blur-sm">${levelInfo.current.badge}</div>
          <div>
            <div class="flex items-center gap-2">
              <span class="rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-xs font-bold text-emerald-300">ระดับ ${levelInfo.current.level}</span>
              <span class="text-xs text-emerald-200/80">${escapeHtml(user.name)} (@${escapeHtml(user.username)})</span>
            </div>
            <h1 class="mt-1 text-2xl font-extrabold">${escapeHtml(levelInfo.current.nameTh)}</h1>
            <p class="text-xs text-emerald-100/80">คะแนนสะสมตลอดกาล ${user.lifetimePoints.toLocaleString()} แต้ม</p>
          </div>
        </div>
        <div class="w-full max-w-xs space-y-1.5">
          <div class="flex items-center justify-between text-xs font-semibold">
            <span class="text-emerald-200">${levelInfo.next ? `ถัดไป: ${escapeHtml(levelInfo.next.nameTh)}` : 'คุณอยู่ระดับสูงสุดแล้ว!'}</span>
            <span>${levelInfo.progressPercent}%</span>
          </div>
          <div class="h-2.5 overflow-hidden rounded-full bg-white/15">
            <div class="h-full rounded-full bg-gradient-to-r from-emerald-400 to-lime-300 transition-all duration-500" style="width: ${levelInfo.progressPercent}%"></div>
          </div>
        </div>
      </div>
    </section>

    <section class="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
      <div class="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div class="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-100 text-amber-600"><i data-lucide="coins" class="h-5 w-5"></i></div>
        <p class="mt-3 text-xs font-semibold text-slate-500">คะแนนคงเหลือ</p>
        <p class="mt-0.5 text-2xl font-extrabold text-slate-900">${user.pointsBalance.toLocaleString()}</p>
        <p class="text-[11px] text-amber-600">พร้อมแลกของรางวัล</p>
      </div>
      <div class="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div class="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-100 text-sky-600"><i data-lucide="package" class="h-5 w-5"></i></div>
        <p class="mt-3 text-xs font-semibold text-slate-500">ขยะที่คัดแยกแล้ว</p>
        <p class="mt-0.5 text-2xl font-extrabold text-slate-900">${totalItems.toLocaleString()} <span class="text-sm font-bold text-slate-500">ชิ้น</span></p>
        <p class="text-[11px] text-sky-600">จากการสแกน ${mySubs.length} ครั้ง</p>
      </div>
      <div class="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div class="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600"><i data-lucide="scale" class="h-5 w-5"></i></div>
        <p class="mt-3 text-xs font-semibold text-slate-500">น้ำหนักรีไซเคิลรวม</p>
        <p class="mt-0.5 text-2xl font-extrabold text-slate-900">${totalWeightGrams >= 1000 ? `${(totalWeightGrams / 1000).toFixed(2)} กก.` : `${totalWeightGrams} ก.`}</p>
        <p class="text-[11px] text-indigo-600">ลดขยะสู่หลุมฝังกลบ</p>
      </div>
      <div class="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div class="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600"><i data-lucide="wind" class="h-5 w-5"></i></div>
        <p class="mt-3 text-xs font-semibold text-slate-500">ช่วยลดก๊าซ CO₂</p>
        <p class="mt-0.5 text-2xl font-extrabold text-emerald-700">${totalCo2Grams >= 1000 ? `${(totalCo2Grams / 1000).toFixed(2)} กก.` : `${totalCo2Grams} ก.`}</p>
        <p class="text-[11px] text-emerald-600">เทียบเท่าปลูกต้นไม้ ~${Math.max(0.01, totalCo2Grams / 10000).toFixed(2)} ต้น/ปี</p>
      </div>
    </section>

    <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div class="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-5">
        <h2 class="flex items-center gap-2 text-base font-extrabold text-slate-900">
          <i data-lucide="bar-chart-3" class="h-5 w-5 text-emerald-600"></i>
          <span>สัดส่วนประเภทขยะที่เก็บ</span>
        </h2>
        ${
          sortedCats.length === 0
            ? `<div class="py-12 text-center text-xs text-slate-400">ยังไม่มีสถิติการคัดแยก เริ่มสแกนขยะชิ้นแรกได้เลย</div>`
            : `<div class="mt-5 space-y-4">
                ${sortedCats
                  .map(
                    ({ meta, count }) => `
                  <div class="space-y-1.5">
                    <div class="flex items-center justify-between text-xs">
                      <span class="font-bold text-slate-800">${escapeHtml(meta.nameTh)}</span>
                      <span class="font-extrabold text-slate-600">${count} ชิ้น</span>
                    </div>
                    <div class="h-2.5 overflow-hidden rounded-full bg-slate-100">
                      <div class="h-full rounded-full ${meta.barClass}" style="width: ${Math.max(8, Math.round((count / maxCat) * 100))}%"></div>
                    </div>
                  </div>
                `,
                  )
                  .join('')}
              </div>`
        }
      </div>

      <div class="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-7">
        <h2 class="flex items-center gap-2 text-base font-extrabold text-slate-900">
          <i data-lucide="award" class="h-5 w-5 text-emerald-600"></i>
          <span>ประวัติการสแกนขยะของฉัน (${mySubs.length})</span>
        </h2>
        ${
          mySubs.length === 0
            ? `<div class="py-12 text-center">
                <p class="text-sm font-bold text-slate-700">ยังไม่มีประวัติการเก็บขยะ</p>
                <button type="button" id="btn-dash-scan" class="mt-3 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-700">ไปที่หน้าสแกนขยะ</button>
              </div>`
            : `<div class="mt-4 max-h-[460px] space-y-3 overflow-y-auto pr-1">
                ${mySubs
                  .map((sub) => {
                    const meta = WASTE_CATEGORIES[sub.evaluation.category] || WASTE_CATEGORIES.general;
                    return `
                    <div class="flex items-start gap-3.5 rounded-2xl border border-slate-100 bg-slate-50/70 p-3">
                      <img src="${sub.imageDataUrl}" alt="${escapeHtml(sub.evaluation.itemNameTh)}" class="h-16 w-16 shrink-0 rounded-xl border border-slate-200 object-cover" />
                      <div class="min-w-0 flex-1">
                        <div class="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <span class="inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.badgeClass}">${escapeHtml(meta.shortNameTh)}</span>
                            <h3 class="mt-1 text-sm font-extrabold text-slate-900">${escapeHtml(sub.evaluation.itemNameTh)}</h3>
                          </div>
                          <div class="rounded-xl bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-800">+${sub.evaluation.totalPoints} แต้ม</div>
                        </div>
                        <div class="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                          <span>${new Date(sub.createdAt).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                          <span>~${sub.evaluation.estimatedWeightGrams} ก.</span>
                          <span class="font-semibold text-emerald-700">ลด CO₂ ${sub.evaluation.co2SavedGrams} ก.</span>
                          <span class="rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px]">${escapeHtml(sub.evaluation.modelUsed)}</span>
                        </div>
                      </div>
                    </div>
                  `;
                  })
                  .join('')}
              </div>`
        }
      </div>
    </div>
  `;

  document.getElementById('btn-dash-scan')?.addEventListener('click', () => switchTab('scanner'));
  refreshIcons();
}

// ==================== LEADERBOARD & MISSIONS VIEW ====================
function renderLeaderboard() {
  const container = document.getElementById('leaderboard-content');
  const user = getCurrentUser();
  const mySubs = user ? state.submissions.filter((s) => s.userId === user.id) : [];

  const totalItems = mySubs.reduce((s, r) => s + (r.evaluation.estimatedQuantity || 1), 0);
  const recyclableItems = mySubs
    .filter((s) => s.evaluation.category !== 'general' && s.evaluation.category !== 'organic')
    .reduce((s, r) => s + (r.evaluation.estimatedQuantity || 1), 0);
  const totalCo2Grams = mySubs.reduce((s, r) => s + (r.evaluation.co2SavedGrams || 0), 0);

  const getProgress = (m) => {
    if (!user) return 0;
    if (m.type === 'total_items') return totalItems;
    if (m.type === 'recyclable_items') return recyclableItems;
    if (m.type === 'co2_grams') return totalCo2Grams;
    return user.lifetimePoints;
  };

  // Merge all registered accounts + community demo entries
  const userEntries = state.users.map((u) => {
    const subs = state.submissions.filter((s) => s.userId === u.id);
    const items = subs.reduce((acc, s) => acc + (s.evaluation.estimatedQuantity || 1), 0);
    const co2 = subs.reduce((acc, s) => acc + (s.evaluation.co2SavedGrams || 0), 0);
    return {
      id: u.id,
      name: user && u.id === user.id ? `${u.name} (คุณ)` : u.name,
      avatarEmoji: u.avatarEmoji,
      lifetimePoints: u.lifetimePoints,
      itemsCount: items,
      co2Kg: Number((co2 / 1000).toFixed(2)),
      isCurrentUser: Boolean(user && u.id === user.id),
    };
  });

  const ranked = [...COMMUNITY_LEADERBOARD, ...userEntries].sort(
    (a, b) => b.lifetimePoints - a.lifetimePoints,
  );
  const myRank = user ? ranked.findIndex((x) => x.isCurrentUser) + 1 : null;

  container.innerHTML = `
    <section class="flex flex-col justify-between gap-4 rounded-3xl border border-amber-200/70 bg-gradient-to-r from-amber-50 via-white to-emerald-50 p-6 shadow-xs sm:flex-row sm:items-center">
      <div>
        <h1 class="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
          <i data-lucide="trophy" class="h-6 w-6 text-amber-500"></i>
          <span>กระดานอันดับ &amp; ภารกิจรักษ์โลก</span>
        </h1>
        <p class="mt-1 text-sm text-slate-600">ทำภารกิจประจำสัปดาห์เพื่อรับโบนัสแต้มพิเศษ และไต่อันดับชุมชนนักคัดแยกขยะ</p>
      </div>
      <div class="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-white px-4 py-2.5 shadow-xs">
        <i data-lucide="flame" class="h-6 w-6 text-orange-500"></i>
        <div>
          <div class="text-[11px] font-semibold text-slate-500">อันดับปัจจุบันของคุณ</div>
          <div class="text-lg font-extrabold text-emerald-700">${myRank ? `อันดับ #${myRank} จาก ${ranked.length} คน` : 'ยังไม่เข้าสู่ระบบ'}</div>
        </div>
      </div>
    </section>

    <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <section class="lg:col-span-5">
        <div class="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <h2 class="flex items-center gap-2 text-base font-extrabold text-slate-900">
            <i data-lucide="target" class="h-5 w-5 text-emerald-600"></i>
            <span>ภารกิจรับโบนัสแต้ม</span>
          </h2>
          <div class="mt-4 space-y-3">
            ${ECO_MISSIONS.map((m) => {
              const prog = getProgress(m);
              const pct = Math.min(100, Math.round((prog / m.target) * 100));
              const done = user && prog >= m.target;
              const claimed = user && user.claimedMissionIds.includes(m.id);
              return `
                <div class="rounded-2xl border p-4 ${
                  claimed
                    ? 'border-slate-200 bg-slate-50/70 opacity-75'
                    : done
                      ? 'border-emerald-300 bg-emerald-50/50'
                      : 'border-slate-200/80 bg-white'
                }">
                  <div class="flex items-start justify-between gap-2">
                    <div>
                      <h3 class="text-sm font-extrabold text-slate-900">${escapeHtml(m.titleTh)}</h3>
                      <p class="mt-0.5 text-xs text-slate-500">${escapeHtml(m.descriptionTh)}</p>
                    </div>
                    <span class="shrink-0 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-800">+${m.rewardPoints} แต้ม</span>
                  </div>
                  <div class="mt-3 space-y-1.5">
                    <div class="flex justify-between text-[11px] font-bold">
                      <span class="text-slate-600">${Math.min(prog, m.target).toLocaleString()} / ${m.target.toLocaleString()} ${escapeHtml(m.unitTh)}</span>
                      <span class="text-emerald-700">${pct}%</span>
                    </div>
                    <div class="h-2 overflow-hidden rounded-full bg-slate-200/80">
                      <div class="h-full rounded-full bg-emerald-500" style="width: ${pct}%"></div>
                    </div>
                  </div>
                  <div class="mt-3">
                    ${
                      !user
                        ? `<span class="text-[11px] text-slate-400">เข้าสู่ระบบเพื่อสะสมความคืบหน้าภารกิจ</span>`
                        : claimed
                          ? `<div class="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700"><i data-lucide="check-circle-2" class="h-4 w-4"></i><span>รับโบนัสเรียบร้อยแล้ว</span></div>`
                          : done
                            ? `<button type="button" data-mission-id="${m.id}" class="claim-mission-btn w-full rounded-xl bg-emerald-600 py-2 text-xs font-extrabold text-white hover:bg-emerald-700">รับโบนัส +${m.rewardPoints} แต้ม</button>`
                            : `<span class="text-[11px] font-medium text-slate-400">กำลังดำเนินการ...</span>`
                    }
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </section>

      <section class="lg:col-span-7">
        <div class="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <h2 class="flex items-center gap-2 text-base font-extrabold text-slate-900">
            <i data-lucide="crown" class="h-5 w-5 text-amber-500"></i>
            <span>อันดับผู้รักษ์โลกประจำเดือน</span>
          </h2>
          <div class="mt-4 space-y-2.5">
            ${ranked
              .map((entry, idx) => {
                const rank = idx + 1;
                const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`;
                return `
                  <div class="flex items-center justify-between gap-3 rounded-2xl border p-3.5 ${
                    entry.isCurrentUser
                      ? 'border-emerald-400 bg-emerald-50/70 shadow-xs'
                      : 'border-slate-100 bg-slate-50/60'
                  }">
                    <div class="flex items-center gap-3">
                      <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-sm font-extrabold text-slate-700 shadow-xs">${medal}</div>
                      <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-xl shadow-xs">${entry.avatarEmoji}</div>
                      <div>
                        <p class="text-sm font-extrabold text-slate-900">${escapeHtml(entry.name)}</p>
                        <p class="text-[11px] text-slate-500">แยกขยะ ${entry.itemsCount} ชิ้น • ลด CO₂ ${entry.co2Kg} กก.</p>
                      </div>
                    </div>
                    <div class="flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-sm font-extrabold text-amber-600 shadow-xs">
                      <i data-lucide="coins" class="h-4 w-4 text-amber-500"></i>
                      <span>${entry.lifetimePoints.toLocaleString()}</span>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
      </section>
    </div>
  `;

  container.querySelectorAll('.claim-mission-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const current = getCurrentUser();
      const m = ECO_MISSIONS.find((x) => x.id === btn.dataset.missionId);
      if (!current || !m || current.claimedMissionIds.includes(m.id)) return;
      current.pointsBalance += m.rewardPoints;
      current.lifetimePoints += m.rewardPoints;
      current.claimedMissionIds.push(m.id);
      saveState();
      runCloudWrite(() => cloudUpsertUser(current));
      showToast(`ทำภารกิจ "${m.titleTh}" สำเร็จ! รับโบนัส +${m.rewardPoints} แต้ม`);
      renderAll();
    });
  });

  refreshIcons();
}

// ==================== ADMIN BACKEND PANEL (ADMIN ONLY) ====================
function renderAdminPanel() {
  const root = document.getElementById('admin-panel-root');
  if (!isAdmin()) {
    root.innerHTML = `
      <div class="rounded-3xl border border-rose-200 bg-white py-16 text-center shadow-xs">
        <i data-lucide="shield-alert" class="mx-auto mb-3 h-12 w-12 text-rose-500"></i>
        <h2 class="text-lg font-extrabold text-slate-900">พื้นที่เฉพาะผู้ดูแลระบบ (Admin Only)</h2>
        <p class="mt-1 text-xs text-slate-500">กรุณาเข้าสู่ระบบด้วยบัญชีผู้ดูแลระบบเพื่อจัดการการตั้งค่าหลังบ้าน</p>
        <button type="button" id="btn-admin-gate-login" class="mt-4 rounded-xl bg-violet-600 px-6 py-2.5 text-xs font-extrabold text-white hover:bg-violet-700">เข้าสู่ระบบ Admin</button>
      </div>
    `;
    document
      .getElementById('btn-admin-gate-login')
      ?.addEventListener('click', () => openAuthModal('login'));
    refreshIcons();
    return;
  }

  const cfg = state.backendConfig;
  const totalCo2Grams = state.submissions.reduce(
    (sum, s) => sum + (s.evaluation.co2SavedGrams || 0),
    0,
  );
  const totalPointsAwarded = state.submissions.reduce(
    (sum, s) => sum + (s.evaluation.totalPoints || 0),
    0,
  );

  const subTabs = [
    { id: 'system', label: 'ตั้งค่าระบบ & AI', icon: 'sliders' },
    { id: 'scoring', label: 'เกณฑ์คะแนนขยะ', icon: 'coins' },
    { id: 'rewards', label: `จัดการของรางวัล (${state.rewards.length})`, icon: 'gift' },
    { id: 'moderation', label: `ตรวจรูปขยะ (${state.submissions.length})`, icon: 'image' },
    { id: 'users', label: `จัดการสมาชิก (${state.users.length})`, icon: 'users' },
    {
      id: 'cloud',
      label: cloudStatus.connected ? 'ฐานข้อมูล Supabase (เชื่อมต่อแล้ว)' : 'ฐานข้อมูล Supabase',
      icon: 'database',
    },
  ];

  root.innerHTML = `
    <!-- Admin Header Banner -->
    <section class="rounded-3xl bg-gradient-to-br from-violet-900 via-indigo-900 to-slate-900 p-6 text-white shadow-lg">
      <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div class="inline-flex items-center gap-1.5 rounded-full bg-violet-400/20 px-3 py-1 text-xs font-bold text-violet-200">
            <i data-lucide="shield" class="h-3.5 w-3.5"></i>
            <span>ADMIN BACKEND CONSOLE</span>
          </div>
          <h1 class="mt-2 text-2xl font-extrabold">ระบบจัดการหลังบ้าน EcoScan AI</h1>
          <p class="mt-1 text-xs text-indigo-200/90">
            ปรับตั้งค่า AI, เกณฑ์คะแนนขยะ, คลังของรางวัล, ตรวจสอบรูปสแกน และจัดการบัญชีผู้ใช้แบบเรียลไทม์
          </p>
        </div>
        <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div class="rounded-2xl bg-white/10 px-3.5 py-2.5 backdrop-blur-xs">
            <div class="text-[10px] text-indigo-200">สมาชิกทั้งหมด</div>
            <div class="text-lg font-extrabold">${state.users.length}</div>
          </div>
          <div class="rounded-2xl bg-white/10 px-3.5 py-2.5 backdrop-blur-xs">
            <div class="text-[10px] text-indigo-200">สแกนขยะรวม</div>
            <div class="text-lg font-extrabold">${state.submissions.length}</div>
          </div>
          <div class="rounded-2xl bg-white/10 px-3.5 py-2.5 backdrop-blur-xs">
            <div class="text-[10px] text-indigo-200">แต้มที่แจกแล้ว</div>
            <div class="text-lg font-extrabold">${totalPointsAwarded.toLocaleString()}</div>
          </div>
          <div class="rounded-2xl bg-white/10 px-3.5 py-2.5 backdrop-blur-xs">
            <div class="text-[10px] text-indigo-200">ลด CO₂ รวม</div>
            <div class="text-lg font-extrabold">${(totalCo2Grams / 1000).toFixed(2)} กก.</div>
          </div>
        </div>
      </div>
    </section>

    <!-- Admin Sub-Navigation -->
    <div class="flex flex-wrap gap-2">
      ${subTabs
        .map(
          (t) => `
        <button
          type="button"
          data-admin-sub="${t.id}"
          class="admin-sub-btn inline-flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-extrabold transition ${
            adminSubTab === t.id
              ? 'bg-violet-600 text-white shadow-sm'
              : 'border border-slate-200 bg-white text-slate-600 hover:border-violet-300 hover:text-violet-700'
          }"
        >
          <i data-lucide="${t.icon}" class="h-4 w-4"></i>
          <span>${t.label}</span>
        </button>
      `,
        )
        .join('')}
    </div>

    <!-- Admin Sub-Tab Content -->
    <div id="admin-sub-content"></div>
  `;

  root.querySelectorAll('.admin-sub-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      adminSubTab = btn.dataset.adminSub;
      renderAdminPanel();
    });
  });

  const subContent = document.getElementById('admin-sub-content');

  // --- SUBTAB 1: SYSTEM & AI SETTINGS ---
  if (adminSubTab === 'system') {
    subContent.innerHTML = `
      <form id="admin-system-form" class="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div class="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-6">
          <h2 class="text-base font-extrabold text-slate-900">ตั้งค่าเว็บไซต์และกติกาหลัก</h2>
          <div>
            <label class="text-xs font-bold text-slate-700">ชื่อเว็บไซต์</label>
            <input id="adm-site-name" type="text" value="${escapeHtml(cfg.siteName)}" class="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold focus:border-violet-500 focus:outline-none" />
          </div>
          <div>
            <label class="text-xs font-bold text-slate-700">สโลแกนใต้ชื่อเว็บ</label>
            <input id="adm-site-tagline" type="text" value="${escapeHtml(cfg.siteTagline)}" class="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-violet-500 focus:outline-none" />
          </div>
          <div class="grid grid-cols-3 gap-3">
            <div>
              <label class="text-xs font-bold text-slate-700">แต้มต้อนรับสมาชิกใหม่</label>
              <input id="adm-welcome-pts" type="number" min="0" value="${cfg.welcomeBonusPoints}" class="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold focus:border-violet-500 focus:outline-none" />
            </div>
            <div>
              <label class="text-xs font-bold text-slate-700">โบนัสสะอาดมาก</label>
              <input id="adm-clean-exc" type="number" min="0" value="${cfg.scoringRules.cleanBonusExcellent}" class="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold focus:border-violet-500 focus:outline-none" />
            </div>
            <div>
              <label class="text-xs font-bold text-slate-700">โบนัสสภาพดี</label>
              <input id="adm-clean-good" type="number" min="0" value="${cfg.scoringRules.cleanBonusGood}" class="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold focus:border-violet-500 focus:outline-none" />
            </div>
          </div>
          <label class="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
            <div>
              <div class="text-xs font-extrabold text-slate-800">เปิดระบบกันส่งรูปซ้ำ (Anti-Duplicate SHA-256)</div>
              <div class="text-[11px] text-slate-500">ป้องกันผู้ใช้ส่งรูปเดิมซ้ำเพื่อปั๊มแต้ม</div>
            </div>
            <input id="adm-anti-dup" type="checkbox" ${cfg.enableAntiDuplicate ? 'checked' : ''} class="h-5 w-5 accent-violet-600" />
          </label>
        </div>

        <div class="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-6">
          <h2 class="text-base font-extrabold text-slate-900">ตั้งค่าเครื่องมือ AI วิเคราะห์ภาพขยะ</h2>
          <div>
            <label class="text-xs font-bold text-slate-700">โหมด AI หลักของระบบ</label>
            <select id="adm-ai-mode" class="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold focus:border-violet-500 focus:outline-none">
              <option value="auto" ${cfg.aiSettings.mode === 'auto' ? 'selected' : ''}>อัตโนมัติ (ใช้ Gemini เมื่อมี API Key, ไม่งั้นใช้ CLIP ฟรี)</option>
              <option value="clip" ${cfg.aiSettings.mode === 'clip' ? 'selected' : ''}>CLIP Vision AI ในเบราว์เซอร์เท่านั้น (ฟรี ไม่ต้องใช้ API Key)</option>
              <option value="gemini" ${cfg.aiSettings.mode === 'gemini' ? 'selected' : ''}>Google Gemini Vision API เท่านั้น (แม่นยำสูงสุด)</option>
            </select>
          </div>
          <div>
            <div class="flex items-center justify-between">
              <label class="text-xs font-bold text-slate-700">Gemini API Key</label>
              <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" class="text-[11px] font-bold text-violet-700 hover:underline">ขอ API Key ฟรี →</a>
            </div>
            <input id="adm-gemini-key" type="password" value="${escapeHtml(cfg.aiSettings.geminiApiKey || '')}" placeholder="AIzaSy... (เว้นว่างเพื่อใช้ CLIP ฟรี)" class="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-mono text-xs focus:border-violet-500 focus:outline-none" />
          </div>
          <div>
            <label class="text-xs font-bold text-slate-700">โมเดล Gemini Vision</label>
            <select id="adm-gemini-model" class="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium focus:border-violet-500 focus:outline-none">
              <option value="gemini-2.5-flash" ${cfg.aiSettings.geminiModel === 'gemini-2.5-flash' ? 'selected' : ''}>gemini-2.5-flash (แนะนำ — เร็วและแม่นยำ)</option>
              <option value="gemini-2.5-pro" ${cfg.aiSettings.geminiModel === 'gemini-2.5-pro' ? 'selected' : ''}>gemini-2.5-pro (วิเคราะห์ละเอียดสูงสุด)</option>
              <option value="gemini-2.0-flash" ${cfg.aiSettings.geminiModel === 'gemini-2.0-flash' ? 'selected' : ''}>gemini-2.0-flash (ประหยัดและไว)</option>
            </select>
          </div>
          <div class="pt-2">
            <button type="submit" class="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-violet-600 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-violet-700">
              <i data-lucide="save" class="h-4 w-4"></i>
              <span>บันทึกการตั้งค่าหลังบ้านทั้งหมด</span>
            </button>
          </div>
        </div>
      </form>
    `;

    document.getElementById('admin-system-form').addEventListener('submit', (e) => {
      e.preventDefault();
      state.backendConfig.siteName =
        document.getElementById('adm-site-name').value.trim() || 'EcoScan';
      state.backendConfig.siteTagline = document.getElementById('adm-site-tagline').value.trim();
      state.backendConfig.welcomeBonusPoints = Math.max(
        0,
        Number(document.getElementById('adm-welcome-pts').value) || 0,
      );
      state.backendConfig.scoringRules.cleanBonusExcellent = Math.max(
        0,
        Number(document.getElementById('adm-clean-exc').value) || 0,
      );
      state.backendConfig.scoringRules.cleanBonusGood = Math.max(
        0,
        Number(document.getElementById('adm-clean-good').value) || 0,
      );
      state.backendConfig.enableAntiDuplicate = document.getElementById('adm-anti-dup').checked;
      state.backendConfig.aiSettings = {
        mode: document.getElementById('adm-ai-mode').value,
        geminiApiKey: document.getElementById('adm-gemini-key').value.trim(),
        geminiModel: document.getElementById('adm-gemini-model').value,
      };
      saveState();
      runCloudWrite(() => cloudSaveBackendConfig(state.backendConfig));
      showToast('บันทึกการตั้งค่าหลังบ้านเรียบร้อยแล้ว!');
      renderAll();
    });
  }

  // --- SUBTAB 2: WASTE SCORING RULES ---
  else if (adminSubTab === 'scoring') {
    subContent.innerHTML = `
      <form id="admin-scoring-form" class="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 class="text-base font-extrabold text-slate-900">กำหนดคะแนนและค่าลด CO₂ ตามประเภทขยะ</h2>
            <p class="text-xs text-slate-500">ปรับค่าแล้วจะมีผลกับการประเมินแต้มของ AI ในหน้าสแกนขยะทันที</p>
          </div>
          <button type="submit" class="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-violet-700">
            <i data-lucide="save" class="h-4 w-4"></i>
            <span>บันทึกเกณฑ์คะแนน</span>
          </button>
        </div>
        <div class="mt-4 overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead>
              <tr class="border-b border-slate-200 text-slate-500">
                <th class="py-2.5 pr-4">ประเภทขยะ</th>
                <th class="py-2.5 pr-4">ถังขยะ</th>
                <th class="py-2.5 pr-4">คะแนนพื้นฐาน / ชิ้น</th>
                <th class="py-2.5">ลด CO₂ (กรัม / ชิ้น)</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${Object.values(WASTE_CATEGORIES)
                .map(
                  (meta) => `
                <tr>
                  <td class="py-3 pr-4">
                    <span class="inline-flex rounded-full border px-2.5 py-0.5 font-bold ${meta.badgeClass}">${escapeHtml(meta.nameTh)}</span>
                  </td>
                  <td class="py-3 pr-4 text-slate-600">${escapeHtml(meta.binLabelTh)}</td>
                  <td class="py-3 pr-4">
                    <input type="number" min="0" data-score-cat="${meta.id}" value="${getCategoryPoints(meta.id)}" class="score-pts-input w-24 rounded-lg border border-slate-300 px-2.5 py-1.5 font-bold text-amber-700 focus:border-violet-500 focus:outline-none" />
                  </td>
                  <td class="py-3">
                    <input type="number" min="0" data-co2-cat="${meta.id}" value="${getCategoryCo2(meta.id)}" class="score-co2-input w-24 rounded-lg border border-slate-300 px-2.5 py-1.5 font-bold text-emerald-700 focus:border-violet-500 focus:outline-none" />
                  </td>
                </tr>
              `,
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </form>
    `;

    document.getElementById('admin-scoring-form').addEventListener('submit', (e) => {
      e.preventDefault();
      document.querySelectorAll('.score-pts-input').forEach((inp) => {
        const cat = inp.dataset.scoreCat;
        state.backendConfig.scoringRules.categories[cat].basePoints = Math.max(
          0,
          Number(inp.value) || 0,
        );
      });
      document.querySelectorAll('.score-co2-input').forEach((inp) => {
        const cat = inp.dataset.co2Cat;
        state.backendConfig.scoringRules.categories[cat].co2PerItemGrams = Math.max(
          0,
          Number(inp.value) || 0,
        );
      });
      saveState();
      runCloudWrite(() => cloudSaveBackendConfig(state.backendConfig));
      showToast('อัปเดตเกณฑ์คะแนนขยะเรียบร้อยแล้ว!');
      renderAll();
    });
  }

  // --- SUBTAB 3: REWARDS MANAGEMENT ---
  else if (adminSubTab === 'rewards') {
    subContent.innerHTML = `
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form id="admin-add-reward-form" class="space-y-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-4">
          <h2 class="text-base font-extrabold text-slate-900">เพิ่มของรางวัลใหม่</h2>
          <div>
            <label class="text-xs font-bold text-slate-700">ชื่อของรางวัล</label>
            <input id="new-rew-title" required placeholder="เช่น คูปองส่วนลด 100 บาท" class="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold focus:border-violet-500 focus:outline-none" />
          </div>
          <div>
            <label class="text-xs font-bold text-slate-700">ชื่อร้านค้า / พาร์ทเนอร์</label>
            <input id="new-rew-partner" required placeholder="เช่น EcoPartner Thailand" class="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-violet-500 focus:outline-none" />
          </div>
          <div class="grid grid-cols-2 gap-2.5">
            <div>
              <label class="text-xs font-bold text-slate-700">หมวดหมู่</label>
              <select id="new-rew-cat" class="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold">
                <option value="voucher">คูปองส่วนลด</option>
                <option value="transit">เดินทางสีเขียว</option>
                <option value="eco_goods">ของรักษ์โลก</option>
                <option value="donation">บริจาคปลูกป่า</option>
              </select>
            </div>
            <div>
              <label class="text-xs font-bold text-slate-700">ป้ายกำกับ (ไม่บังคับ)</label>
              <input id="new-rew-badge" placeholder="เช่น ใหม่!" class="mt-1 w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs" />
            </div>
          </div>
          <div class="grid grid-cols-2 gap-2.5">
            <div>
              <label class="text-xs font-bold text-slate-700">คะแนนที่ใช้แลก</label>
              <input id="new-rew-pts" type="number" min="1" value="100" required class="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold" />
            </div>
            <div>
              <label class="text-xs font-bold text-slate-700">จำนวนสิทธิ์ (สต็อก)</label>
              <input id="new-rew-stock" type="number" min="1" value="30" required class="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold" />
            </div>
          </div>
          <div>
            <label class="text-xs font-bold text-slate-700">รายละเอียด</label>
            <textarea id="new-rew-desc" rows="2" placeholder="เงื่อนไขการใช้สิทธิ์..." class="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-violet-500 focus:outline-none"></textarea>
          </div>
          <button type="submit" class="w-full rounded-xl bg-violet-600 py-2.5 text-xs font-extrabold text-white hover:bg-violet-700">+ เพิ่มของรางวัลเข้าสู่ร้านค้า</button>
        </form>

        <div class="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-8">
          <h2 class="mb-3 text-base font-extrabold text-slate-900">รายการของรางวัลในร้านค้า (${state.rewards.length})</h2>
          <div class="space-y-2.5">
            ${state.rewards
              .map(
                (r) => `
              <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3">
                <div class="min-w-0 flex-1">
                  <p class="text-[11px] font-bold text-emerald-700">${escapeHtml(r.partnerTh)}</p>
                  <p class="truncate text-sm font-extrabold text-slate-900">${escapeHtml(r.titleTh)}</p>
                </div>
                <div class="flex items-center gap-2 text-xs">
                  <label class="flex items-center gap-1 text-slate-500">
                    แต้ม:
                    <input type="number" min="1" value="${r.pointsCost}" data-edit-rew-pts="${r.id}" class="adm-rew-pts w-20 rounded-lg border border-slate-300 bg-white px-2 py-1 font-bold text-amber-700" />
                  </label>
                  <label class="flex items-center gap-1 text-slate-500">
                    สต็อก:
                    <input type="number" min="0" value="${r.stock}" data-edit-rew-stock="${r.id}" class="adm-rew-stock w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 font-bold text-slate-800" />
                  </label>
                  <button type="button" data-del-rew="${r.id}" class="adm-del-rew rounded-lg bg-rose-50 px-2.5 py-1.5 font-bold text-rose-600 hover:bg-rose-100">ลบ</button>
                </div>
              </div>
            `,
              )
              .join('')}
          </div>
        </div>
      </div>
    `;

    document.getElementById('admin-add-reward-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const cat = document.getElementById('new-rew-cat').value;
      const iconByCat = {
        voucher: 'ticket',
        transit: 'train',
        eco_goods: 'shopping-bag',
        donation: 'tree-pine',
      };
      const gradByCat = {
        voucher: 'from-violet-500 to-purple-600',
        transit: 'from-sky-500 to-blue-600',
        eco_goods: 'from-amber-500 to-orange-600',
        donation: 'from-emerald-600 to-green-700',
      };
      const createdReward = {
        id: `rew-${Date.now()}`,
        titleTh: document.getElementById('new-rew-title').value.trim(),
        partnerTh: document.getElementById('new-rew-partner').value.trim(),
        descriptionTh:
          document.getElementById('new-rew-desc').value.trim() ||
          'ของรางวัลพิเศษสำหรับสมาชิก EcoScan AI',
        category: cat,
        pointsCost: Math.max(1, Number(document.getElementById('new-rew-pts').value) || 100),
        stock: Math.max(0, Number(document.getElementById('new-rew-stock').value) || 10),
        badgeTh: document.getElementById('new-rew-badge').value.trim() || undefined,
        accentGradient: gradByCat[cat] || 'from-emerald-500 to-teal-600',
        icon: iconByCat[cat] || 'gift',
      };
      state.rewards.unshift(createdReward);
      saveState();
      runCloudWrite(() => cloudUpsertReward(createdReward));
      showToast('เพิ่มของรางวัลใหม่เข้าสู่หน้าร้านเรียบร้อยแล้ว!');
      renderAll();
    });

    subContent.querySelectorAll('.adm-rew-pts').forEach((inp) => {
      inp.addEventListener('change', () => {
        const r = state.rewards.find((x) => x.id === inp.dataset.editRewPts);
        if (r) {
          r.pointsCost = Math.max(1, Number(inp.value) || 1);
          saveState();
          runCloudWrite(() => cloudUpsertReward(r));
          renderRewards();
          showToast(`อัปเดตแต้มของ "${r.titleTh}" แล้ว`);
        }
      });
    });

    subContent.querySelectorAll('.adm-rew-stock').forEach((inp) => {
      inp.addEventListener('change', () => {
        const r = state.rewards.find((x) => x.id === inp.dataset.editRewStock);
        if (r) {
          r.stock = Math.max(0, Number(inp.value) || 0);
          saveState();
          runCloudWrite(() => cloudUpsertReward(r));
          renderRewards();
          showToast(`อัปเดตสต็อกของ "${r.titleTh}" แล้ว`);
        }
      });
    });

    subContent.querySelectorAll('.adm-del-rew').forEach((btn) => {
      btn.addEventListener('click', () => {
        const delId = btn.dataset.delRew;
        state.rewards = state.rewards.filter((x) => x.id !== delId);
        saveState();
        runCloudWrite(() => cloudDeleteReward(delId));
        showToast('ลบของรางวัลเรียบร้อยแล้ว');
        renderAll();
      });
    });
  }

  // --- SUBTAB 4: SUBMISSION MODERATION ---
  else if (adminSubTab === 'moderation') {
    subContent.innerHTML = `
      <div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 class="text-base font-extrabold text-slate-900">ตรวจสอบรูปขยะที่ผู้ใช้ส่งเข้ามาทั้งหมด (${state.submissions.length})</h2>
        <p class="mt-0.5 text-xs text-slate-500">หากพบรูปไม่ตรงหรือพยายามโกงคะแนน แอดมินสามารถลบรายการและหักแต้มคืนได้ทันที</p>
        ${
          state.submissions.length === 0
            ? `<div class="py-12 text-center text-xs text-slate-400">ยังไม่มีรายการสแกนขยะในระบบ</div>`
            : `<div class="mt-4 space-y-3">
                ${state.submissions
                  .map((sub) => {
                    const meta = WASTE_CATEGORIES[sub.evaluation.category] || WASTE_CATEGORIES.general;
                    return `
                    <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3">
                      <div class="flex items-center gap-3">
                        <img src="${sub.imageDataUrl}" alt="" class="h-16 w-16 rounded-xl border border-slate-200 object-cover" />
                        <div>
                          <div class="flex flex-wrap items-center gap-1.5">
                            <span class="rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.badgeClass}">${escapeHtml(meta.shortNameTh)}</span>
                            <span class="text-xs font-extrabold text-slate-900">${escapeHtml(sub.evaluation.itemNameTh)}</span>
                          </div>
                          <p class="mt-1 text-[11px] text-slate-500">
                            ผู้ส่ง: <strong>${escapeHtml(sub.userName || 'ผู้ใช้')}</strong> • +${sub.evaluation.totalPoints} แต้ม • ${escapeHtml(sub.evaluation.modelUsed)} • ${new Date(sub.createdAt).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' })}
                          </p>
                        </div>
                      </div>
                      <button type="button" data-revoke-sub="${sub.id}" class="revoke-sub-btn rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-extrabold text-rose-600 transition hover:bg-rose-100">
                        ยกเลิก &amp; หักแต้มคืน
                      </button>
                    </div>
                  `;
                  })
                  .join('')}
              </div>`
        }
      </div>
    `;

    subContent.querySelectorAll('.revoke-sub-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sub = state.submissions.find((s) => s.id === btn.dataset.revokeSub);
        if (!sub) return;
        const owner = state.users.find((u) => u.id === sub.userId);
        if (owner) {
          owner.pointsBalance = Math.max(0, owner.pointsBalance - sub.evaluation.totalPoints);
          owner.lifetimePoints = Math.max(0, owner.lifetimePoints - sub.evaluation.totalPoints);
        }
        state.submissions = state.submissions.filter((s) => s.id !== sub.id);
        saveState();
        runCloudWrite(async () => {
          await cloudDeleteSubmission(sub.id);
          if (owner) await cloudUpsertUser(owner);
        });
        showToast(`ลบรายการและหักคืน ${sub.evaluation.totalPoints} แต้มเรียบร้อยแล้ว`);
        renderAll();
      });
    });
  }

  // --- SUBTAB 5: USER MANAGEMENT & BACKUP ---
  else if (adminSubTab === 'users') {
    const adminCount = state.users.filter((u) => u.role === 'admin').length;
    subContent.innerHTML = `
      <div class="space-y-4">
        <div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 class="text-base font-extrabold text-slate-900">รายชื่อสมาชิกและผู้ดูแลระบบ (${state.users.length})</h2>
              <p class="text-xs text-slate-500">ปรับเพิ่ม/ลดแต้ม หรือกำหนดสิทธิ์ Admin ให้บัญชีต่างๆ ได้ทันที</p>
            </div>
            <div class="flex flex-wrap gap-2">
              <button type="button" id="btn-adm-export" class="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
                <i data-lucide="download" class="h-3.5 w-3.5"></i>
                <span>ส่งออก Backup JSON</span>
              </button>
              <button type="button" id="btn-adm-reset" class="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-600 hover:bg-rose-100">
                <i data-lucide="rotate-ccw" class="h-3.5 w-3.5"></i>
                <span>รีเซ็ตระบบทั้งหมด</span>
              </button>
            </div>
          </div>

          <div class="mt-4 space-y-2.5">
            ${state.users
              .map((u) => {
                const scans = state.submissions.filter((s) => s.userId === u.id).length;
                const isLastAdmin = u.role === 'admin' && adminCount <= 1;
                return `
                <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5">
                  <div class="flex items-center gap-3">
                    <div class="flex h-10 w-10 items-center justify-center rounded-full bg-white text-xl shadow-xs">${u.avatarEmoji}</div>
                    <div>
                      <div class="flex items-center gap-1.5">
                        <span class="text-sm font-extrabold text-slate-900">${escapeHtml(u.name)}</span>
                        <span class="rounded px-1.5 py-0.5 text-[10px] font-extrabold uppercase ${
                          u.role === 'admin'
                            ? 'bg-violet-100 text-violet-700'
                            : 'bg-emerald-100 text-emerald-700'
                        }">${u.role}</span>
                      </div>
                      <p class="text-[11px] text-slate-500">
                        @${escapeHtml(u.username)} • คงเหลือ <strong>${u.pointsBalance.toLocaleString()}</strong> แต้ม • สะสม ${u.lifetimePoints.toLocaleString()} • สแกน ${scans} ครั้ง
                      </p>
                    </div>
                  </div>

                  <div class="flex flex-wrap items-center gap-1.5 text-xs">
                    <button type="button" data-adj-user="${u.id}" data-adj-delta="50" class="adm-adj-pts rounded-lg bg-emerald-100 px-2.5 py-1.5 font-bold text-emerald-800 hover:bg-emerald-200">+50 แต้ม</button>
                    <button type="button" data-adj-user="${u.id}" data-adj-delta="-50" class="adm-adj-pts rounded-lg bg-amber-100 px-2.5 py-1.5 font-bold text-amber-800 hover:bg-amber-200">-50 แต้ม</button>
                    <button
                      type="button"
                      data-toggle-role="${u.id}"
                      ${isLastAdmin ? 'disabled' : ''}
                      class="adm-toggle-role rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                    >
                      ${u.role === 'admin' ? 'ลดเป็น User' : 'ตั้งเป็น Admin'}
                    </button>
                  </div>
                </div>
              `;
              })
              .join('')}
          </div>
        </div>
      </div>
    `;

    subContent.querySelectorAll('.adm-adj-pts').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = state.users.find((u) => u.id === btn.dataset.adjUser);
        const delta = Number(btn.dataset.adjDelta);
        if (!target) return;
        target.pointsBalance = Math.max(0, target.pointsBalance + delta);
        if (delta > 0) target.lifetimePoints += delta;
        saveState();
        runCloudWrite(() => cloudUpsertUser(target));
        showToast(`ปรับแต้มของ ${target.name} (${delta > 0 ? `+${delta}` : delta}) แล้ว`);
        renderAll();
      });
    });

    subContent.querySelectorAll('.adm-toggle-role').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = state.users.find((u) => u.id === btn.dataset.toggleRole);
        if (!target) return;
        target.role = target.role === 'admin' ? 'user' : 'admin';
        saveState();
        runCloudWrite(() => cloudUpsertUser(target));
        showToast(`เปลี่ยนสิทธิ์ของ ${target.name} เป็น ${target.role.toUpperCase()} แล้ว`);
        renderAll();
      });
    });

    document.getElementById('btn-adm-export')?.addEventListener('click', () => {
      const safe = {
        ...state,
        users: state.users.map(({ passwordHash: _ph, ...rest }) => rest),
        backendConfig: {
          ...state.backendConfig,
          aiSettings: {
            ...state.backendConfig.aiSettings,
            geminiApiKey: state.backendConfig.aiSettings.geminiApiKey ? '[REDACTED]' : '',
          },
        },
      };
      const blob = new Blob([JSON.stringify(safe, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ecoscan-admin-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });

    document.getElementById('btn-adm-reset')?.addEventListener('click', async () => {
      if (!window.confirm('ต้องการรีเซ็ตข้อมูลสมาชิก การตั้งค่า และประวัติทั้งหมดกลับเป็นค่าเริ่มต้นใช่หรือไม่?')) {
        return;
      }
      localStorage.removeItem(STORAGE_KEY);
      state = getDefaultState();
      await ensureSeededPasswordHashes();
      activeTab = 'scanner';
      resetScanner();
      showToast('รีเซ็ตระบบกลับเป็นค่าเริ่มต้นแล้ว');
      renderAll();
    });
  }

  // --- SUBTAB 6: SUPABASE CLOUD DATABASE ---
  else if (adminSubTab === 'cloud') {
    const creds = getSavedSupabaseCreds();
    const configSnippet = `export const SUPABASE_CONFIG = {\n  url: '${creds.url || 'https://YOUR-PROJECT.supabase.co'}',\n  anonKey: '${creds.anonKey || 'YOUR-ANON-PUBLIC-KEY'}',\n};`;

    subContent.innerHTML = `
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div class="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="text-base font-extrabold text-slate-900">เชื่อมต่อฐานข้อมูลคลาวด์ Supabase (ฟรี)</h2>
              <p class="text-xs text-slate-500">เก็บข้อมูลสมาชิก คะแนน รูปขยะ คูปอง และตั้งค่าหลังบ้านรวมศูนย์ ซิงก์ข้ามทุกเครื่องและมือถือ</p>
            </div>
            <span class="rounded-full px-3 py-1 text-xs font-extrabold ${
              cloudStatus.connected
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-amber-100 text-amber-800'
            }">
              ${cloudStatus.connected ? '✅ เชื่อมต่อ Cloud แล้ว' : '💾 โหมด Local (ยังไม่เชื่อม)'}
            </span>
          </div>

          ${
            cloudStatus.error
              ? `<div class="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">⚠️ ${escapeHtml(cloudStatus.error)}</div>`
              : ''
          }

          ${
            cloudStatus.lastSyncedAt
              ? `<p class="text-[11px] font-semibold text-emerald-700">ซิงก์ล่าสุดเมื่อ: ${new Date(cloudStatus.lastSyncedAt).toLocaleString('th-TH')} (แหล่งตั้งค่า: ${
                  creds.source === 'config_file' ? 'ไฟล์ supabase-config.js (ทุกคนเชื่อมอัตโนมัติ)' : 'เบราว์เซอร์แอดมินเครื่องนี้'
                })</p>`
              : ''
          }

          <form id="admin-cloud-form" class="space-y-3.5">
            <div>
              <label class="text-xs font-bold text-slate-700">Supabase Project URL</label>
              <input id="adm-sb-url" type="url" value="${escapeHtml(creds.url)}" placeholder="https://xxxxxxxxxxxx.supabase.co" class="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-mono text-xs focus:border-violet-500 focus:outline-none" />
            </div>
            <div>
              <label class="text-xs font-bold text-slate-700">Supabase Anon Public Key</label>
              <input id="adm-sb-key" type="password" value="${escapeHtml(creds.anonKey)}" placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." class="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-mono text-xs focus:border-violet-500 focus:outline-none" />
            </div>

            <div class="flex flex-wrap gap-2 pt-1">
              <button type="submit" class="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-violet-700">
                <i data-lucide="plug" class="h-4 w-4"></i>
                <span>บันทึกและทดสอบเชื่อมต่อ</span>
              </button>
              <button type="button" id="btn-cloud-pull" class="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100">
                <i data-lucide="refresh-cw" class="h-4 w-4"></i>
                <span>ดึงข้อมูลล่าสุดจากคลาวด์</span>
              </button>
              <button type="button" id="btn-cloud-push" class="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50">
                <i data-lucide="upload-cloud" class="h-4 w-4"></i>
                <span>อัปโหลดข้อมูลเครื่องนี้ขึ้นคลาวด์</span>
              </button>
            </div>
          </form>
        </div>

        <div class="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
          <h3 class="text-sm font-extrabold text-slate-900">วิธีเปิดให้ทุกคนบน GitHub Pages เชื่อมคลาวด์อัตโนมัติ</h3>
          <ol class="list-decimal space-y-2 pl-4 text-xs leading-relaxed text-slate-600">
            <li>สร้างโปรเจกต์ฟรีที่ <a href="https://supabase.com" target="_blank" rel="noreferrer" class="font-bold text-emerald-700 underline">supabase.com</a></li>
            <li>เปิดเมนู <strong>SQL Editor</strong> แล้วนำโค้ดจากไฟล์ <code class="rounded bg-slate-100 px-1 py-0.5 font-mono">supabase-schema.sql</code> ไปวางแล้วกด <strong>Run</strong></li>
            <li>ไปที่ <strong>Project Settings → API</strong> คัดลอก <strong>Project URL</strong> และ <strong>anon public key</strong> มาทดสอบด้านซ้าย</li>
            <li>นำโค้ดด้านล่างไปแก้ในไฟล์ <code class="rounded bg-slate-100 px-1 py-0.5 font-mono">supabase-config.js</code> บน GitHub เพื่อให้มือถือ/คอมทุกเครื่องซิงก์ฐานข้อมูลเดียวกัน!</li>
          </ol>

          <div class="space-y-2 rounded-2xl bg-slate-900 p-3.5 text-[11px] text-emerald-300">
            <div class="flex items-center justify-between text-slate-400">
              <span class="font-mono font-bold">supabase-config.js</span>
              <button type="button" id="btn-copy-sb-config" class="rounded-lg bg-white/10 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-white/20">คัดลอกโค้ด</button>
            </div>
            <pre class="overflow-x-auto whitespace-pre-wrap break-all font-mono text-[10px] leading-relaxed">${escapeHtml(configSnippet)}</pre>
          </div>
        </div>
      </div>
    `;

    document.getElementById('admin-cloud-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const url = document.getElementById('adm-sb-url').value.trim();
      const key = document.getElementById('adm-sb-key').value.trim();
      saveLocalSupabaseCreds(url, key);
      if (!url || !key) {
        cloudStatus.connected = false;
        cloudStatus.error = null;
        showToast('ยกเลิกการเชื่อมต่อคลาวด์แล้ว (กลับสู่ Local Mode)');
        renderAll();
        return;
      }
      await syncFromCloud(false);
    });

    document.getElementById('btn-cloud-pull').addEventListener('click', () => {
      void syncFromCloud(false);
    });

    document.getElementById('btn-cloud-push').addEventListener('click', async () => {
      try {
        await ensureSeededPasswordHashes();
        await pushEntireLocalStateToCloud(state);
        cloudStatus.connected = true;
        cloudStatus.lastSyncedAt = new Date().toISOString();
        cloudStatus.error = null;
        showToast('อัปโหลดข้อมูลทั้งหมดขึ้น Supabase Cloud เรียบร้อยแล้ว!');
        renderAll();
      } catch (err) {
        showToast(`⚠️ ${err?.message || 'อัปโหลดไม่สำเร็จ'}`);
      }
    });

    document.getElementById('btn-copy-sb-config').addEventListener('click', async () => {
      const liveUrl = document.getElementById('adm-sb-url').value.trim() || 'https://YOUR-PROJECT.supabase.co';
      const liveKey = document.getElementById('adm-sb-key').value.trim() || 'YOUR-ANON-PUBLIC-KEY';
      const snippet = `export const SUPABASE_CONFIG = {\n  url: '${liveUrl}',\n  anonKey: '${liveKey}',\n};\n`;
      try {
        await navigator.clipboard.writeText(snippet);
        showToast('คัดลอกโค้ด supabase-config.js แล้ว!');
      } catch {
        // ignore
      }
    });
  }

  refreshIcons();
}

// ==================== RENDER ALL & INIT ====================
function renderAll() {
  renderNavbar();
  renderScanner();
  renderRewards();
  renderDashboard();
  renderLeaderboard();
  if (activeTab === 'admin') {
    renderAdminPanel();
  }
  refreshIcons();
}

function bindEvents() {
  document.querySelectorAll('[data-nav-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.navTab));
  });

  // Auth Events
  document.getElementById('btn-open-auth').addEventListener('click', () => openAuthModal('login'));
  document
    .getElementById('btn-guest-banner-login')
    .addEventListener('click', () => openAuthModal('login'));
  document.getElementById('btn-close-auth').addEventListener('click', closeAuthModal);
  document
    .getElementById('btn-auth-tab-login')
    .addEventListener('click', () => setAuthModalMode('login'));
  document
    .getElementById('btn-auth-tab-register')
    .addEventListener('click', () => setAuthModalMode('register'));
  document.getElementById('login-form').addEventListener('submit', (e) => void handleLoginSubmit(e));
  document
    .getElementById('register-form')
    .addEventListener('submit', (e) => void handleRegisterSubmit(e));
  document.getElementById('btn-logout').addEventListener('click', handleLogout);

  document.getElementById('btn-fill-admin').addEventListener('click', () => {
    document.getElementById('login-username').value = 'admin';
    document.getElementById('login-password').value = 'admin1234';
  });
  document.getElementById('btn-fill-user').addEventListener('click', () => {
    document.getElementById('login-username').value = 'user';
    document.getElementById('login-password').value = 'user1234';
  });

  // Cloud Status Button
  document.getElementById('btn-cloud-status')?.addEventListener('click', () => {
    if (isAdmin()) {
      activeTab = 'admin';
      adminSubTab = 'cloud';
      renderAll();
    } else if (cloudStatus.connected) {
      void syncFromCloud(false);
    } else {
      openAuthModal('login', 'ล็อกอินด้วยบัญชี Admin เพื่อเชื่อมต่อฐานข้อมูลคลาวด์ Supabase');
    }
  });

  // Profile Events
  document.getElementById('btn-open-profile').addEventListener('click', openProfileModal);
  document.getElementById('btn-close-profile').addEventListener('click', closeProfileModal);
  document.getElementById('btn-cancel-profile').addEventListener('click', closeProfileModal);
  document.getElementById('profile-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const user = getCurrentUser();
    if (!user) return;
    user.name = document.getElementById('profile-edit-name').value.trim() || user.name;
    user.avatarEmoji = profileDraftAvatar;
    saveState();
    runCloudWrite(() => cloudUpsertUser(user));
    closeProfileModal();
    showToast('บันทึกโปรไฟล์เรียบร้อยแล้ว');
    renderAll();
  });

  // Scanner Events
  const fileInput = document.getElementById('file-input');
  document.getElementById('btn-hero-upload').addEventListener('click', () => fileInput.click());
  document.getElementById('btn-hero-camera').addEventListener('click', openCamera);
  document.getElementById('btn-cancel-camera').addEventListener('click', () => {
    stopCamera();
    renderScanner();
  });
  document.getElementById('btn-capture-photo').addEventListener('click', captureFromCamera);
  document.getElementById('btn-reset-scanner').addEventListener('click', resetScanner);

  fileInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) void handleFileSelected(file);
  });

  const dropzone = document.getElementById('dropzone');
  dropzone.addEventListener('click', () => fileInput.click());
  dropzone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') fileInput.click();
  });
  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('border-emerald-500', 'bg-emerald-50/70');
  });
  dropzone.addEventListener('dragleave', () => {
    dropzone.classList.remove('border-emerald-500', 'bg-emerald-50/70');
  });
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('border-emerald-500', 'bg-emerald-50/70');
    const file = e.dataTransfer?.files?.[0];
    if (file) void handleFileSelected(file);
  });

  // Rewards sub-view buttons
  document.getElementById('btn-rewards-sub-store').addEventListener('click', () => {
    rewardsSubView = 'store';
    renderRewards();
  });
  document.getElementById('btn-rewards-sub-vouchers').addEventListener('click', () => {
    rewardsSubView = 'vouchers';
    renderRewards();
  });
}

async function initApp() {
  bindEvents();
  await ensureSeededPasswordHashes();
  renderAll();
  await syncFromCloud(true);

  // ซิงก์ข้อมูลล่าสุดอัตโนมัติทุก 25 วินาทีเมื่อเชื่อมต่อ Supabase Cloud
  window.setInterval(() => {
    if (cloudStatus.connected && !document.hidden) {
      void syncFromCloud(true);
    }
  }, 25000);
}

void initApp();
