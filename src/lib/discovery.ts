import type { Match } from "@/types";
import { supabase } from "@/lib/supabase";
import type { DiscoveryFilters } from "@/types";

export interface DBProfile {
  id: string;
  username: string;
  first_name: string | null;
  email?: string | null;
  age: number | null;
  date_of_birth?: string | null;
  bio: string | null;
  photos: string[] | null;
  interests: string[] | null;
  country: string | null;
  city: string | null;
  gender: string | null;
  looking_for: string | null;
  relationship_goal: string | null;
  verified: boolean;
  last_active_at: string | null;
  show_online_status: boolean;
  languages: string[] | null;
  occupation: string | null;
  discovery_mode: string | null;
  boosted_until?: string | null;
}

import type { Profile } from "@/types";

export function computeAge(dob: string | null, fallback: number | null): number {
  if (dob) {
    const birth = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    if (age >= 18 && age <= 100) return age;
  }
  return fallback && fallback >= 18 && fallback <= 100 ? fallback : 25;
}

function isOnline(lastActiveAt: string | null): boolean {
  if (!lastActiveAt) return false;
  const diff = Date.now() - new Date(lastActiveAt).getTime();
  return diff < 5 * 60 * 1000;
}

function getLastSeen(lastActiveAt: string | null): string {
  if (!lastActiveAt) return "a while ago";
  const diff = Date.now() - new Date(lastActiveAt).getTime();
  if (diff < 60000) return "Just now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
}

export function dbProfileToProfile(p: DBProfile): Profile {
  const age = computeAge(p.date_of_birth ?? null, p.age);
  const online = isOnline(p.last_active_at);
  return {
    id: p.id,
    name: p.first_name || p.username || "Spark User",
    age,
    distance: 0, // Unknown until both users opt in to precise location sharing.
    bio: p.bio || "Hey there! I'm using Spark Dating.",
    photos: (p.photos && p.photos.length > 0) ? p.photos : [],
    tags: p.interests?.slice(0, 5) || [],
    interests: p.interests || [],
    isOnline: online && (p.show_online_status !== false),
    lastSeen: online ? undefined : getLastSeen(p.last_active_at),
    verified: p.verified || false,
    gender: p.gender || undefined,
    country: p.country || undefined,
    city: p.city || undefined,
    relationshipGoal: p.relationship_goal || undefined,
    occupation: p.occupation || undefined,
    languages: p.languages || undefined,
  };
}

// African country codes
const AFRICA_COUNTRY_CODES = [
  "TZ","KE","UG","RW","BI","NG","GH","ZA","ET","EG","MA","SN","CI","CM",
  "ZM","ZW","MZ","AO","MW","SD","TN","LY","DZ","BF","GN","MG","NE","SL",
  "SO","SS","ML","TD","NA","BW","LS","SZ","DJ","ER","GM","GW","LR","MR",
  "MU","CV","KM","GA","GQ","CG","CD","CF","ST","SC","BJ","TG","RW","BW",
];

export type DiscoveryResult =
  | { status: "success"; profiles: Profile[] }
  | { status: "error"; message: string }
  | { status: "empty" };

/**
 * Fetch discovery profiles.
 * Returns a typed result instead of silently returning [] on errors.
 * The caller must handle all three cases: success, error, empty.
 */
export async function fetchDiscoveryProfiles(
  currentUserId: string,
  filters: DiscoveryFilters,
  page = 0,
  pageSize = 15
): Promise<Profile[]> {
  const result = await fetchDiscoveryProfilesSafe(currentUserId, filters, page, pageSize);
  if (result.status === "success") return result.profiles;
  if (result.status === "empty") return [];
  // On error, throw so callers can show real error state
  throw new Error(result.message);
}

