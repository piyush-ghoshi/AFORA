-- ops/audit-seed-data.sql
-- READ-ONLY audit script to inspect known seed rows from V2, V4, and V8.
-- Safe to run against production.

\echo '=== Seed Users (V4) ==='
SELECT id, email, role, active, created_at
FROM users
WHERE email IN (
    'admin@afora.edu',
    'sarah.connor@afora.edu',
    'john.smith@afora.edu',
    'alice.johnson@afora.edu',
    'bob.williams@afora.edu',
    'charlie.brown@afora.edu'
)
ORDER BY id;

\echo '=== Seed Subjects (V2) ==='
SELECT id, code, name, department
FROM subjects
WHERE code IN ('CS101', 'CS102', 'CS201')
ORDER BY id;

\echo '=== Seed Face Profiles Marked legacy ==='
SELECT student_id, dimensions, model_id, registered_at
FROM face_profiles
WHERE model_id = 'legacy'
ORDER BY student_id;
