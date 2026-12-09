export interface Profile {
  id: string;
  name: string;
  age: number;
  distance: number;
  bio: string;
  photos: string[];
  tags: string[];
  isOnline: boolean;
  lastSeen?: string;
  verified: boolean;
  gender?: string;
  country?: string;
  city?: string;
  relationshipGoal?: string;
  occupation?: string;
  languages?: string[];
  interests?: string[];
  promptAnswers?: { key: string; question: string; answer: string }[];
  compatibilityScore?: number;
  commonInterests?: string[];
}

export interface Match {
  id: string;
  profile: Profile;
  matchedAt: string;
  lastMessage?: string;
  lastMessageTime?: string;
  unread: number;
  status?: string;
}

export interface Message {
  id: string;
  senderId: string;
  text: string;
  timestamp: string;
  read: boolean;
  created_at?: string;
  messageType?: string;
  attachmentUrl?: string;
  replyTo?: string;
  editedAt?: string;
  deletedAt?: string;
  status?: string;
  reactions?: { emoji: string; userId: string }[];
}

export interface AuthUser {
  id: string;
  email: string;
  phone?: string;
  username: string;
  avatar?: string;
  verified?: boolean;
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  body?: string;
  data?: Record<string, unknown>;
  read: boolean;
  created_at: string;
}

export interface DiscoveryFilters {
  ageMin: number;
  ageMax: number;
  distance: number;
  country: string;
  discoveryMode: "nearby" | "country" | "africa" | "worldwide";
  gender: string;
  relationshipGoal: string;
  verifiedOnly: boolean;
  language?: string;
}

export interface ProfilePrompt {
  key: string;
  question: string;
  answer: string;
}

export type SwipeDirection = "left" | "right" | "super";
export type ActiveTab = "discover" | "encounters" | "messages" | "nearby" | "profile";

export interface AdminStats {
  totalUsers: number;
  activeToday: number;
  totalMatches: number;
  pendingReports: number;
  verifiedUsers: number;
  premiumUsers: number;
}
