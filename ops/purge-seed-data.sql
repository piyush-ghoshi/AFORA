-- ops/purge-seed-data.sql
-- Removes known seed accounts from production in a single transaction.
-- SAFETY GUARD: refuses to run unless you explicitly pass:
--   psql "$DATABASE_URL" -v confirm_backup='YES' -f ops/purge-seed-data.sql

\if :{?confirm_backup}
\else
  \echo 'ERROR: Missing -v confirm_backup=YES. Take a database backup first.'
  \quit 1
\endif

BEGIN;

-- Delete seed biometric profiles linked to seed student emails first
DELETE FROM face_embeddings
WHERE student_id IN (
    SELECT s.id FROM students s
    JOIN users u ON u.id = s.user_id
    WHERE u.email IN ('alice.johnson@afora.edu', 'bob.williams@afora.edu', 'charlie.brown@afora.edu')
);

DELETE FROM face_consents
WHERE student_id IN (
    SELECT s.id FROM students s
    JOIN users u ON u.id = s.user_id
    WHERE u.email IN ('alice.johnson@afora.edu', 'bob.williams@afora.edu', 'charlie.brown@afora.edu')
);

DELETE FROM face_profiles
WHERE student_id IN (
    SELECT s.id FROM students s
    JOIN users u ON u.id = s.user_id
    WHERE u.email IN ('alice.johnson@afora.edu', 'bob.williams@afora.edu', 'charlie.brown@afora.edu')
);

-- Delete seed users (replace list only after verifying ops/audit-seed-data.sql output)
DELETE FROM users
WHERE email IN (
    'admin@afora.edu',
    'alice.johnson@afora.edu',
    'bob.williams@afora.edu',
    'charlie.brown@afora.edu'
);

COMMIT;
