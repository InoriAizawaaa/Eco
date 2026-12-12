/**
 * EcoScan AI — Direct Supabase PostgREST Client (Zero external CDN dependencies!)
 * เชื่อมต่อ Supabase โดยตรงด้วย native fetch() ทำงานเร็ว เสถียร และรองรับทั้ง sb_publishable_ และ anon key
 */
import { SUPABASE_CONFIG } from './supabase-config.js?v=4';

const LOCAL_CLOUD_CREDS_KEY = 'ecoscan_supabase_creds_v2';

export function getSavedSupabaseCreds() {
  // 1. ถ้าแอดมินกรอกคีย์ใหม่ในหน้าหลังบ้าน ให้ลองใช้ค่านั้นก่อน
  try {
    const raw = localStorage.getItem(LOCAL_CLOUD_CREDS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.url && parsed?.anonKey) {
        return {
          url: String(parsed.url).trim().replace(/\/+$/, ''),
          anonKey: String(parsed.anonKey).trim(),
          source: 'local_admin',
        };
      }
    }
  } catch {
    // ignore
  }

  // 2. ใช้ค่าจากไฟล์ supabase-config.js (ค่ามาตรฐานสำหรับทุกเครื่องที่เข้าเว็บ GitHub Pages)
  const fileUrl = (SUPABASE_CONFIG?.url || '').trim().replace(/\/+$/, '');
  const fileKey = (SUPABASE_CONFIG?.anonKey || '').trim();
  if (fileUrl && fileKey) {
    return { url: fileUrl, anonKey: fileKey, source: 'config_file' };
  }

  return { url: '', anonKey: '', source: 'none' };
}

export function saveLocalSupabaseCreds(url, anonKey) {
  const cleanUrl = (url || '').trim().replace(/\/+$/, '');
  const cleanKey = (anonKey || '').trim();
  // ล้างคีย์เก่าเวอร์ชัน v1 ที่อาจมี URL พิมพ์ผิดค้างอยู่
  localStorage.removeItem('ecoscan_supabase_creds_v1');

  if (!cleanUrl || !cleanKey) {
    localStorage.removeItem(LOCAL_CLOUD_CREDS_KEY);
  } else {
    localStorage.setItem(
      LOCAL_CLOUD_CREDS_KEY,
      JSON.stringify({ url: cleanUrl, anonKey: cleanKey }),
    );
  }
}

