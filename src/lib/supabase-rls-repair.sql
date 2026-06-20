-- Garden AI: repair garden_plans permissions and RLS.
-- Run this in the SQL Editor of project: foijiwgajelqpypneyfy

ALTER TABLE public.garden_plans ENABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.garden_plans TO authenticated;

DROP POLICY IF EXISTS "Users can view own garden plans" ON public.garden_plans;
DROP POLICY IF EXISTS "Users can create garden plans" ON public.garden_plans;
DROP POLICY IF EXISTS "Users can update own garden plans" ON public.garden_plans;
DROP POLICY IF EXISTS "Users can delete own garden plans" ON public.garden_plans;

CREATE POLICY "Users can view own garden plans"
  ON public.garden_plans
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can create garden plans"
  ON public.garden_plans
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can update own garden plans"
  ON public.garden_plans
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can delete own garden plans"
  ON public.garden_plans
  FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- Verification: the result must list four policies with roles {authenticated}.
SELECT policyname, cmd, roles, qual, with_check
FROM pg_policies
WHERE schemaname = 'public' AND tablename = 'garden_plans'
ORDER BY cmd;
