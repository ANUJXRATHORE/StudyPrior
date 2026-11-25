-- Least-privilege profile updates for authenticated users.
-- Identity, role, account type, enrollment identity, semester and creation
-- metadata remain immutable through direct client-side table updates.
REVOKE UPDATE ON TABLE public.profiles FROM authenticated;

GRANT UPDATE (
  name,
  department,
  branch,
  college,
  enrollment_year,
  graduation_year,
  bio,
  available,
  public_profile,
  theme
) ON TABLE public.profiles TO authenticated;
