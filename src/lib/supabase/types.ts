export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      garden_plans: {
        Row: {
          id: string;
          created_at: string;
          user_id: string;
          photo_url: string | null;
          zip_code: string | null;
          city_name: string | null;
          climate_zone: string | null;
          identified_plants: Json | null;
          selected_plants: Json | null;
          plant_recommendations: Json | null;
          preview_image_url: string | null;
          is_favorite: boolean;
        };
        Insert: {
          id?: string;
          created_at?: string;
          user_id: string;
          photo_url?: string | null;
          zip_code?: string | null;
          city_name?: string | null;
          climate_zone?: string | null;
          identified_plants?: Json | null;
          selected_plants?: Json | null;
          plant_recommendations?: Json | null;
          preview_image_url?: string | null;
          is_favorite?: boolean;
        };
        Update: {
          id?: string;
          created_at?: string;
          user_id?: string;
          photo_url?: string | null;
          zip_code?: string | null;
          city_name?: string | null;
          climate_zone?: string | null;
          identified_plants?: Json | null;
          selected_plants?: Json | null;
          plant_recommendations?: Json | null;
          preview_image_url?: string | null;
          is_favorite?: boolean;
        };
      };
      user_profiles: {
        Row: {
          id: string;
          created_at: string;
          user_id: string;
          display_name: string | null;
          default_zip_code: string | null;
          avatar_url: string | null;
        };
        Insert: {
          id?: string;
          created_at?: string;
          user_id: string;
          display_name?: string | null;
          default_zip_code?: string | null;
          avatar_url?: string | null;
        };
        Update: {
          id?: string;
          created_at?: string;
          user_id?: string;
          display_name?: string | null;
          default_zip_code?: string | null;
          avatar_url?: string | null;
        };
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
}
