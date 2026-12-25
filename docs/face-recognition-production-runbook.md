# AFORA Face Recognition Production Runbook

## 1. Required Environment Variables

### Backend (Render)
| Variable | Purpose |
|---|---|
| `SPRING_PROFILES_ACTIVE` | Must be `prod` |
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | Neon PostgreSQL credentials |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Base64-encoded service-account JSON (entrypoint exits non-zero if unset in `prod`) |
| `CORS_ORIGINS` | Comma-separated exact origins (no `*`, no placeholders; validated at startup) |
| `AFORA_FACE_MODEL_ID` | Active model contract ID (default `mobilefacenet-112-192-v1`) |
| `AFORA_FACE_MODEL_DIMENSIONS` | Vector dimension (default `192`) |
| `AFORA_FACE_MATCHING_HIGH` | High-confidence threshold (default `0.80`, uncalibrated) |
| `AFORA_FACE_MATCHING_MEDIUM` | Medium-confidence threshold (default `0.60`, uncalibrated) |
| `AFORA_FACE_MATCHING_FLOOR` | Matching floor (default `0.60`, uncalibrated) |
| `AFORA_FACE_MATCHING_AMBIGUITY_MARGIN` | Min lead over 2nd-best student for HIGH (default `0.05`) |
| `AFORA_FACE_MATCHING_MIN_CONSISTENT_FRAMES` | Consecutive agreeing frames for HIGH (default `3`) |
| `AFORA_FACE_DISTRIBUTION_ENABLED` | Kill switch (`true`/`false`; `false` forces manual marking on all clients) |

### Web Admin (Vercel)
| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | Optional direct backend URL if not using Vercel rewrite proxy |
| `VITE_FIREBASE_API_KEY` | Firebase Web API key (public client identifier) |
| `VITE_FIREBASE_PROJECT_ID` | Firebase project ID |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase auth domain |

---

## 2. Key Rotation
If `firebase-service-account.json` is ever exposed in logs or transcripts:
1. Create a new key in Firebase Console -> Project Settings -> Service Accounts.
2. Base64-encode and update `FIREBASE_SERVICE_ACCOUNT_JSON` in Render.
3. Redeploy and confirm `/api/health` returns 200.
4. Revoke/delete the old key in Firebase Console.

---

## 3. Rollback & Kill Switch
- **Immediate rollback (no app release needed):** Set `AFORA_FACE_DISTRIBUTION_ENABLED=false` and restart the backend. Every client receives an empty enrolled set and falls back to manual roster marking.
- **Soft rollback (force review of every match):** Set `AFORA_FACE_MATCHING_HIGH=0.99` so every match routes through the teacher Review Queue.

---

## 4. Residual Risk: Photo Spoofing
Passive liveness detection is out of scope for v1. Layered controls (ambiguity margin, K-frame consistency, duplicate-claim cap, and server-side Review Queue gate) reduce accidental misidentification and side-by-side photo spoofs, but a single printed photo held steady alone can still reach HIGH.

---

## 5. Pilot Protocol & On-Device Orientation Checklist
Before enabling for multiple sections:
1. Verify upright crops from **front camera (registration)** and **back camera (scanning)** in both portrait and landscape.
2. Confirm a registered student is recognized across both cameras.
3. Measure true-accept rate, false-accept rate, review rate, teacher override rate, and per-frame scan latency.
4. Run a spoof drill (printed photo alongside and without the live person) and record the outcome.
5. Recalibrate `AFORA_FACE_MATCHING_*` from pilot measurements.

---

## 6. Consent Policy for Minors (Human Gate)
_Institution to record its policy here: minimum age for self-consent, parental/guardian consent workflow for students under 18, data-retention period, and purge SLA._
