import type { Profile } from "@/types";

export interface CompatibilityResult {
  score: number;
  commonInterests: string[];
  commonLanguages: string[];
  factors: { label: string; match: boolean }[];
}

export function calculateCompatibility(
  myProfile: {
    interests?: string[];
    languages?: string[];
    relationship_goal?: string;
    gender?: string;
    looking_for?: string;
    age_preference_min?: number;
    age_preference_max?: number;
    country?: string;
    discovery_mode?: string;
  },
  theirProfile: Profile & { languages?: string[]; relationshipGoal?: string }
): CompatibilityResult {
  let score = 0;
  const factors: { label: string; match: boolean }[] = [];

  // Common interests (max 30 points)
  const myInterests = myProfile.interests || [];
  const theirInterests = theirProfile.tags || [];
  const commonInterests = myInterests.filter((i) => theirInterests.includes(i));
  const interestScore = Math.min(30, commonInterests.length * 6);
  score += interestScore;
  factors.push({ label: "Shared Interests", match: commonInterests.length > 0 });

  // Common languages (max 20 points)
  const myLangs = myProfile.languages || [];
  const theirLangs = theirProfile.languages || [];
  const commonLanguages = myLangs.filter((l) => theirLangs.includes(l));
  const langScore = Math.min(20, commonLanguages.length * 10);
  score += langScore;
  factors.push({ label: "Shared Languages", match: commonLanguages.length > 0 });

  // Relationship goal match (25 points)
  if (myProfile.relationship_goal && theirProfile.relationshipGoal) {
    const goalMatch = myProfile.relationship_goal === theirProfile.relationshipGoal;
    if (goalMatch) score += 25;
    factors.push({ label: "Relationship Goals", match: goalMatch });
  }

  // Active recently (10 points)
  const isActive = theirProfile.isOnline;
  if (isActive) score += 10;
  factors.push({ label: "Recently Active", match: isActive });

  // Verified (5 points)
  if (theirProfile.verified) score += 5;
  factors.push({ label: "Verified Profile", match: theirProfile.verified });

  // Same country (10 points — optional bonus)
  if (myProfile.country && theirProfile.country && myProfile.country === theirProfile.country) {
    score += 10;
    factors.push({ label: "Same Country", match: true });
  } else {
    factors.push({ label: "Same Country", match: false });
  }

  // Cap at 100
  score = Math.min(100, Math.round(score));

  return { score, commonInterests, commonLanguages, factors };
}
