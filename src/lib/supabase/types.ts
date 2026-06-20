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
          updated_at: string;
          user_id: string;
          title: string;
          status: string;
          draft_version: number;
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
          perspective: Json;
          render_plan: Json;
          original_path: string | null;
          mask_path: string | null;
          result_path: string | null;
          credibility: string | null;
          rule_version: string;
          prompt_version: string | null;
        };
        Insert: {
          id?: string;
          created_at?: string;
          updated_at?: string;
          user_id: string;
          title?: string;
          status?: string;
          draft_version?: number;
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
          perspective?: Json;
          render_plan?: Json;
          original_path?: string | null;
          mask_path?: string | null;
          result_path?: string | null;
          credibility?: string | null;
          rule_version?: string;
          prompt_version?: string | null;
        };
        Update: {
          id?: string;
          created_at?: string;
          updated_at?: string;
          user_id?: string;
          title?: string;
          status?: string;
          draft_version?: number;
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
          perspective?: Json;
          render_plan?: Json;
          original_path?: string | null;
          mask_path?: string | null;
          result_path?: string | null;
          credibility?: string | null;
          rule_version?: string;
          prompt_version?: string | null;
        };
        Relationships: [];
      };
      generation_jobs: {
        Row: { id: string; user_id: string; garden_plan_id: string; quota_date: string; idempotency_key: string; request_hash: string; status: string; provider: string | null; fallback_provider: string | null; result_path: string | null; error_code: string | null; error_message: string | null; created_at: string; updated_at: string; started_at: string | null; completed_at: string | null; expires_at: string };
        Insert: { id?: string; user_id: string; garden_plan_id: string; quota_date: string; idempotency_key: string; request_hash: string; status?: string; provider?: string | null; fallback_provider?: string | null; result_path?: string | null; error_code?: string | null; error_message?: string | null; created_at?: string; updated_at?: string; started_at?: string | null; completed_at?: string | null; expires_at?: string };
        Update: Partial<Database['public']['Tables']['generation_jobs']['Insert']>;
        Relationships: [];
      };
      deletion_audits: {
        Row: { id: string; user_id: string; target_type: string; target_id: string | null; status: string; error_code: string | null; created_at: string; completed_at: string | null };
        Insert: { id?: string; user_id: string; target_type: string; target_id?: string | null; status: string; error_code?: string | null; created_at?: string; completed_at?: string | null };
        Update: Partial<Database['public']['Tables']['deletion_audits']['Insert']>;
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
    Functions: {
      create_v1_garden_plan: { Args: { p_title?: string | null; p_draft_version?: number }; Returns: Database['public']['Tables']['garden_plans']['Row'] };
      reserve_generation_job: { Args: { p_project_id: string; p_idempotency_key: string; p_request_hash: string }; Returns: Database['public']['Tables']['generation_jobs']['Row'] };
      generation_quota_state: { Args: Record<PropertyKey, never>; Returns: Array<{ quota_date: string; succeeded: number; reserved: number; remaining: number }> };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
