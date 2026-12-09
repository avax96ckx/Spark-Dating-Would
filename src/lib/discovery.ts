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
  const age = computeAge(p.date_of_birth, p.age);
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

  // Step 3: Build base query — MINIMAL required conditions only
  // IMPORTANT: Do NOT use onboarding_completed filter — not all fields are required
  // IMPORTANT: Do NOT require photos — photo-less profiles must still appear
  // IMPORTANT: Do NOT filter by looking_for here — use gender filter from UI only
  let query = supabase
    .from("user_profiles")
    .select(
      "id, username, first_name, email, age, date_of_birth, bio, photos, " +
      "interests, country, city, gender, looking_for, relationship_goal, " +
      "verified, last_active_at, show_online_status, languages, occupation, " +
      "discovery_mode, boosted_until, pause_dating"
    )
    .eq("suspended", false)
    .eq("banned", false)
    .is("deleted_at", null)
    .or("pause_dating.is.null,pause_dating.eq.false")
    .range(page * pageSize, (page + 1) * pageSize - 1)
    .order("last_active_at", { ascending: false });

  // Exclude already-seen, blocked, and self
  if (excludeIds.length > 0) {
    query = query.not("id", "in", `(${excludeIds.join(",")})`);
  }

  // Step 4: Discovery mode / country filter
  if (filters.discoveryMode === "nearby" || filters.discoveryMode === "country") {
    // Only filter by country if we actually have one
    if (filters.country && filters.country !== "") {
      console.log("[Discovery] Filtering by country:", filters.country);
      query = query.eq("country", filters.country);
    }
  } else if (filters.discoveryMode === "africa") {
    console.log("[Discovery] Filtering by Africa countries");
    query = query.in("country", AFRICA_COUNTRY_CODES);
  } else {
    // worldwide — if explicit country set, apply it; otherwise no country filter
    if (filters.country && filters.country !== "") {
      console.log("[Discovery] Worldwide with country filter:", filters.country);
      query = query.eq("country", filters.country);
    }
    // else: no country filter = worldwide
  }

  // Step 5: Gender filter — ONLY if explicitly NOT "everyone" and NOT empty
  // "women" → show profiles where gender = 'woman'  
  // "men" → show profiles where gender = 'man'
  // "everyone" or "" → no gender filter at all
  if (filters.gender && filters.gender !== "everyone" && filters.gender !== "") {
    // Normalize: FilterSheet sends "women"/"men", DB stores "woman"/"man"
    const dbGender = filters.gender === "women" ? "woman" : filters.gender === "men" ? "man" : filters.gender;
    console.log("[Discovery] Gender filter:", dbGender);
    query = query.eq("gender", dbGender);
  } else {
    console.log("[Discovery] No gender filter (showing everyone)");
  }

  // Step 6: Relationship goal — only if explicitly set
  if (filters.relationshipGoal && filters.relationshipGoal !== "") {
    console.log("[Discovery] Relationship goal filter:", filters.relationshipGoal);
    query = query.eq("relationship_goal", filters.relationshipGoal);
  }

  // Step 7: Language filter
  if (filters.language && filters.language !== "") {
    console.log("[Discovery] Language filter:", filters.language);
    query = query.contains("languages", [filters.language]);
  }

  // Step 8: Verified only
  if (filters.verifiedOnly) {
    console.log("[Discovery] Verified only filter");
    query = query.eq("verified", true);
  }

  const { data, error } = await query;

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
      const effectiveAge = computeAge(p.date_of_birth, p.age);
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
  const { data: matchRows, error } = await supabase
    .from("matches")
    .select("id, created_at, status, last_message_at, user1_id, user2_id")
    .eq("status", "active")
    .or(`user1_id.eq.${userId},user2_id.eq.${userId}`)
    .order("last_message_at", { ascending: false });

  if (error) {
    console.error("[Discovery] Fetch matches error:", error);
    return [];
  }

  const rows = matchRows || [];
  const otherIds = [...new Set(rows.map((m) => m.user1_id === userId ? m.user2_id : m.user1_id))];
  if (otherIds.length === 0) return [];

  const { data: profiles, error: profileError } = await supabase
    .from("public_profiles")
    .select("id, username, first_name, age, bio, photos, interests, country, city, gender, looking_for, relationship_goal, verified, last_active_at, show_online_status, languages, occupation, discovery_mode, boosted_until, pause_dating")
    .in("id", otherIds);

  if (profileError) {
    console.error("[Discovery] Fetch matched profiles error:", profileError);
    return [];
  }

  const profileById = new Map((profiles || []).map((p) => [p.id, p]));
  const matches: Match[] = [];
  for (const m of rows) {
    const otherId = m.user1_id === userId ? m.user2_id : m.user1_id;
    const otherUser = profileById.get(otherId);
    if (!otherUser) continue;

    const profile = dbProfileToProfile(otherUser as unknown as DBProfile);
    const { count } = await supabase
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("match_id", m.id)
      .neq("sender_id", userId)
      .eq("read", false);

    const { data: lastMsg } = await supabase
      .from("messages")
      .select("text, created_at")
      .eq("match_id", m.id)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    matches.push({
      id: m.id,
      profile,
      matchedAt: m.created_at,
      lastMessage: lastMsg?.text,
      lastMessageTime: lastMsg ? getLastSeen(lastMsg.created_at) : undefined,
      unread: count || 0,
      status: m.status,
    });
  }
  return matches;
}