async function sbRequest(pathWithQuery, { method = 'GET', body = null, prefer = '' } = {}) {
  const creds = getSavedSupabaseCreds();
  if (!creds.url || !creds.anonKey) {
    throw new Error('ยังไม่ได้ตั้งค่า Supabase URL และ Publishable Key');
  }

  const headers = {
    apikey: creds.anonKey,
    Accept: 'application/json',
  };

  // ส่ง Authorization เฉพาะเมื่อเป็น legacy JWT anon key (ขึ้นต้นด้วย eyJ)
  // ส่วน sb_publishable_ ใช้ header apikey โดยตรงตามมาตรฐานใหม่ของ Supabase
  if (creds.anonKey.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${creds.anonKey}`;
  }
  if (body !== null) {
    headers['Content-Type'] = 'application/json';
  }
  if (prefer) {
    headers.Prefer = prefer;
  }

  let res;
  try {
    res = await fetch(`${creds.url}/rest/v1/${pathWithQuery}`, {
      method,
      headers,
      body: body !== null ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    });
  } catch (networkErr) {
    throw new Error(
      `ไม่สามารถติดต่อไปยัง ${creds.url} ได้ (${networkErr?.message || 'Failed to fetch'}) กรุณาตรวจ URL หรืออินเทอร์เน็ต`,
    );
  }

  const text = await res.text();
  let json = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
  }

  if (!res.ok) {
    const code = json?.code || res.status;
    const msg = json?.message || text || `HTTP ${res.status}`;
    if (String(code) === '42501' || msg.includes('permission denied')) {
      throw new Error(
        'ยังไม่ได้เปิดสิทธิ์ GRANT ให้ตารางใน Supabase กรุณารันคำสั่ง GRANT ใน SQL Editor (ดูในไฟล์ supabase-schema.sql)',
      );
    }
    throw new Error(`Supabase error (${code}): ${msg}`);
  }

  return json;
}

// ==================== MAPPERS (snake_case <-> camelCase) ====================
function userToRow(u) {
  return {
    id: u.id,
    username: u.username,
    password_hash: u.passwordHash,
    role: u.role,
    name: u.name,
    avatar_emoji: u.avatarEmoji,
    points_balance: u.pointsBalance,
    lifetime_points: u.lifetimePoints,
    claimed_mission_ids: u.claimedMissionIds || [],
    created_at: u.createdAt || new Date().toISOString(),
  };
}

function rowToUser(r) {
  return {
    id: r.id,
    username: r.username,
    passwordHash: r.password_hash,
    role: r.role,
    name: r.name,
    avatarEmoji: r.avatar_emoji || '🌱',
    pointsBalance: Number(r.points_balance) || 0,
    lifetimePoints: Number(r.lifetime_points) || 0,
    claimedMissionIds: Array.isArray(r.claimed_mission_ids) ? r.claimed_mission_ids : [],
    createdAt: r.created_at,
  };
}

function rewardToRow(r) {
  return {
    id: r.id,
    title_th: r.titleTh,
    partner_th: r.partnerTh,
    description_th: r.descriptionTh || '',
    category: r.category || 'voucher',
    points_cost: r.pointsCost,
    stock: r.stock,
    badge_th: r.badgeTh || null,
    accent_gradient: r.accentGradient || 'from-emerald-500 to-teal-600',
    icon: r.icon || 'gift',
  };
}

function rowToReward(r) {
  return {
    id: r.id,
    titleTh: r.title_th,
    partnerTh: r.partner_th,
    descriptionTh: r.description_th || '',
    category: r.category || 'voucher',
    pointsCost: Number(r.points_cost) || 100,
    stock: Number(r.stock) || 0,
    badgeTh: r.badge_th || undefined,
    accentGradient: r.accent_gradient || 'from-emerald-500 to-teal-600',
    icon: r.icon || 'gift',
  };
}

function submissionToRow(s) {
  return {
    id: s.id,
    user_id: s.userId,
    user_name: s.userName,
    image_data_url: s.imageDataUrl,
    image_hash: s.imageHash,
    evaluation: s.evaluation,
    created_at: s.createdAt || new Date().toISOString(),
  };
}

function rowToSubmission(r) {
  return {
    id: r.id,
    userId: r.user_id,
    userName: r.user_name,
    imageDataUrl: r.image_data_url,
    imageHash: r.image_hash,
    evaluation: r.evaluation,
    createdAt: r.created_at,
  };
}

function voucherToRow(v) {
  return {
    id: v.id,
    user_id: v.userId,
    user_name: v.userName,
    reward_id: v.rewardId,
    reward_title_th: v.rewardTitleTh,
    partner_th: v.partnerTh,
    points_spent: v.pointsSpent,
    code: v.code,
    redeemed_at: v.redeemedAt || new Date().toISOString(),
    used: Boolean(v.used),
  };
}

function rowToVoucher(r) {
  return {
    id: r.id,
    userId: r.user_id,
    userName: r.user_name,
    rewardId: r.reward_id,
    rewardTitleTh: r.reward_title_th,
    partnerTh: r.partner_th,
    pointsSpent: Number(r.points_spent) || 0,
    code: r.code,
    redeemedAt: r.redeemed_at,
    used: Boolean(r.used),
  };
}

// ==================== HIGH-LEVEL CLOUD OPERATIONS ====================

export async function pullFullStateFromCloud(seedDefaults) {
  const creds = getSavedSupabaseCreds();
  if (!creds.url || !creds.anonKey) return { connected: false };

  const [usersData, rewardsData, subsData, vouchersData, settingsData] = await Promise.all([
    sbRequest('eco_users?select=*&order=created_at.asc'),
    sbRequest('eco_rewards?select=*&order=created_at.desc'),
    sbRequest('eco_submissions?select=*&order=created_at.desc&limit=120'),
    sbRequest('eco_vouchers?select=*&order=redeemed_at.desc&limit=120'),
    sbRequest('eco_settings?select=*&id=eq.global'),
  ]);

  let users = Array.isArray(usersData) ? usersData.map(rowToUser) : [];
  let rewards = Array.isArray(rewardsData) ? rewardsData.map(rowToReward) : [];
  const submissions = Array.isArray(subsData) ? subsData.map(rowToSubmission) : [];
  const vouchers = Array.isArray(vouchersData) ? vouchersData.map(rowToVoucher) : [];
  let backendConfig = Array.isArray(settingsData) && settingsData[0] ? settingsData[0].config : null;

  // Seed default Admin/User, Rewards, and Settings when tables are brand new
  if (users.length === 0 && seedDefaults?.users?.length) {
    await sbRequest('eco_users', {
      method: 'POST',
      body: seedDefaults.users.map(userToRow),
      prefer: 'resolution=merge-duplicates,return=minimal',
    });
    users = seedDefaults.users;
  }
  if (rewards.length === 0 && seedDefaults?.rewards?.length) {
    await sbRequest('eco_rewards', {
      method: 'POST',
      body: seedDefaults.rewards.map(rewardToRow),
      prefer: 'resolution=merge-duplicates,return=minimal',
    });
    rewards = seedDefaults.rewards;
  }
  if (!backendConfig && seedDefaults?.backendConfig) {
    await sbRequest('eco_settings', {
      method: 'POST',
      body: {
        id: 'global',
        config: seedDefaults.backendConfig,
        updated_at: new Date().toISOString(),
      },
      prefer: 'resolution=merge-duplicates,return=minimal',
    });
    backendConfig = seedDefaults.backendConfig;
  }

  return {
    connected: true,
    users,
    rewards,
    submissions,
    vouchers,
    backendConfig,
  };
}

export async function cloudUpsertUser(user) {
  await sbRequest('eco_users', {
    method: 'POST',
    body: userToRow(user),
    prefer: 'resolution=merge-duplicates,return=minimal',
  });
}

export async function cloudInsertSubmission(sub) {
  await sbRequest('eco_submissions', {
    method: 'POST',
    body: submissionToRow(sub),
    prefer: 'return=minimal',
  });
}

export async function cloudDeleteSubmission(subId) {
  await sbRequest(`eco_submissions?id=eq.${encodeURIComponent(subId)}`, {
    method: 'DELETE',
    prefer: 'return=minimal',
  });
}

export async function cloudUpsertReward(reward) {
  await sbRequest('eco_rewards', {
    method: 'POST',
    body: rewardToRow(reward),
    prefer: 'resolution=merge-duplicates,return=minimal',
  });
}

export async function cloudDeleteReward(rewardId) {
  await sbRequest(`eco_rewards?id=eq.${encodeURIComponent(rewardId)}`, {
    method: 'DELETE',
    prefer: 'return=minimal',
  });
}

export async function cloudUpsertVoucher(voucher) {
  await sbRequest('eco_vouchers', {
    method: 'POST',
    body: voucherToRow(voucher),
    prefer: 'resolution=merge-duplicates,return=minimal',
  });
}

export async function cloudSaveBackendConfig(config) {
  await sbRequest('eco_settings', {
    method: 'POST',
    body: {
      id: 'global',
      config,
      updated_at: new Date().toISOString(),
    },
    prefer: 'resolution=merge-duplicates,return=minimal',
  });
}

export async function pushEntireLocalStateToCloud(stateObj) {
  if (stateObj.users?.length) {
    await sbRequest('eco_users', {
      method: 'POST',
      body: stateObj.users.map(userToRow),
      prefer: 'resolution=merge-duplicates,return=minimal',
    });
  }
  if (stateObj.rewards?.length) {
    await sbRequest('eco_rewards', {
      method: 'POST',
      body: stateObj.rewards.map(rewardToRow),
      prefer: 'resolution=merge-duplicates,return=minimal',
    });
  }
  if (stateObj.submissions?.length) {
    await sbRequest('eco_submissions', {
      method: 'POST',
      body: stateObj.submissions.map(submissionToRow),
      prefer: 'resolution=merge-duplicates,return=minimal',
    });
  }
  if (stateObj.vouchers?.length) {
    await sbRequest('eco_vouchers', {
      method: 'POST',
      body: stateObj.vouchers.map(voucherToRow),
      prefer: 'resolution=merge-duplicates,return=minimal',
    });
  }
  if (stateObj.backendConfig) {
    await cloudSaveBackendConfig(stateObj.backendConfig);
  }
}
