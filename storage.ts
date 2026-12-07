import type { FuturePlace, Memory, Settings } from "../types";

const MEMORY_KEY = "our-memories:v1:memories";
const FUTURE_KEY = "our-memories:v1:future";
const SETTINGS_KEY = "our-memories:v1:settings";

const sampleMemories: Memory[] = [
  {
    id: "sample-1",
    title: "A quiet afternoon",
    description: "A sample memory to show how a place and a story come together. Replace it with your own moment.",
    date: "2025-05-18",
    city: "Almaty",
    address: "Kok Tobe, Almaty",
    latitude: 43.2332,
    longitude: 76.9798,
    category: "Walks",
    personal_note: "Demo content — edit or delete this memory.",
    is_favorite: true,
    created_at: new Date().toISOString(),
    photos: [{ id: "sample-photo-1", image_url: "https://images.unsplash.com/photo-1519681393784-d120267933ba?w=1000&q=85" }],
    is_sample: true
  },
  {
    id: "sample-2",
    title: "The city at golden hour",
    description: "Another clearly marked sample entry. Add the real coordinates of your own place when creating memories.",
    date: "2025-06-02",
    city: "Almaty",
    address: "Panfilov Street, Almaty",
    latitude: 43.2567,
    longitude: 76.9498,
    category: "Special Days",
    personal_note: "Demo content — replace with your own words.",
    is_favorite: false,
    created_at: new Date().toISOString(),
    photos: [{ id: "sample-photo-2", image_url: "https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=1000&q=85" }],
    is_sample: true
  }
];

export const defaultSettings: Settings = {
  couple_name: "Our little world",
  partner_one: "You",
  partner_two: "Someone special",
  relationship_start_date: "",
  cover_image: "",
  personal_message: "The best stories are made of ordinary moments we choose to keep."
};

function read<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) as T : fallback;
  } catch {
    return fallback;
  }
}

export function loadMemories(): Memory[] {
  return read<Memory[]>(MEMORY_KEY, sampleMemories);
}
export function saveMemories(items: Memory[]) {
  localStorage.setItem(MEMORY_KEY, JSON.stringify(items));
}
export function loadFuture(): FuturePlace[] {
  return read<FuturePlace[]>(FUTURE_KEY, []);
}
export function saveFuture(items: FuturePlace[]) {
  localStorage.setItem(FUTURE_KEY, JSON.stringify(items));
}
export function loadSettings(): Settings {
  return read<Settings>(SETTINGS_KEY, defaultSettings);
}
export function saveSettings(value: Settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(value));
}