export async function fetchDiscoveryProfilesSafe(
  currentUserId: string,
  filters: DiscoveryFilters,
  page = 0,
  pageSize = 15
): Promise<DiscoveryResult> {
  console.log("[Discovery] Starting fetch. userId:", currentUserId, "filters:", JSON.stringify(filters), "page:", page);

  if (!currentUserId) {
    console.error("[Discovery] No currentUserId — authentication not ready");
    return { status: "error", message: "Not authenticated. Please log in again." };
  }

  // Step 1: Get already-swiped profile IDs
  const { data: swipedData, error: swipeError } = await supabase
    .from("swipes")
    .select("swiped_profile_id")
    .eq("swiper_id", currentUserId);

  if (swipeError) {
    console.error("[Discovery] Failed to load swipes:", swipeError);
    // Don't abort — just proceed without swipe exclusion
  }

  const swipedIds = (swipedData || []).map((s: { swiped_profile_id: string }) => s.swiped_profile_id);
  console.log("[Discovery] Swiped profiles to exclude:", swipedIds.length);

  // Step 2: Get blocked user IDs (both directions)
  const { data: blockedByMe, error: blockError1 } = await supabase
    .from("blocks")
    .select("blocked_id")
    .eq("blocker_id", currentUserId);

  const { data: blockedMe, error: blockError2 } = await supabase
    .from("blocks")
    .select("blocker_id")
    .eq("blocked_id", currentUserId);

  if (blockError1) console.warn("[Discovery] Could not load blocks (blocker):", blockError1.message);
  if (blockError2) console.warn("[Discovery] Could not load blocks (blocked):", blockError2.message);

  const blockedIds = [
    ...(blockedByMe || []).map((b: { blocked_id: string }) => b.blocked_id),
    ...(blockedMe || []).map((b: { blocker_id: string }) => b.blocker_id),
  ];

  // All IDs to exclude (swiped + blocked + self)
  const excludeIds = [...new Set([...swipedIds, ...blockedIds, currentUserId])];
  console.log("[Discovery] Total excluded IDs:", excludeIds.length);

  // Fetch only safe public fields through the authenticated database function.
  const dbGender = filters.gender === "women" ? "woman" : filters.gender === "men" ? "man" : filters.gender;
  const { data, error } = await supabase.rpc("get_public_profiles", {
    p_exclude_ids: excludeIds,
    p_country: filters.country || null,
    p_mode: filters.discoveryMode || "worldwide",
    p_gender: dbGender || null,
    p_relationship_goal: filters.relationshipGoal || null,
    p_language: filters.language || null,
    p_verified_only: Boolean(filters.verifiedOnly),
    p_page: page,
    p_page_size: pageSize,
  });

  if (error) {
    console.error("[Discovery] QUERY ERROR:", error.code, error.message, error.details, error.hint);
    return {
      status: "error",
      message: `Discovery query failed: ${error.message} (code: ${error.code})`,
    };
  }

  console.log("[Discovery] Raw results from DB:", data?.length ?? 0, "profiles");

  if (!data || data.length === 0) {
    console.log("[Discovery] Query returned 0 results — genuinely empty for these filters");
    return { status: "empty" };
  }

  // Step 9: Post-process — age filtering with null-safe logic
  // ONLY apply age filter when both ageMin and ageMax are at non-default values
  // Default is 18-60. If user changed it, apply filter.
  const ageMin = filters.ageMin ?? 18;
  const ageMax = filters.ageMax ?? 99;
  const usingAgeFilter = ageMin > 18 || ageMax < 99;

  let filtered: DBProfile[];
  if (usingAgeFilter) {
    filtered = (data as DBProfile[]).filter((p) => {
      const effectiveAge = computeAge(p.date_of_birth ?? null, p.age);
      // If no age data at all, include the user (don't exclude unknowns)
      if (!p.date_of_birth && (p.age === null || p.age === undefined)) return true;
      return effectiveAge >= ageMin && effectiveAge <= ageMax;
    });
    console.log("[Discovery] After age filter (", ageMin, "-", ageMax, "):", filtered.length, "profiles");
  } else {
    filtered = data as DBProfile[];
    console.log("[Discovery] Age filter not applied (default range) — keeping all", filtered.length, "profiles");
  }

  if (filtered.length === 0) {
    return { status: "empty" };
  }

  // Step 10: Sort — boosted profiles first, then by activity
  const sorted = filtered.sort((a, b) => {
    const aBoosted = a.boosted_until && new Date(a.boosted_until) > new Date();
    const bBoosted = b.boosted_until && new Date(b.boosted_until) > new Date();
    if (aBoosted && !bBoosted) return -1;
    if (!aBoosted && bBoosted) return 1;
    const aTime = a.last_active_at ? new Date(a.last_active_at).getTime() : 0;
    const bTime = b.last_active_at ? new Date(b.last_active_at).getTime() : 0;
    return bTime - aTime;
  });

  console.log("[Discovery] Final profiles to return:", sorted.length);
  return { status: "success", profiles: sorted.map(dbProfileToProfile) };
}

