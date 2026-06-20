# Supabase migrations

Apply `migrations/*.sql` in filename order with the Supabase CLI (`supabase db push`). The v1 migration is idempotent for the prototype tables and can also initialize an empty project after Supabase creates the `auth` and `storage` schemas.

Production verification requires two authenticated test users. Confirm project and job cross-user reads fail, signed URLs cannot be created for another user's path, five concurrent project creates yield at most five rows, and four concurrent reservations yield at most three active jobs.
