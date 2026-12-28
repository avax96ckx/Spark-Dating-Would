import type { Match, Profile, DiscoveryFilters } from "@/types";
import { supabase } from "@/lib/supabase";

export interface DBProfile {
  id: string; username: string; first_name: string | null; email: string;
  age: number | null; date_of_birth: string | null; bio: string | null;
  photos: string[] | null; interests: string[] | null; country: string | null;
  city: string | null; gender: string | null; looking_for: string | null;
  relationship_goal: string | null; verified: boolean; last_active_at: string | null;
  show_online_status: boolean; languages: string[] | null; occupation: string | null;
  discovery_mode: string | null; boosted_until?: string | null;
}

export function computeAge(dob: string | null, fallback: number | null): number {
  if (dob) {
    const birth = new Date(dob); const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    if (age >= 18 && age <= 100) return age;
  }
  return fallback && fallback >= 18 && fallback <= 100 ? fallback : 25;
}
function isOnline(value: string | null): boolean {
  return !!value && Date.now() - new Date(value).getTime() < 5 * 60 * 1000;
}
function getLastSeen(value: string | null): string {
  if (!value) return "a while ago";
  const diff = Date.now() - new Date(value).getTime();
  if (diff < 60000) return "Just now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
}
export function dbProfileToProfile(p: DBProfile): Profile {
  const online = isOnline(p.last_active_at);
  return {
    id: p.id, name: p.first_name || p.username || "Spark User",
    age: computeAge(p.date_of_birth, p.age), distance: 0,
    bio: p.bio || "Tell people a little about yourself.",
    photos: (p.photos || []).filter(Boolean), tags: p.interests?.slice(0, 5) || [],
    interests: p.interests || [], isOnline: online && p.show_online_status !== false,
    lastSeen: online ? undefined : getLastSeen(p.last_active_at),
    verified: !!p.verified, gender: p.gender || undefined, country: p.country || undefined,
    city: p.city || undefined, relationshipGoal: p.relationship_goal || undefined,
    occupation: p.occupation || undefined, languages: p.languages || undefined,
  };
}
const AFRICA_COUNTRY_CODES = [
  "TZ","KE","UG","RW","BI","NG","GH","ZA","ET","EG","MA","SN","CI","CM","ZM","ZW",
  "MZ","AO","MW","SD","TN","LY","DZ","BF","GN","MG","NE","SL","SO","SS","ML","TD",
  "NA","BW","LS","SZ","DJ","ER","GM","GW","LR","MR","MU","CV","KM","GA","GQ","CG",
  "CD","CF","ST","SC","BJ","TG",
];
export type DiscoveryResult =
  | { status: "success"; profiles: Profile[]; cycled?: boolean }
  | { status: "error"; message: string }
  | { status: "empty" };

export async function fetchDiscoveryProfiles(currentUserId: string, filters: DiscoveryFilters, page = 0, pageSize = 60): Promise<Profile[]> {
  const result = await fetchDiscoveryProfilesSafe(currentUserId, filters, page, pageSize);
  if (result.status === "success") return result.profiles;
  if (result.status === "empty") return [];
  throw new Error(result.message);
}

