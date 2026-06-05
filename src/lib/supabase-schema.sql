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
  zip_code TEXT,
  city_name TEXT,
  climate_zone TEXT,
  identified_plants JSONB DEFAULT '[]',
  selected_plants JSONB DEFAULT '[]',
  plant_recommendations JSONB DEFAULT '[]',
  preview_image_url TEXT,
  is_favorite BOOLEAN DEFAULT false
);

-- 3. Create indexes
CREATE INDEX IF NOT EXISTS idx_garden_plans_user_id ON public.garden_plans(user_id);
CREATE INDEX IF NOT EXISTS idx_garden_plans_created_at ON public.garden_plans(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_garden_plans_favorite ON public.garden_plans(user_id, is_favorite);

-- 4. Enable Row Level Security
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.garden_plans ENABLE ROW LEVEL SECURITY;

-- 5. RLS Policies

-- User Profiles: users can read/update their own profile
CREATE POLICY "Users can view own profile"
  ON public.user_profiles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own profile"
  ON public.user_profiles FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own profile"
  ON public.user_profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Garden Plans: users can CRUD their own plans
CREATE POLICY "Users can view own garden plans"
  ON public.garden_plans FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create garden plans"
  ON public.garden_plans FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own garden plans"
  ON public.garden_plans FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own garden plans"
  ON public.garden_plans FOR DELETE
  USING (auth.uid() = user_id);

-- 6. Auto-create profile on signup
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
