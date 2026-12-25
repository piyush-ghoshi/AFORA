-- ops/create-admin.sql
-- Bootstraps a real ADMIN account after creating the user in Firebase Auth.
-- Replace all <PLACEHOLDER> values before running. No default credentials.

INSERT INTO users (firebase_uid, email, first_name, last_name, role, active)
VALUES (
    '<FIREBASE_UID>',
    '<ADMIN_EMAIL>',
    '<FIRST_NAME>',
    '<LAST_NAME>',
    'ADMIN',
    true
)
ON CONFLICT (email) DO UPDATE
SET firebase_uid = EXCLUDED.firebase_uid,
    role = 'ADMIN',
    active = true,
    updated_at = CURRENT_TIMESTAMP;