export async function fetchDiscoveryProfilesSafe(
  currentUserId: string, filters: DiscoveryFilters, page = 0, pageSize = 60
): Promise<DiscoveryResult> {
  if (!currentUserId) return { status: "error", message: "Please log in again to discover people." };

  const { data: me, error: meError } = await supabase.from("user_profiles")
    .select("gender, looking_for").eq("id", currentUserId).maybeSingle();
  if (meError) return { status: "error", message: `Could not read your dating preferences: ${meError.message}` };

  const ownGender = String(me?.gender || "").trim().toLowerCase();
  const lookingFor = String(me?.looking_for || "").trim().toLowerCase();
  let targetGenders: string[] = [];
  if (["man", "male", "men"].includes(ownGender)) targetGenders = ["woman", "female", "women"];
  else if (["woman", "female", "women"].includes(ownGender)) targetGenders = ["man", "male", "men"];
  else if (["men", "man", "male"].includes(lookingFor)) targetGenders = ["man", "male", "men"];
  else if (["women", "woman", "female"].includes(lookingFor)) targetGenders = ["woman", "female", "women"];
  if (!targetGenders.length) {
    return { status: "error", message: "Complete your profile gender first so Spark can show you the correct people." };
  }

  const [swipesRes, byMeRes, againstMeRes, matchesRes] = await Promise.all([
    supabase.from("swipes").select("swiped_profile_id").eq("swiper_id", currentUserId),
    supabase.from("blocks").select("blocked_id").eq("blocker_id", currentUserId),
    supabase.from("blocks").select("blocker_id").eq("blocked_id", currentUserId),
    supabase.from("matches").select("user1_id, user2_id").eq("status", "active").or(`user1_id.eq.${currentUserId},user2_id.eq.${currentUserId}`),
  ]);
  if (swipesRes.error) return { status: "error", message: `Could not check your viewed profiles: ${swipesRes.error.message}` };
  if (byMeRes.error || againstMeRes.error) return { status: "error", message: "Could not verify blocked accounts. Please refresh and try again." };
  if (matchesRes.error) return { status: "error", message: "Could not verify your existing matches. Please refresh and try again." };

  const swipedIds = (swipesRes.data || []).map(row => row.swiped_profile_id);
  const matchedIds = (matchesRes.data || []).map(match => match.user1_id === currentUserId ? match.user2_id : match.user1_id);
  const blockedIds = [
    ...(byMeRes.data || []).map(row => row.blocked_id),
    ...(againstMeRes.data || []).map(row => row.blocker_id),
  ];
  const permanentExclusions = [...new Set([...blockedIds, ...matchedIds, currentUserId])];
  const fields = "id, username, first_name, email, age, date_of_birth, bio, photos, interests, country, city, gender, looking_for, relationship_goal, verified, last_active_at, show_online_status, languages, occupation, discovery_mode, boosted_until, pause_dating";

  const queryPage = async (excludeSeen: boolean, useFilters: boolean, requestedPage: number) => {
    let query = supabase.from("user_profiles").select(fields)
      .eq("suspended", false).eq("banned", false).is("deleted_at", null)
      .or("pause_dating.is.null,pause_dating.eq.false")
      .in("gender", targetGenders)
      .not("photos", "is", null)
      .order("boosted_until", { ascending: false, nullsFirst: false })
      .order("last_active_at", { ascending: false });
    const excluded = excludeSeen ? [...permanentExclusions, ...swipedIds] : permanentExclusions;
    if (excluded.length) query = query.not("id", "in", `(${excluded.join(",")})`);
    if (useFilters) {
      if ((filters.discoveryMode === "nearby" || filters.discoveryMode === "country") && filters.country) query = query.eq("country", filters.country);
      else if (filters.discoveryMode === "africa") query = query.in("country", AFRICA_COUNTRY_CODES);
      else if (filters.country) query = query.eq("country", filters.country);
      if (filters.relationshipGoal) query = query.eq("relationship_goal", filters.relationshipGoal);
      if (filters.language) query = query.contains("languages", [filters.language]);
      if (filters.verifiedOnly) query = query.eq("verified", true);
    }
    const from = requestedPage * pageSize;
    const { data, error } = await query.range(from, from + pageSize - 1);
    if (error) return { profiles: [] as Profile[], error };
    const minAge = useFilters ? (filters.ageMin ?? 18) : 18;
    const maxAge = useFilters ? (filters.ageMax ?? 99) : 99;
    const eligible = ((data || []) as unknown as DBProfile[]).filter(profile => {
      const hasRealPhoto = profile.photos?.some(photo => typeof photo === "string" && photo.trim().length > 0);
      if (!hasRealPhoto) return false;
      const age = computeAge(profile.date_of_birth, profile.age);
      return age >= minAge && age <= maxAge;
    });
    eligible.sort((a, b) => {
      const boostA = !!a.boosted_until && new Date(a.boosted_until).getTime() > Date.now();
      const boostB = !!b.boosted_until && new Date(b.boosted_until).getTime() > Date.now();
      if (boostA !== boostB) return boostA ? -1 : 1;
      return new Date(b.last_active_at || 0).getTime() - new Date(a.last_active_at || 0).getTime();
    });
    return { profiles: eligible.map(dbProfileToProfile), error: null };
  };

  // Try the selected filters first, then widen to worldwide automatically.
  let result = await queryPage(true, true, page);
  if (result.error) return { status: "error", message: `Discovery failed: ${result.error.message}` };
  if (!result.profiles.length) {
    result = await queryPage(true, false, page);
    if (result.error) return { status: "error", message: `Worldwide discovery failed: ${result.error.message}` };
  }

  // When the unseen worldwide queue is exhausted, restart at the beginning.
  let cycled = false;
  if (!result.profiles.length && swipedIds.length > 0) {
    result = await queryPage(false, false, 0);
    if (result.error) return { status: "error", message: `Profile refresh failed: ${result.error.message}` };
    cycled = result.profiles.length > 0;
  }
  if (!result.profiles.length) return { status: "empty" };
  return { status: "success", profiles: result.profiles, cycled };
}

