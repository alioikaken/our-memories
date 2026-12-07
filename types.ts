export type Category =
  | "First Date" | "Romantic Moments" | "Walks" | "Restaurants"
  | "Cinema" | "Special Days" | "Other";

export type MemoryPhoto = { id: string; image_url: string };

export type Memory = {
  id: string;
  title: string;
  description: string;
  date: string;
  city: string;
  address: string;
  latitude: number;
  longitude: number;
  category: Category;
  personal_note: string;
  is_favorite: boolean;
  created_at: string;
  photos: MemoryPhoto[];
  is_sample?: boolean;
};

export type FuturePlace = {
  id: string;
  title: string;
  city: string;
  latitude: number;
  longitude: number;
  description: string;
  created_at: string;
};

export type Settings = {
  couple_name: string;
  partner_one: string;
  partner_two: string;
  relationship_start_date: string;
  cover_image: string;
  personal_message: string;
};
