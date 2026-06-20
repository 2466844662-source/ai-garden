-- ============================================
-- Garden AI - Supabase Database Schema
-- ============================================
-- Run this SQL in the Supabase SQL Editor
-- (Dashboard > SQL Editor > New Query)
-- ============================================

-- 1. User Profiles
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  display_name TEXT,
  default_zip_code TEXT,
  avatar_url TEXT
);

-- 2. Garden Plans (saved designs)
CREATE TABLE IF NOT EXISTS public.garden_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  photo_url TEXT,
  location_data JSONB DEFAULT '{}',
  zip_code TEXT,
  city_name TEXT,
  climate_data JSONB DEFAULT '{}',
  climate_zone TEXT,
  preferences JSONB DEFAULT '{}',
  scene_analysis JSONB DEFAULT '{}',
  design_concept JSONB DEFAULT '{}',
  garden_analysis JSONB DEFAULT '{}',
  planting_placements JSONB DEFAULT '[]',
  identified_plants JSONB DEFAULT '[]',
  selected_plants JSONB DEFAULT '[]',
  plant_recommendations JSONB DEFAULT '[]',
  preview_image_url TEXT,
  preview_source_type TEXT CHECK (preview_source_type IN ('image-edit', 'text-to-image', 'placeholder')),
  preview_versions JSONB DEFAULT '[]',
  seasonal_preview_versions JSONB DEFAULT '[]',
  generation_status TEXT DEFAULT 'draft' CHECK (generation_status IN ('draft', 'generated', 'failed')),
  generation_error TEXT,
  source_metadata JSONB DEFAULT '{}',
  is_favorite BOOLEAN DEFAULT false
);

-- 3. Create indexes
CREATE INDEX IF NOT EXISTS idx_garden_plans_user_id ON public.garden_plans(user_id);
CREATE INDEX IF NOT EXISTS idx_garden_plans_created_at ON public.garden_plans(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_garden_plans_favorite ON public.garden_plans(user_id, is_favorite);

-- Existing-project upgrades. Safe to run repeatedly.
ALTER TABLE public.garden_plans ADD COLUMN IF NOT EXISTS preferences JSONB DEFAULT '{}';
ALTER TABLE public.garden_plans ADD COLUMN IF NOT EXISTS location_data JSONB DEFAULT '{}';
ALTER TABLE public.garden_plans ADD COLUMN IF NOT EXISTS climate_data JSONB DEFAULT '{}';
ALTER TABLE public.garden_plans ADD COLUMN IF NOT EXISTS scene_analysis JSONB DEFAULT '{}';
ALTER TABLE public.garden_plans ADD COLUMN IF NOT EXISTS design_concept JSONB DEFAULT '{}';
ALTER TABLE public.garden_plans ADD COLUMN IF NOT EXISTS garden_analysis JSONB DEFAULT '{}';
ALTER TABLE public.garden_plans ADD COLUMN IF NOT EXISTS planting_placements JSONB DEFAULT '[]';
ALTER TABLE public.garden_plans ADD COLUMN IF NOT EXISTS identified_plants JSONB DEFAULT '[]';
ALTER TABLE public.garden_plans ADD COLUMN IF NOT EXISTS selected_plants JSONB DEFAULT '[]';
ALTER TABLE public.garden_plans ADD COLUMN IF NOT EXISTS plant_recommendations JSONB DEFAULT '[]';
ALTER TABLE public.garden_plans ADD COLUMN IF NOT EXISTS preview_image_url TEXT;
ALTER TABLE public.garden_plans ADD COLUMN IF NOT EXISTS preview_source_type TEXT;
ALTER TABLE public.garden_plans ADD COLUMN IF NOT EXISTS preview_versions JSONB DEFAULT '[]';
ALTER TABLE public.garden_plans ADD COLUMN IF NOT EXISTS seasonal_preview_versions JSONB DEFAULT '[]';
ALTER TABLE public.garden_plans ADD COLUMN IF NOT EXISTS generation_status TEXT DEFAULT 'draft';
ALTER TABLE public.garden_plans ADD COLUMN IF NOT EXISTS generation_error TEXT;
ALTER TABLE public.garden_plans ADD COLUMN IF NOT EXISTS source_metadata JSONB DEFAULT '{}';

-- 4. Enable Row Level Security
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.garden_plans ENABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.user_profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.garden_plans TO authenticated;

-- 5. RLS Policies

-- User Profiles: users can read/update their own profile
DROP POLICY IF EXISTS "Users can view own profile" ON public.user_profiles;
CREATE POLICY "Users can view own profile"
  ON public.user_profiles FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.user_profiles;
CREATE POLICY "Users can update own profile"
  ON public.user_profiles FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.user_profiles;
CREATE POLICY "Users can insert own profile"
  ON public.user_profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Garden Plans: users can CRUD their own plans
DROP POLICY IF EXISTS "Users can view own garden plans" ON public.garden_plans;
CREATE POLICY "Users can view own garden plans"
  ON public.garden_plans FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create garden plans" ON public.garden_plans;
CREATE POLICY "Users can create garden plans"
  ON public.garden_plans FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own garden plans" ON public.garden_plans;
CREATE POLICY "Users can update own garden plans"
  ON public.garden_plans FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own garden plans" ON public.garden_plans;
CREATE POLICY "Users can delete own garden plans"
  ON public.garden_plans FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- 6. Private image storage for original uploads and generated previews
INSERT INTO storage.buckets (id, name, public)
VALUES ('garden-assets', 'garden-assets', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Users can upload own garden assets" ON storage.objects;
CREATE POLICY "Users can upload own garden assets"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'garden-assets' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Users can view own garden assets" ON storage.objects;
CREATE POLICY "Users can view own garden assets"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'garden-assets' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Users can update own garden assets" ON storage.objects;
CREATE POLICY "Users can update own garden assets"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'garden-assets' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Users can delete own garden assets" ON storage.objects;
CREATE POLICY "Users can delete own garden assets"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'garden-assets' AND auth.uid()::text = (storage.foldername(name))[1]);

-- 7. Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.user_profiles (user_id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
