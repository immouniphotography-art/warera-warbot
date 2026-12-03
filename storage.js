import { createClient } from "@supabase/supabase-js";

const STORAGE_KEY = "warera_revo_history_v3";

function createSbClient() {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (url && key) return createClient(url, key);
  return null;
}

export function getStorageBadgeText() {
  return createSbClient() ? "Supabase متصل" : "وضع محلي جاهز لـ Cloudflare";
}

export async function recordSnapshot(player) {
  const item = {
    user_id: player.userId,
    player_name: player.playerName,
    country_name: player.countryName,
    game_url: player.gameUrl,
    payload: player,
    recorded_at: new Date().toISOString()
  };
  const current = readLocal();
  localStorage.setItem(STORAGE_KEY, JSON.stringify([item, ...current].slice(0, 80)));
  const sb = createSbClient();
  if (sb) {
    const { error } = await sb.from("warera_user_snapshots").insert([item]);
    if (!error) return { synced: true, item };
  }
  return { synced: false, item };
}

export async function fetchHistory(userId = "", limit = 25) {
  const sb = createSbClient();
  if (sb) {
    let query = sb
      .from("warera_user_snapshots")
      .select("*")
      .order("recorded_at", { ascending: false })
      .limit(limit);
    if (userId) query = query.eq("user_id", userId);
    const { data, error } = await query;
    if (!error && Array.isArray(data) && data.length > 0) return data;
  }
  const local = readLocal();
  return (userId ? local.filter((row) => row.user_id === userId) : local).slice(0, limit);
}

function readLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