export async function recordSwipe(swiperId: string, swipedProfileId: string, direction: "left" | "right" | "super"): Promise<{ matched: boolean; matchId?: string }> {
  const { error: swipeErr } = await supabase.from("swipes").upsert({
    swiper_id: swiperId, swiped_profile_id: swipedProfileId, direction,
  }, { onConflict: "swiper_id,swiped_profile_id" });
  if (swipeErr) console.error("[Discovery] Swipe record error:", swipeErr);
  if (direction === "left") {
    await supabase.from("passes").upsert({ from_user_id: swiperId, to_user_id: swipedProfileId }, { onConflict: "from_user_id,to_user_id" });
    return { matched: false };
  }
  await supabase.from("likes").upsert({
    from_user_id: swiperId, to_user_id: swipedProfileId, type: direction === "super" ? "super_like" : "like",
  }, { onConflict: "from_user_id,to_user_id" });
  const { data: match } = await supabase.from("matches").select("id")
    .or(`and(user1_id.eq.${swiperId},user2_id.eq.${swipedProfileId}),and(user1_id.eq.${swipedProfileId},user2_id.eq.${swiperId})`)
    .eq("status", "active").maybeSingle();
  return match ? { matched: true, matchId: match.id } : { matched: false };
}

export async function fetchUserMatches(userId: string): Promise<Match[]> {
  const { data, error } = await supabase.from("matches")
    .select("id, created_at, status, last_message_at, user1_id, user2_id, user1:user_profiles!user1_id(id, username, first_name, photos, verified, last_active_at, show_online_status, country, city, age, date_of_birth, bio, interests, languages), user2:user_profiles!user2_id(id, username, first_name, photos, verified, last_active_at, show_online_status, country, city, age, date_of_birth, bio, interests, languages)")
    .eq("status", "active").or(`user1_id.eq.${userId},user2_id.eq.${userId}`)
    .order("last_message_at", { ascending: false });
  if (error) { console.error("[Discovery] Fetch matches error:", error); return []; }
  const matches: Match[] = [];
  for (const m of (data || [])) {
    const otherUser = m.user1_id === userId ? m.user2 : m.user1;
    if (!otherUser) continue;
    const profile = dbProfileToProfile(otherUser as unknown as DBProfile);
    const { count } = await supabase.from("messages").select("id", { count: "exact", head: true })
      .eq("match_id", m.id).neq("sender_id", userId).eq("read", false);
    const { data: lastMsg } = await supabase.from("messages").select("text, created_at")
      .eq("match_id", m.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
    matches.push({
      id: m.id, profile, matchedAt: m.created_at, lastMessage: lastMsg?.text,
      lastMessageTime: lastMsg?.created_at, unread: count || 0, status: m.status,
    });
  }
  return matches;
}