export async function recordSwipe(
  swiperId: string,
  swipedProfileId: string,
  direction: "left" | "right" | "super"
): Promise<{ matched: boolean; matchId?: string }> {
  const { error: swipeErr } = await supabase.from("swipes").upsert({
    swiper_id: swiperId,
    swiped_profile_id: swipedProfileId,
    direction,
  }, { onConflict: "swiper_id,swiped_profile_id" });

  if (swipeErr) throw new Error(`Could not save swipe: ${swipeErr.message}`);

  if (direction === "left") {
    const { error: passError } = await supabase.from("passes").upsert({
      from_user_id: swiperId,
      to_user_id: swipedProfileId,
    }, { onConflict: "from_user_id,to_user_id" });
    if (passError) throw new Error(`Could not save pass: ${passError.message}`);
    return { matched: false };
  }

  const { error: likeError } = await supabase.from("likes").upsert({
    from_user_id: swiperId,
    to_user_id: swipedProfileId,
    type: direction === "super" ? "super_like" : "like",
  }, { onConflict: "from_user_id,to_user_id" });
  if (likeError) throw new Error(`Could not save like: ${likeError.message}`);

  // Check for mutual match (DB trigger creates it automatically)
  const { data: match, error: matchError } = await supabase
    .from("matches")
    .select("id")
    .or(
      `and(user1_id.eq.${swiperId},user2_id.eq.${swipedProfileId}),and(user1_id.eq.${swipedProfileId},user2_id.eq.${swiperId})`
    )
    .eq("status", "active")
    .maybeSingle();

  if (matchError) throw new Error(`Could not check match status: ${matchError.message}`);
  if (match) return { matched: true, matchId: match.id };
  return { matched: false };
}

export async function fetchUserMatches(userId: string): Promise<Match[]> {
  const { data, error } = await supabase.rpc("get_user_matches");
  if (error) {
    console.error("[Discovery] Fetch matches error:", error);
    return [];
  }

  return (data || []).map((row: Record<string, unknown>) => {
    const profile = dbProfileToProfile({
      id: row.profile_id as string,
      username: row.username as string,
      first_name: row.first_name as string | null,
      age: row.age as number | null,
      bio: row.bio as string | null,
      photos: row.photos as string[] | null,
      interests: row.interests as string[] | null,
      country: row.country as string | null,
      city: row.city as string | null,
      gender: row.gender as string | null,
      looking_for: row.looking_for as string | null,
      relationship_goal: row.relationship_goal as string | null,
      verified: row.verified as boolean,
      last_active_at: row.last_active_at as string | null,
      show_online_status: row.show_online_status as boolean,
      languages: row.languages as string[] | null,
      occupation: row.occupation as string | null,
      discovery_mode: row.discovery_mode as string | null,
      boosted_until: row.boosted_until as string | null,
    });
    const lastMessageAt = row.last_message_created_at as string | null;
    return {
      id: row.match_id as string,
      profile,
      matchedAt: row.matched_at as string,
      lastMessage: (row.last_message_text as string | null) || undefined,
      lastMessageTime: lastMessageAt ? getLastSeen(lastMessageAt) : undefined,
      unread: Number(row.unread_count || 0),
      status: row.status as string,
    } as Match;
  });
}
