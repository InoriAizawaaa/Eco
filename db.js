/**
 * EcoScan AI — Cloud Database Adapter (Supabase + LocalStorage fallback)
 * รองรับการทำงานบน GitHub Pages โดยตรงผ่าน @supabase/supabase-js ESM CDN
 */
import { SUPABASE_CONFIG } from './supabase-config.js';

const LOCAL_CLOUD_CREDS_KEY = 'ecoscan_supabase_creds_v1';

let supabaseClient = null;
let activeCreds = null;
let createClientFn = null;

export function getSavedSupabaseCreds() {
  // 1. ใช้ค่าจากไฟล์ supabase-config.js ก่อน (เพื่อให้ผู้ใช้ทุกคนบน GitHub Pages ต่อคลาวด์อัตโนมัติ)
  const fileUrl = (SUPABASE_CONFIG?.url || '').trim();
  const fileKey = (SUPABASE_CONFIG?.anonKey || '').trim();
  if (fileUrl && fileKey) {
    return { url: fileUrl, anonKey: fileKey, source: 'config_file' };
  }

  // 2. Fallback: ค่าที่แอดมินกรอกทดสอบไว้ในหน้าหลังบ้านของเบราว์เซอร์นี้
  try {
    const raw = localStorage.getItem(LOCAL_CLOUD_CREDS_KEY);
    if (!raw) return { url: '', anonKey: '', source: 'none' };
    const parsed = JSON.parse(raw);
    if (parsed?.url && parsed?.anonKey) {
      return {
        url: String(parsed.url).trim(),
        anonKey: String(parsed.anonKey).trim(),
        source: 'local_admin',
      };
    }
  } catch {
    // ignore
  }
  return { url: '', anonKey: '', source: 'none' };
}

export function saveLocalSupabaseCreds(url, anonKey) {
  const cleanUrl = (url || '').trim();
  const cleanKey = (anonKey || '').trim();
  if (!cleanUrl || !cleanKey) {
    localStorage.removeItem(LOCAL_CLOUD_CREDS_KEY);
  } else {
    localStorage.setItem(
      LOCAL_CLOUD_CREDS_KEY,
      JSON.stringify({ url: cleanUrl, anonKey: cleanKey }),
    );
  }
  supabaseClient = null;
  activeCreds = null;
}

