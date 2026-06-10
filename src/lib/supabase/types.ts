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
          location_data: Json | null;
          zip_code: string | null;
          city_name: string | null;
          climate_data: Json | null;
          climate_zone: string | null;
          preferences: Json | null;
          scene_analysis: Json | null;
          design_concept: Json | null;
          garden_analysis: Json | null;
          planting_placements: Json | null;
          identified_plants: Json | null;
          selected_plants: Json | null;
          plant_recommendations: Json | null;
          preview_image_url: string | null;
          preview_source_type: string | null;
          preview_versions: Json | null;
          seasonal_preview_versions: Json | null;
          generation_status: string | null;
          generation_error: string | null;
          source_metadata: Json | null;
          is_favorite: boolean;
        };
        Insert: {
          id?: string;
          created_at?: string;
          user_id: string;
          photo_url?: string | null;
          location_data?: Json | null;
          zip_code?: string | null;
          city_name?: string | null;
          climate_data?: Json | null;
          climate_zone?: string | null;
          preferences?: Json | null;
          scene_analysis?: Json | null;
          design_concept?: Json | null;
          garden_analysis?: Json | null;
          planting_placements?: Json | null;
          identified_plants?: Json | null;
          selected_plants?: Json | null;
          plant_recommendations?: Json | null;
          preview_image_url?: string | null;
          preview_source_type?: string | null;
          preview_versions?: Json | null;
          seasonal_preview_versions?: Json | null;
          generation_status?: string | null;
          generation_error?: string | null;
          source_metadata?: Json | null;
          is_favorite?: boolean;
        };
        Update: {
          id?: string;
          created_at?: string;
          user_id?: string;
          photo_url?: string | null;
          location_data?: Json | null;
          zip_code?: string | null;
          city_name?: string | null;
          climate_data?: Json | null;
          climate_zone?: string | null;
          preferences?: Json | null;
          scene_analysis?: Json | null;
          design_concept?: Json | null;
          garden_analysis?: Json | null;
          planting_placements?: Json | null;
          identified_plants?: Json | null;
          selected_plants?: Json | null;
          plant_recommendations?: Json | null;
          preview_image_url?: string | null;
          preview_source_type?: string | null;
          preview_versions?: Json | null;
          seasonal_preview_versions?: Json | null;
          generation_status?: string | null;
          generation_error?: string | null;
          source_metadata?: Json | null;
          is_favorite?: boolean;
        };
        Relationships: [];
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
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
