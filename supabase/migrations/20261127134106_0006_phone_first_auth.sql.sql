/*
# Phone-first authentication

1. Modified tables
- `profiles`: `email` is no longer required (accounts can now be created from a
  mobile number only). A unique index is added on `phone` (where present) so one
  phone number can never own two profiles.
2. Security
- RLS policies are unchanged; the unique index only adds a data-integrity guard.
*/

ALTER TABLE profiles ALTER COLUMN email DROP NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS profiles_phone_key
ON profiles (phone)
WHERE phone IS NOT NULL;
