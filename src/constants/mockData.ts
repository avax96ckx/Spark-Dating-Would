import profile1 from "@/assets/profile1.jpg";
import profile2 from "@/assets/profile2.jpg";
import profile3 from "@/assets/profile3.jpg";
import profile4 from "@/assets/profile4.jpg";
import profile5 from "@/assets/profile5.jpg";
import profile6 from "@/assets/profile6.jpg";
import type { Profile, Match } from "@/types";

export const PROFILES: Profile[] = [
  {
    id: "1",
    name: "Sofia",
    age: 26,
    distance: 2,
    bio: "Adventure seeker & coffee addict ☕ Love hiking, art galleries, and spontaneous road trips. Looking for someone to explore the world with.",
    photos: [profile1, profile3, profile5],
    tags: ["Travel", "Coffee", "Hiking", "Art"],
    isOnline: true,
    verified: true,
  },
  {
    id: "2",
    name: "Marcus",
    age: 29,
    distance: 5,
    bio: "Musician by night, software engineer by day 🎸 Big fan of live concerts, cooking experiments, and lazy Sunday mornings.",
    photos: [profile2, profile4],
    tags: ["Music", "Tech", "Cooking", "Movies"],
    isOnline: true,
    verified: false,
  },
  {
    id: "3",
    name: "Elena",
    age: 24,
    distance: 1,
    bio: "Dance teacher & yoga enthusiast 🧘‍♀️ Life is too short for boring people. Let's create some memories!",
    photos: [profile3, profile1],
    tags: ["Dance", "Yoga", "Fitness", "Travel"],
    isOnline: false,
    lastSeen: "2 hours ago",
    verified: true,
  },
  {
    id: "4",
    name: "James",
    age: 31,
    distance: 8,
    bio: "Amateur photographer & foodie 📷 Currently on a mission to try every cuisine in the city. Dog dad to Max 🐕",
    photos: [profile4, profile2, profile6],
    tags: ["Photography", "Food", "Dogs", "Art"],
    isOnline: true,
    verified: true,
  },
  {
    id: "5",
    name: "Luna",
    age: 27,
    distance: 3,
    bio: "Bookworm meets beach bum 📚🌊 I speak three languages and I am learning a fourth. Let us talk about anything and everything.",
    photos: [profile5, profile3, profile1],
    tags: ["Books", "Beach", "Languages", "Travel"],
    isOnline: false,
    lastSeen: "1 hour ago",
    verified: true,
  },
  {
    id: "6",
    name: "Noah",
    age: 28,
    distance: 6,
    bio: "Outdoor adventurer & gym rat 🏔️ Weekend climber, weekday designer. Looking for my co-pilot for life's adventures.",
    photos: [profile6, profile2, profile4],
    tags: ["Climbing", "Design", "Fitness", "Outdoors"],
    isOnline: true,
    verified: false,
  },
];

export const MATCHES: Match[] = [
  {
    id: "m1",
    profile: PROFILES[0],
    matchedAt: "2026-08-11T08:00:00",
    lastMessage: "Hey! I love hiking too 🏔️",
    lastMessageTime: "2 min ago",
    unread: 2,
  },
  {
    id: "m2",
    profile: PROFILES[1],
    matchedAt: "2026-08-10T15:30:00",
    lastMessage: "What kind of music do you like?",
    lastMessageTime: "1 hour ago",
    unread: 0,
  },
  {
    id: "m3",
    profile: PROFILES[3],
    matchedAt: "2026-08-09T20:00:00",
    lastMessage: "We should grab coffee sometime ☕",
    lastMessageTime: "Yesterday",
    unread: 1,
  },
  {
    id: "m4",
    profile: PROFILES[4],
    matchedAt: "2026-08-08T12:00:00",
    lastMessage: "Have you read any good books lately?",
    lastMessageTime: "2 days ago",
    unread: 0,
  },
];

export const NEARBY_PROFILES: Profile[] = [
  { ...PROFILES[2], distance: 0.5 },
  { ...PROFILES[0], distance: 1.2 },
  { ...PROFILES[5], distance: 2.0 },
  { ...PROFILES[1], distance: 3.1 },
  { ...PROFILES[3], distance: 4.5 },
  { ...PROFILES[4], distance: 5.8 },
  { ...PROFILES[2], id: "n7", distance: 6.3 },
  { ...PROFILES[0], id: "n8", distance: 7.1 },
];

export const MY_PROFILE: Profile = {
  id: "me",
  name: "Alex",
  age: 27,
  distance: 0,
  bio: "Living life one adventure at a time 🌍 Passionate about music, travel, and good conversations. Let's see where this goes!",
  photos: [profile2, profile6],
  tags: ["Music", "Travel", "Photography", "Coffee"],
  isOnline: true,
  verified: true,
};