export async function getSupabaseClient() {
  const creds = getSavedSupabaseCreds();
  if (!creds.url || !creds.anonKey) return null;

  if (
    supabaseClient &&
    activeCreds &&
    activeCreds.url === creds.url &&
    activeCreds.anonKey === creds.anonKey
  ) {
    return supabaseClient;
  }

  if (!createClientFn) {
    const mod = await import(
      /* @vite-ignore */ 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm'
    );
    createClientFn = mod.createClient;
  }

  supabaseClient = createClientFn(creds.url, creds.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  activeCreds = creds;
  return supabaseClient;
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

/** โหลดข้อมูลทั้งหมดจาก Supabase (และ seed ข้อมูลเริ่มต้นให้อัตโนมัติถ้าตารางยังว่าง) */
export async function pullFullStateFromCloud(seedDefaults) {
  const client = await getSupabaseClient();
  if (!client) return { connected: false };

  const [usersRes, rewardsRes, subsRes, vouchersRes, settingsRes] = await Promise.all([
    client.from('eco_users').select('*').order('created_at', { ascending: true }),
    client.from('eco_rewards').select('*').order('created_at', { ascending: false }),
    client.from('eco_submissions').select('*').order('created_at', { ascending: false }).limit(120),
    client.from('eco_vouchers').select('*').order('redeemed_at', { ascending: false }).limit(120),
    client.from('eco_settings').select('*').eq('id', 'global').maybeSingle(),
  ]);

  const firstError =
    usersRes.error || rewardsRes.error || subsRes.error || vouchersRes.error || settingsRes.error;
  if (firstError) {
    throw new Error(
      `เชื่อมต่อ Supabase ไม่สำเร็จ: ${firstError.message} (ตรวจสอบว่ารันไฟล์ supabase-schema.sql แล้ว)`,
    );
  }

  let users = (usersRes.data || []).map(rowToUser);
  let rewards = (rewardsRes.data || []).map(rowToReward);
  const submissions = (subsRes.data || []).map(rowToSubmission);
  const vouchers = (vouchersRes.data || []).map(rowToVoucher);
  let backendConfig = settingsRes.data?.config || null;

  // Seed default Admin/User, Rewards, and Settings on first-ever empty database
  if (users.length === 0 && seedDefaults?.users?.length) {
    const { error } = await client.from('eco_users').upsert(seedDefaults.users.map(userToRow));
    if (!error) users = seedDefaults.users;
  }
  if (rewards.length === 0 && seedDefaults?.rewards?.length) {
    const { error } = await client.from('eco_rewards').upsert(seedDefaults.rewards.map(rewardToRow));
    if (!error) rewards = seedDefaults.rewards;
  }
  if (!backendConfig && seedDefaults?.backendConfig) {
    const { error } = await client.from('eco_settings').upsert({
      id: 'global',
      config: seedDefaults.backendConfig,
      updated_at: new Date().toISOString(),
    });
    if (!error) backendConfig = seedDefaults.backendConfig;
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
  const client = await getSupabaseClient();
  if (!client) return;
  const { error } = await client.from('eco_users').upsert(userToRow(user));
  if (error) throw new Error(error.message);
}

export async function cloudInsertSubmission(sub) {
  const client = await getSupabaseClient();
  if (!client) return;
  const { error } = await client.from('eco_submissions').insert(submissionToRow(sub));
  if (error) throw new Error(error.message);
}

export async function cloudDeleteSubmission(subId) {
  const client = await getSupabaseClient();
  if (!client) return;
  const { error } = await client.from('eco_submissions').delete().eq('id', subId);
  if (error) throw new Error(error.message);
}

export async function cloudUpsertReward(reward) {
  const client = await getSupabaseClient();
  if (!client) return;
  const { error } = await client.from('eco_rewards').upsert(rewardToRow(reward));
  if (error) throw new Error(error.message);
}

export async function cloudDeleteReward(rewardId) {
  const client = await getSupabaseClient();
  if (!client) return;
  const { error } = await client.from('eco_rewards').delete().eq('id', rewardId);
  if (error) throw new Error(error.message);
}

export async function cloudUpsertVoucher(voucher) {
  const client = await getSupabaseClient();
  if (!client) return;
  const { error } = await client.from('eco_vouchers').upsert(voucherToRow(voucher));
  if (error) throw new Error(error.message);
}

export async function cloudSaveBackendConfig(config) {
  const client = await getSupabaseClient();
  if (!client) return;
  const { error } = await client.from('eco_settings').upsert({
    id: 'global',
    config,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
}

/** ดันข้อมูลทั้งหมดในเครื่องขึ้น Supabase (ใช้ตอนเชื่อมครั้งแรก) */
export async function pushEntireLocalStateToCloud(stateObj) {
  const client = await getSupabaseClient();
  if (!client) throw new Error('ยังไม่ได้ตั้งค่า Supabase URL และ Anon Key');

  if (stateObj.users?.length) {
    const { error } = await client.from('eco_users').upsert(stateObj.users.map(userToRow));
    if (error) throw new Error(`บันทึก users ไม่สำเร็จ: ${error.message}`);
  }
  if (stateObj.rewards?.length) {
    const { error } = await client.from('eco_rewards').upsert(stateObj.rewards.map(rewardToRow));
    if (error) throw new Error(`บันทึก rewards ไม่สำเร็จ: ${error.message}`);
  }
  if (stateObj.submissions?.length) {
    const { error } = await client
      .from('eco_submissions')
      .upsert(stateObj.submissions.map(submissionToRow));
    if (error) throw new Error(`บันทึก submissions ไม่สำเร็จ: ${error.message}`);
  }
  if (stateObj.vouchers?.length) {
    const { error } = await client.from('eco_vouchers').upsert(stateObj.vouchers.map(voucherToRow));
    if (error) throw new Error(`บันทึก vouchers ไม่สำเร็จ: ${error.message}`);
  }
  if (stateObj.backendConfig) {
    await cloudSaveBackendConfig(stateObj.backendConfig);
  }
}
