export interface User {
  id: number;
  name: string;
  email: string;
  points: number;
  is_admin: boolean;
}

export interface Restroom {
  id: number;
  lat: number;
  lng: number;
  name: string;
  description: string;
  is_free: boolean;
  is_accessible: boolean;
  has_baby_station: boolean;
  reporter_id: number | null;
  reporter_name?: string;
  created_at: string;
  avg_rating: number;
  review_count: number;
}

export interface Review {
  id: number;
  restroom_id: number;
  user_id: number;
  user_name?: string;
  rating: number;
  comment: string;
  created_at: string;
}
