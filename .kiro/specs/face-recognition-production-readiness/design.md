# Design Document: face-recognition-production-readiness

## Overview

The `face-recognition` spec is complete: 53 of 53 tasks are done and 342 tests pass across `backend`, `androidApp` and `shared`. That spec built the contract (consent, registration, distribution, the Review_Queue, the server-side gate) and deliberately deferred model choice, threshold tuning, liveness and operations. This spec makes the feature safe to ship to real students. It does not add product features.

Reading the code before designing showed that the real gaps differ from the earlier handoff notes. The findings below are all verified against the repository unless marked **(assumption)**.

### Verified baseline

| # | Finding | Evidence | Consequence |
|---|---|---|---|
| F1 | A real `MobileFaceNetMatcher` is already wired. `StubFaceMatcher` survives only as a default constructor argument. | `CameraAttendanceScreen.kt` and `FaceRegistrationScreen.kt` call `MobileFaceNetMatcher(context)` inside `remember {}` | The "documented stub" safety net never applies. The real matcher is constructed per composition, bypasses DI, and `close()` is not called on the camera screen. |
| F2 | `mobilefacenet.tflite` is untracked in git. | `git status` shows `?? androidApp/src/main/assets/` | A clean checkout or CI build ships without a model. `MobileFaceNetMatcher` swallows the load error, `interpreter` stays null, and every embedding becomes an all-zero vector. |
| F3 | Zero vectors reach the server by three paths. | A "Capture Without Camera (Test Mode)" button, `onCaptureShot(null)` when no face crop exists, and F2 | The server accepts them. `register` checks only count and dimensionality. |
| F4 | The device hardcodes 0.80 and 0.60 and ignores the thresholds the server sends. | `MobileFaceNetMatcher.companion` | If the server value changes, the device marks a 0.82 match HIGH with `teacherConfirmed=false` while the gate demands confirmation. The teacher gets an unexplained 409 and no queue entry to act on. |
| F5 | The analyzer ignores `rotationDegrees` whenever bitmap conversion succeeds. Registration uses the front camera and scanning uses the back camera. | `InputImage.fromBitmap(bitmap, 0)` in both `FaceDetectionAnalyzer` and `FaceRegistrationScreen` | Enrolment and scanning crops are probably oriented differently, which would depress accuracy systematically. **(assumption: needs on-device confirmation, see V1)** |
| F6 | ML Kit success listeners run on the main thread, and embedding plus matching run inside them. | `detector.process(...).addOnSuccessListener { processDetectedFaces(...) }` with no executor | TFLite inference on the UI thread: jank and ANR risk with several faces. |
| F7 | `FaceMatchReviewGate` is a parameterless `object` over compile-time constants. | `FaceMatchingThresholds.kt` | Thresholds cannot be tuned per deployment. |
| F8 | `/admin/**` is `permitAll()`. It exposes fake face enrolment (a seeded random vector), purge of any student's profile, and provisioning of Firebase accounts with password `Password@123`. The web admin sends no token. | `SecurityConfig.kt`, `AdminAcademicService.kt`, `web-admin/src/api.js` | Anyone on the internet can destroy or forge biometric records. |
| F9 | The base `application.yml` sets `org.hibernate.SQL: DEBUG` and `BasicBinder: TRACE`. `application-prod.yml` overrides only `root` and `com.afora.backend`. | Both files | Spring merges the profile files, so prod likely logs SQL and bound parameters, including `embedding_vector` text. **(assumption: confirm with an effective-config test, see V2)** |
| F10 | Seed migrations V2, V4 and V8 run in every profile. | `db/migration`, `flyway.locations` | V4 inserts an ADMIN row and test users. Prod on Neon already ran them. |
| F11 | The web admin's face operations swallow errors and write fabricated local state. | `api.js` `deleteFaceProfile` and `recreateFaceEmbedding` | A failed purge shows "purged". That is a compliance defect. |
| F12 | `FaceProfileService.register` validates only count, dimension agreement and consent. | `FaceProfileService.kt` | No `modelId`, no finite-value check, no norm check, no upper bound on count. |
| F13 | The FCM token sync is hardcoded to `http://localhost:8080`. The manifest sets `usesCleartextTraffic=true` and declares `READ_MEDIA_IMAGES`. | `AforaFirebaseMessagingService.kt`, `AndroidManifest.xml` | FCM sync can never work in production. Cleartext is allowed in release. An image-read permission contradicts "no image leaves the device". |
| F14 | `FirebaseAuthenticationFilter` takes the role from a token claim that nothing sets. Real authorization lives in per-service guards. | `FirebaseAuthenticationFilter.kt` | A perimeter rule must read `users.role` from the database. |

### Corrections to earlier notes

- The camera and registration screens already run the real MobileFaceNet pipeline. The production work is hardening it, not replacing a stub.
- Embeddings are sensitive biometric templates. Model-inversion attacks can reconstruct recognisable faces from embeddings, so the earlier claim that they "cannot be reverse-engineered" is withdrawn. This design treats them like passwords: never logged, never cached on disk, minimum access, encrypted in transit.
- The deletion-reason value is `ENROLLMENT_ENDED` (V11), not `ENROLLMENT_END`.

### Scope

In scope:

- On-device pipeline fidelity: orientation, alignment, model integrity, threading, compute budget.
- Matching policy ownership and anti-misidentification and spoof mitigation without a liveness model, per your decision.
- Registration quality and server validation.
- Embedding versioning and legacy-profile handling.
- Admin perimeter lockdown and web-admin sign-in, per your decision.
- Removal of dev and test artefacts from production.
- Seed-data isolation, logging and secrets, CORS, Docker and transport configuration.
- A pilot and rollback runbook.

Out of scope:

- A passive liveness model (declined).
- Server-side matching, image upload and pgvector (the original spec rules these out).
- Backend features for the web admin's local-only programme, branch, exam and notification screens. Those screens get a "demo data" label only.
- Parental-consent policy for minors. This is an institutional decision, flagged in the runbook.

### Verification debt

These assumptions must be confirmed before dependent work starts. Each has a gating task.

| ID | Assumption | Confirmed by |
|---|---|---|
| V1 | CameraX `ImageProxy.toBitmap()` returns an un-rotated bitmap and the front-camera buffer is not mirrored, so the crops differ today. | On-device capture of both pipelines, saved crops compared by eye |
| V2 | The prod profile really logs bound parameters. | An effective-config test on the merged prod environment |
| V3 | No non-seed migration depends on rows inserted by V2, V4 or V8. | Migrating an empty PostgreSQL with seeds excluded |
| V4 | `ApiClient`'s JSON ignores unknown keys, so additive response fields do not break older clients. | A unit test in `shared` |
| V5 | A property-testing library is available in `shared` `commonTest`. | Dependency inspection, added if missing |
| V6 | The model's provenance and licence permit production use. | **A human decision; recorded in `MODEL_PROVENANCE.md`.** I cannot verify this. |

## Architecture

```mermaid
flowchart LR
    subgraph Device[Android app]
        CAM[CameraX frames] --> PIPE[Face_Capture_Pipeline<br/>upright, detect, gate, crop, align]
        PIPE --> EMB[Face_Embedder<br/>TFLite, integrity-checked]
        EMB --> MAT[Face_Matcher]
        MAT --> AGG[Track_Aggregator]
        AGG --> RES[Frame_Resolver]
        RES --> VM[CameraAttendanceViewModel]
        REG[Face_Registration_Screen] --> PIPE
    end
    subgraph Shared[shared module, pure Kotlin]
        MAT
        AGG
        RES
        GATE[Capture_Quality_Gate]
        MATH[Embedding math, pixel rotation, crop geometry]
    end
    subgraph Server[Spring Boot backend]
        CTRL[Face_Profile_Controller] --> SVC[Face_Profile_Service]
        SVC --> VAL[Registration_Validator]
        SVC --> POL[Matching_Policy bean]
        GTW[Face_Match_Review_Gate bean] --> POL
        ADM[Admin_Authorization_Manager] --> ADMC[Admin controllers]
        DEV[Dev_Tools_Controller<br/>dev profile only]
        SVC --> DB[(PostgreSQL)]
    end
    VM -- "GET enrolled set + policy + modelId" --> CTRL
    REG -- "POST embeddings + modelId" --> CTRL
    VM -- "POST confirm" --> GTW
    WEB[Web_Admin] -- "Firebase ID token" --> ADM
```

### Registration sequence

```mermaid
sequenceDiagram
    participant S as Student
    participant R as Registration screen
    participant P as Capture pipeline
    participant E as Face_Embedder
    participant B as Backend
    S->>R: Affirm consent
    R->>B: POST consent
    loop until enough valid shots
        R->>P: frame
        P->>P: upright, detect, quality gate, crop, align
        P->>E: Aligned_Face_Crop
        E-->>R: unit-norm embedding or failure
    end
    R->>R: coverage check, consistency check, drop outlier shots
    R->>B: POST embeddings + modelId
    B->>B: Registration_Validator, store modelId with profile
    B-->>R: counts only
```

### Attendance scanning sequence

```mermaid
sequenceDiagram
    participant C as Camera analysis executor
    participant P as Capture pipeline
    participant S as Embedding scheduler
    participant M as Matcher and aggregator
    participant V as ViewModel
    V->>C: Enrolled set + Matching_Policy + modelId
    Note over V: modelId mismatch or empty set means manual-marking fallback
    C->>P: sampled frame (upright)
    P->>S: tracked faces large enough to identify
    S->>M: at most N faces, unresolved tracks first
    M->>M: score, margin cap, K-frame aggregation, duplicate-claim cap
    M-->>V: candidates (HIGH or MEDIUM only)
    Note over C,M: all of this runs off the main thread
```

### Placement

- **`shared` (`commonMain`, package `com.afora.shared.face`):** every piece of pure logic: embedding math, matching, aggregation, duplicate resolution, scheduling, quality-gate predicates, pixel rotation, crop geometry, shot consistency, and serialization helpers. Nothing in it touches Android, so it is property-testable and reusable.
- **`androidApp`:** the TFLite embedder, the CameraX and ML Kit adapters, the Hilt module, ViewModels and screens. These are thin adapters over `shared`.
- **`backend`:** validation, policy, distribution, perimeter security, config and migrations.
- **`web-admin`:** sign-in and truthful face management.
- **`ops/` and `docs/`:** runbook and SQL scripts. These are operator-executed, never auto-run.

## Settled Decisions

### A. Embeddings are versioned by a model contract

**Decision.** One `FaceModelContract(modelId, dimensions, inputSize, sha256)` is declared in `shared`. `modelId` is `mobilefacenet-112-192-v1`. The backend stores a `model_id` on every `face_profiles` row and distributes only profiles whose `model_id` equals the backend's configured active id. The distribution response carries `modelId`. A device whose contract differs treats the set as empty and falls back to manual marking (face-recognition R10.1).

**Why.** Embeddings from different models, or different preprocessing, are not comparable. Today nothing records which model produced a stored vector, so changing the model or fixing F5 would silently corrupt matching. A version tag makes the failure explicit and recoverable.

**Legacy data.** V12 adds `model_id` with default `legacy`, then drops the default. All existing profiles (admin-forged random vectors, zero vectors, and real vectors cropped without upright rotation) become `legacy`. They stay in the database but are never distributed. Students see "re-enrol" and replacement works through the normal path. Nothing is deleted without an explicit admin purge.

**Rejected.** A destructive wipe at migration time would delete consented data without the student's involvement and cannot be undone. Silently trusting old vectors would keep matching quality unknowable.

### B. One capture pipeline with testable seams

**Decision.** Registration and scanning share one `FaceCapturePipeline`: present the frame to ML Kit in upright orientation by passing the frame's reported `rotationDegrees` to `InputImage.fromBitmap` → quality gate on the returned (upright-space) face → map the upright box back to raw-bitmap coordinates (`CropGeometry`) and cut the margin-expanded patch from the raw bitmap → rotate only that small patch upright with `PixelRotation` and cancel roll → resize to 112 → `AlignedFaceCrop(IntArray, size)`. The full frame is never rotated, which saves a multi-megapixel copy per sampled frame, and the pure `PixelRotation` and `CropGeometry` code that Properties 1 and 2 test is the code that runs in production. `FaceEmbedder` takes only an `AlignedFaceCrop` and returns a unit-norm `FloatArray` or throws `EmbedderUnavailableException`. It never returns zeros. `FaceMatcher` is pure and takes only vectors and a policy. That ML Kit reports face boxes in upright space when given a rotation is part of the on-device verification (V1).

`OnDeviceFaceMatcher` is reshaped to `embed(crop)` and `match(embedding, enrolled, policy)`. `StubFaceMatcher` and its documentation-guard test are retired, because production has no stub. The guarantee they provided is replaced by the API shape: `FaceRegistrationViewModel.captureShot(embedding: FloatArray)` has no nullable overload, so a placeholder embedding cannot be expressed. The "Test Mode" button and `generatePlaceholderEmbedding` are deleted.

**Why.** `Face` has no public constructor and `InputImage.bitmapInternal` is an SDK-internal accessor. Both forced the earlier placeholder workaround and block honest unit testing. A pixel-array seam removes both problems.

**Rejected.** Keeping `generateEmbedding(face, frame)` leaves the hidden-API dependency. Moving the whole matcher into Android code puts pure logic where it cannot be property-tested.

### C. Matching policy is server-owned configuration that the device consumes

**Decision.** `FaceMatchingProperties` (`afora.face.matching.*`) holds `highConfidence`, `mediumConfidence`, `unmatchedFloor`, `ambiguityMargin` and `minConsistentFrames`, with defaults equal to today's constants. A `FaceMatchingPolicy` bean validates them at startup and refuses to start on `floor ≤ medium < high` violations. `FaceMatchReviewGate` becomes a bean over that policy, and `FaceProfileService` reads the same bean, so distribution and enforcement cannot diverge. The device matcher takes the policy as an argument and declares no literals.

This **reverses** the face-recognition spec's Decision B choice of a parameterless `object`. That choice avoided touching `AttendanceConfirmationService`'s constructor. A static object cannot be configured without a mutable global, and an unconfigurable threshold is the root of F4. The blast radius is one added constructor parameter plus the gate tests; both are enumerated in the tasks.

**Why a shared golden file.** The device and server must classify identically. A JSON file of `(policy, score, expected band)` vectors is checked into `docs/contract/` and read by both test suites (Property 13). Divergence then fails a build instead of a classroom.

**Rejected.** Fetching thresholds at runtime from a separate config endpoint adds a call and a failure mode; the policy already travels with the embedding set.

### D. Anti-misidentification and spoof mitigation without liveness

**Decision.** Four layered controls, all parameters server-delivered and initial values flagged for pilot calibration:

1. **Margin.** The best and second-best distinct-student scores must differ by at least `ambiguityMargin` (initial 0.05); otherwise the candidate is capped at MEDIUM.
2. **Temporal consistency.** A tracked face earns HIGH only when the same student is the best match in at least `minConsistentFrames` consecutive sampled frames (initial 3). Reported confidence is the mean of those frames, not the maximum. The original R6.6 keeps the highest single-frame score, and the maximum of many noisy scores biases toward false accepts. This design supersedes R6.6 for HIGH eligibility. `FaceDeduplicator` is not modified, honouring face-recognition R12.5.
3. **Duplicate claim.** If two distinct tracked faces in one frame resolve to the same student, both are capped at MEDIUM. A photo held next to the real face, and look-alikes, both trigger this.
4. **Review.** MEDIUM still routes through the Review_Queue and the server-side gate.

**Residual risk, stated plainly.** A single printed photo shown alone to the camera for several frames can still reach HIGH. Only a liveness model closes that. The runbook records this risk and makes the pilot's go/no-go criteria include a spoof drill.

### E. Compute budget and threading

**Decision.** Inference cost scales with faces, not enrolled students. A scheduler picks at most `maxEmbeddingsPerFrame` (initial 4) tracked faces per sampled frame, unresolved tracks first, then re-verification of HIGH tracks on a slow cadence. Faces whose upright crop is under 64 px on the short side are not embedded and are shown as "too small". Detection callbacks, embedding and matching run on the analysis executor by passing it to every `addOnSuccessListener`, and only the resulting candidate list reaches the main thread through the existing `onDetections` callback. The Hilt `@Singleton` embedder serialises `Interpreter.run` behind a lock because TFLite interpreters are not thread-safe.

**Why.** A classroom of 60 faces at 40 ms each would cost 2.4 s per frame, so unbounded embedding would stall the camera. Initial values are guesses to be replaced by pilot measurements.

### F. Registration quality and consistency

**Decision.** A `CaptureQualityGate` evaluates each upright frame and enables the shutter only when: exactly one face; face height ≥ 30% of frame height; head pose within limits (|pitch| ≤ 15°, |roll| ≤ 20°, yaw in a centre or side bin); mean luma within [60, 200]; Laplacian sharpness above a floor. The target is 5 shots, and the set must cover centre, left and right yaw bins. After capture, each shot's cosine similarity to the median embedding must reach the consistency threshold (initial 0.50), or that shot is rejected and recaptured. This check runs on the device because face-recognition R3.3 forbids the backend from comparing embeddings.

**Why.** Enrolment quality bounds accuracy forever after. The current code takes `faces.firstOrNull()` and accepts any crop wider than 20 px.

### G. Server validation, legacy handling and a kill switch

**Decision.** `RegistrationValidator` rejects with 400: unknown or missing `modelId`; dimensions differing from the configured value; any non-finite component; any vector with L2 norm outside [0.98, 1.02] (which also rejects zero vectors); and counts outside [`minSamples`, `maxSamples`] (initial 3 and 8). The earlier "dimensionality must match the stored profile" rule now applies only when the stored `model_id` equals the submitted one, so a student can migrate to a new model. A new `GET /face-profiles/me` returns `{status: NONE|ACTIVE|LEGACY, consent, embeddingCount, registeredAt, modelId}` and never vectors, so the app can prompt re-enrolment.

`afora.face.distribution.enabled=false` makes `enrolledEmbeddingSet` return an empty `entries` list. Every client then falls back to manual marking through the existing R10.1 path, so the kill switch needs no app release. Each distribution writes one INFO audit line (caller, class section, student count, no vectors).

### H. Admin perimeter

**Decision.** `SecurityConfig` requires an `AuthorizationManager` on `/admin/**`. It resolves the verified Firebase UID to `users.role` and `users.active` in the database (F14) and allows only an active ADMIN. Anonymous callers get 401 from the existing entry point and authenticated non-admins get 403. The sample-face enrolment and test-user provisioning operations move to `DevToolsController`, which is registered only when the `dev` profile is active and `afora.dev-tools.enabled=true`. In production those routes do not exist. A central rule is chosen over per-method guards because a missing guard on a new admin endpoint would again be open by default.

API documentation is disabled in the prod profile (`springdoc` off) and removed from the public matchers.

### I. Seed data and migrations

**Decision.** V2, V4 and V8 move to `db/seed/`. Flyway checksums are content-based, so moving files does not invalidate dev databases that already applied them. The dev profile uses `locations: classpath:db/migration,classpath:db/seed`; prod uses `classpath:db/migration` plus `ignore-migration-patterns: "*:missing"` so the existing Neon database, which already applied those versions, still validates. V3, V5 and V9 onward are untouched. A CI job migrates an empty PostgreSQL with the prod location set to prove V3 and later do not depend on seed rows (V3 above).

Seed rows already in the production database are not auto-deleted by a migration, because deleting production data unattended is irreversible. `ops/audit-seed-data.sql` (read-only) and `ops/purge-seed-data.sql` (guarded, transaction-wrapped, requires a backup confirmation line) are run by an operator. `ops/create-admin.sql` documents a real admin bootstrap that does not depend on seeds, because self-registration of ADMIN is blocked by design.

### J. Logging, secrets, CORS and the container

**Decision.** The SQL and `BasicBinder` loggers move out of the base `application.yml` into `application-dev.yml`; prod pins them to WARN as defence in depth. An effective-config test asserts that, and a log-capture test asserts no embedding component appears in logs during register and distribute (V2). A `.dockerignore` and a `processResources` exclusion keep `firebase-service-account.json` out of the image, and the entrypoint exits non-zero in prod when `FIREBASE_SERVICE_ACCOUNT_JSON` is absent instead of falling back to a bundled file. The prod profile fails fast when `CORS_ORIGINS` is unset, contains a wildcard, or contains a placeholder host. Response compression is enabled above 1 KiB. The default Spring profile stays `dev` for local convenience; the container entrypoint already defaults to `prod` and Render sets it explicitly.

### K. Android transport and configuration

**Decision.** All HTTP, including the FCM token sync, uses `BuildConfig.API_BASE_URL`. The release manifest drops `usesCleartextTraffic`; a debug-only `network_security_config.xml` permits cleartext to `localhost` and `10.0.2.2` only. Unused `READ_MEDIA_IMAGES` and `READ_EXTERNAL_STORAGE` permissions are removed after a usage check, and `allowBackup` is set to false. `ApiClient` retries idempotent GETs twice with exponential backoff, because Render's free tier cold-starts in tens of seconds and the connect timeout is 15 s. POSTs are not retried by the client. The enrolled set lives only in ViewModel memory, is never written to `SavedStateHandle` or disk, and is released when the ViewModel clears. A Gradle `verifyFaceModel` task fails any assemble when the model is missing or its SHA-256 differs from the contract, closing F2 at build time. The embedder repeats the check at runtime.

### L. Web admin

**Decision.** Add Firebase email and password sign-in with the web SDK. Every request carries `Authorization: Bearer <ID token>`. A 401 signs the user out and a 403 shows "access denied". Face operations lose their silent local fallbacks: errors surface, and state changes only after the server confirms. "Enroll Face" and "Recreate Face" are replaced by "Request re-enrolment" (a purge), because an administrator cannot give biometric consent on a student's behalf. `StudentSummaryResponse` gains `faceStatus`, `faceModelId` and `faceRegisteredAt`, so the UI stops inventing dates and counts. Views that still use browser-local demo data (programmes, branches, exam schedules, notifications) get a visible "Demo data, not saved to server" label; giving them a backend is separate work.

### M. Serialization and payload

**Decision.** The device sends each component as `Float.toDouble()`, which is exact; the server stores `Double.toString` text and the response parses it back, so a Float survives the full round trip bit-exactly (Property 15). A shorter `Float.toString()` form is **not** used: parsing it as a Double and then rounding to Float is a double-rounding path that could differ in rare cases, and Property 15 would be the only guard against that. The payload budget for 60 students × 8 vectors × 192 components is 1.5 MB raw and 600 KB compressed, enforced by `maxSamples` and response compression.

### N. Rollout and calibration

**Decision.** `docs/face-recognition-production-runbook.md` defines the pilot (one class section, measured true-accept rate, false-accept rate, review rate, teacher override rate and a spoof drill), explicit go/no-go criteria, and rollback: first set `afora.face.distribution.enabled=false`, or raise `highConfidence` so nothing auto-marks and everything routes to review. The default thresholds stay conservative and are described as uncalibrated until the pilot reports. The backend logs the active `modelId` and policy at startup.

## Components and Interfaces

### Shared (`com.afora.shared.face`, `commonMain`)

```kotlin
data class FaceModelContract(val modelId: String, val dimensions: Int, val inputSize: Int, val sha256: String)

data class MatchingPolicy(
    val highConfidence: Double, val mediumConfidence: Double, val unmatchedFloor: Double,
    val ambiguityMargin: Double, val minConsistentFrames: Int, val modelId: String
) { init { require(unmatchedFloor <= mediumConfidence && mediumConfidence < highConfidence) } }

enum class MatchBand { HIGH, MEDIUM }
class EnrolledVectors(val studentId: Long, val vectors: List<FloatArray>)
data class ScoredStudent(val studentId: Long, val score: Double)
data class FrameMatch(val studentId: Long, val score: Double, val band: MatchBand)

object EmbeddingMath {
    /** Unit-normalises; returns null for a zero or non-finite vector. */
    fun finalize(raw: FloatArray): FloatArray?
    fun cosine(a: FloatArray, b: FloatArray): Double          // requires equal size
}

object FaceMatcher {
    /** Best score per distinct student, descending; vectors of the wrong size are ignored. */
    fun rank(embedding: FloatArray, enrolled: List<EnrolledVectors>): List<ScoredStudent>
    /** Applies the floor and the margin cap; null below the floor. */
    fun classify(ranked: List<ScoredStudent>, policy: MatchingPolicy): FrameMatch?
}

class TrackAggregator(private val policy: MatchingPolicy) {
    fun observe(trackId: Int, match: FrameMatch?): FrameMatch?   // HIGH needs K consecutive agreeing frames
    fun forget(trackId: Int)
}

object FrameResolver { fun resolve(perFace: Map<Int, FrameMatch>): Map<Int, FrameMatch> }  // duplicate-claim cap

class EmbeddingScheduler(private val maxPerFrame: Int) {
    fun select(tracks: List<TrackState>): List<Int>
}

object PixelRotation { fun rotate(pixels: IntArray, width: Int, height: Int, degrees: Int): RotatedPixels }
object CropGeometry  { fun alignedCrop(frameW: Int, frameH: Int, box: IntRect, rollDegrees: Float, margin: Float): CropSpec }

object CaptureQualityGate {
    fun evaluate(o: FaceObservation, limits: QualityLimits): GateResult   // Accept or list of rejections
}
object PoseCoverage   { fun satisfied(shots: List<ShotPose>, required: CoverageSpec): Boolean }
object ShotConsistency { fun outliers(embeddings: List<FloatArray>, threshold: Double): Set<Int> }
object EmbeddingWire  { fun toWire(v: FloatArray): List<Double>; fun fromWire(v: List<Double>): FloatArray }
```

### Android (`androidApp`)

```kotlin
interface FaceEmbedder {
    /** Throws EmbedderUnavailableException. Never returns a zero or placeholder vector. */
    fun embed(crop: AlignedFaceCrop): FloatArray
}
class TfliteFaceEmbedder(assets, contract: FaceModelContract) : FaceEmbedder   // integrity check, lock, single instance
class FaceCapturePipeline(...)                                                  // used by registration and scanning
interface OnDeviceFaceMatcher {
    fun embed(crop: AlignedFaceCrop): FloatArray
    fun match(embedding: FloatArray, enrolled: List<EnrolledEmbedding>, policy: MatchingPolicy): FaceMatchCandidate?
}
@Module @InstallIn(SingletonComponent::class) object FaceModule  // provides the singleton embedder and matcher
```

`FaceDetectionAnalyzer` receives the matcher and the policy by injection, runs the scheduler, aggregator and resolver, and publishes through the existing `onDetections`. `FaceRegistrationViewModel` gains the quality gate, coverage and consistency checks, and sends `modelId` with the embeddings.

### Backend

```kotlin
@ConfigurationProperties("afora.face.model")    data class FaceModelProperties(id, dimensions, minSamples, maxSamples)
@ConfigurationProperties("afora.face.matching") data class FaceMatchingProperties(high, medium, floor, ambiguityMargin, minConsistentFrames)
@Component class FaceMatchingPolicy(props)                     // validates at startup
@Component class FaceMatchReviewGate(policy: FaceMatchingPolicy) { fun require(entries) }
@Component class RegistrationValidator(model: FaceModelProperties) { fun validate(modelId, embeddings, stored) }
@Component class AdminAuthorizationManager(users: UserRepository) : AuthorizationManager<RequestAuthorizationContext>
@RestController @Profile("dev") class DevToolsController(...)
```

`FaceProfileController` gains `GET /face-profiles/me`. `AdminAcademicController` loses `registerSampleFace` and `provisionTestUsers`.

### Web admin and operations

- `web-admin/src/auth.js` (Firebase sign-in and token provider), a rewritten `request()`, and removal of the face-related local fallbacks.
- `ops/audit-seed-data.sql`, `ops/purge-seed-data.sql`, `ops/create-admin.sql`.
- `docs/face-recognition-production-runbook.md` and `docs/contract/matching-policy-vectors.json`.
- `androidApp/MODEL_PROVENANCE.md`.

## Data Models

### Migration V12

```sql
-- V12__face_profile_model_version.sql
ALTER TABLE face_profiles ADD COLUMN model_id VARCHAR(64) NOT NULL DEFAULT 'legacy';
ALTER TABLE face_profiles ALTER COLUMN model_id DROP DEFAULT;
CREATE INDEX idx_face_profiles_model ON face_profiles(model_id);
COMMENT ON COLUMN face_profiles.model_id IS
    'Embedding model that produced this profile. legacy = unverified pre-versioning data, never distributed.';
```

### Wire and DTO changes (all additive)

| Type | Added fields |
|---|---|
| `RegisterFaceProfileRequest` | `modelId: String` (required by the validator) |
| `EnrolledEmbeddingSetResponse` | `modelId`, `ambiguityMargin`, `minConsistentFrames` |
| `FaceProfileStatusResponse` (new) | `status`, `consent`, `embeddingCount`, `registeredAt`, `modelId` |
| `StudentSummaryResponse` (admin) | `faceStatus`, `faceModelId`, `faceRegisteredAt` |

### Configuration

```yaml
afora:
  face:
    model:        { id: mobilefacenet-112-192-v1, dimensions: 192, min-samples: 3, max-samples: 8 }
    matching:     { high: 0.80, medium: 0.60, floor: 0.60, ambiguity-margin: 0.05, min-consistent-frames: 3 }
    distribution: { enabled: true }
```

All values are environment-overridable (for example `AFORA_FACE_MATCHING_HIGH`). The defaults are uncalibrated placeholders until the pilot reports.

## Error Handling

| Condition | Behaviour |
|---|---|
| Model file missing, unreadable or wrong hash | `EmbedderUnavailableException`. Registration shows "face scanning unavailable on this build". Attendance triggers the R10.3 fallback to manual marking. Never a zero vector. |
| No frame passes the quality gate | Shutter stays disabled and the screen shows the failing reason (too small, turn left, too dark). |
| Shot inconsistent with the others | The shot is rejected and the student recaptures. |
| Registration rejected by the validator | 400 with the specific reason. The app shows a retry state and keeps consent. |
| Enrolled set `modelId` differs from the app contract | Treated as empty and falls back to manual marking with the message "update the app". |
| `GET` enrolled set times out or returns 5xx | Up to two retries with exponential backoff, then the existing error state. |
| Kill switch off | Empty set, which the client already handles as R10.1. |
| `/admin/**` without a token or with a non-admin token | 401 or 403. The web admin signs out on 401 and shows "access denied" on 403. |
| Policy configuration invalid | The backend refuses to start with a message naming the offending property. |
| `CORS_ORIGINS` unsafe in prod | The backend refuses to start. |
| Purge fails in the web admin | The error is shown and no local state changes. |

## Testing Strategy

Property-based testing fits the pure logic: matching, aggregation, validation, rotation, geometry and serialization. It does not fit security wiring, build tasks, migrations, UI or operations, which use example, integration and smoke tests.

- **Library:** `kotest-property` with `checkAll(PropTestConfig(iterations = 100), ...)` called from plain JUnit inside `runTest {}`, matching the existing convention. Backend uses it already. `shared` `commonTest` is confirmed or added (V5). Each property test carries `// Feature: face-recognition-production-readiness, Property N: <text>`.
- **Cross-module contract:** `docs/contract/matching-policy-vectors.json` is read by backend and shared tests (Property 13).
- **Integration:** `@SpringBootTest` with the default MOCK web environment (the earlier `NONE` setting breaks on the MVC introspector) for perimeter security, profile gating of dev tools, and effective prod configuration. A CI job migrates an empty PostgreSQL with the prod location set (V3, 10.3) and checks V12 on a database that already holds V1 to V11 data.
- **Build:** a Gradle TestKit or CI check that `assembleRelease` fails without the model (1.4).
- **Device:** a manual checklist for V1 and the pilot. JVM tests cannot prove camera orientation.
- **Regression:** the full suite (342 tests) must stay green. Planned test edits are the gate tests (bean instead of `object`), the retired stub guard, and the registration ViewModel tests (`captureShot` signature).

## Correctness Properties

### Property 1: Pixel rotation round-trips

*For any* pixel grid and any `r` in {0, 90, 180, 270}, rotating by `r` and then by `360 − r` restores the original grid, rotating by 0 is the identity, and four 90° rotations are the identity.

**Validates: Requirements 2.1**

### Property 2: Crop geometry stays inside the frame and coordinate mapping round-trips

*For any* frame size and any face box that lies inside the frame, any roll angle and any margin in the allowed range, the computed crop rectangle has positive width and height and lies entirely within the frame. *For any* in-bounds rectangle and any rotation in {0, 90, 180, 270}, mapping it from upright to raw coordinates and back yields the original rectangle.

**Validates: Requirements 2.1, 2.3**

### Property 3: Embedding finalisation yields unit-norm finite vectors or fails

*For any* raw model output, `finalize` returns a vector with L2 norm within 1e-3 of 1 and all components finite when the input is finite and non-zero, and returns no vector when the input is all-zero or contains a non-finite component.

**Validates: Requirements 2.4, 2.5**

### Property 4: Matching selects the best distinct student and ignores wrong-sized vectors

*For any* embedding and enrolled set, `rank` returns each student at most once with that student's maximum cosine over same-sized vectors, in descending order, and the first entry has the maximum score across all students. Vectors whose size differs from the embedding never affect any score.

**Validates: Requirements 3.8, 3.10**

### Property 5: Band classification follows the policy and the margin

*For any* valid policy and ranked scores, `classify` returns no match when the best score is below `unmatchedFloor`; returns HIGH only when the best score is at least `highConfidence` and the lead over the second-best distinct student is at least `ambiguityMargin`; and otherwise returns MEDIUM. The result is monotone in the best score.

**Validates: Requirements 3.1, 3.3**

### Property 6: Track aggregation grants HIGH only after consistent frames and reports the mean

*For any* sequence of per-frame matches for one track, `observe` returns HIGH only when the last `minConsistentFrames` observations all name the same student and are all at HIGH eligibility, and the reported score equals the mean of those agreeing frames, which never exceeds their maximum.

**Validates: Requirements 3.4, 3.5**

### Property 7: Duplicate claims are capped

*For any* per-face match map, after `resolve` no student appears as HIGH on more than one face, and every face that shared a student with another face is MEDIUM. Faces with a unique student are unchanged.

**Validates: Requirements 3.6**

### Property 8: The scheduler respects the budget and the priority

*For any* track states and budget `N`, `select` returns at most `N` distinct tracks, and returns a track with an existing HIGH candidate only when no unresolved track was left out.

**Validates: Requirements 3.9**

### Property 9: Capture gate and pose coverage match their specification

*For any* face observation and quality limits, `evaluate` returns Accept exactly when there is one face and every size, pose, brightness and sharpness predicate holds; and `satisfied` returns true exactly when the shot count is at least the minimum and every required yaw bin is represented.

**Validates: Requirements 4.1, 4.2, 4.3, 4.5**

### Property 10: Inconsistent shots are the ones below the threshold

*For any* set of unit embeddings and threshold, `outliers` returns exactly the shots whose cosine similarity to the median embedding is below the threshold, and returns the empty set when every shot meets it.

**Validates: Requirements 4.6**

### Property 11: The registration validator accepts exactly the valid requests

*For any* request (model id, vectors, count) and stored profile, `validate` accepts if and only if the model id equals the active id, every vector has the configured dimension, all components are finite, every L2 norm lies in [0.98, 1.02], the count lies in [`minSamples`, `maxSamples`], and, when the stored profile has the same model id, the dimension matches the stored dimension.

**Validates: Requirements 5.1, 5.2, 5.3, 5.4, 5.5, 5.7**

### Property 12: Policy validation matches its invariants

*For any* five-tuple of policy values, startup validation accepts if and only if `floor ≤ medium < high`, all three lie in (0, 1], `ambiguityMargin` lies in [0, 0.5], and `minConsistentFrames` lies in [1, 10].

**Validates: Requirements 6.2**

### Property 13: Device and server agree on every band

*For any* valid policy and any score, the device classification of that score and the server gate verdict are consistent: a score the device calls HIGH is accepted by the gate without confirmation; a score the device calls MEDIUM is accepted only when confirmed; and a score below the floor never accompanies an entry. The same golden vectors drive both test suites.

**Validates: Requirements 6.3, 3.1**

### Property 14: The distributed set contains exactly the eligible profiles

*For any* enrolment statuses, profile model ids and embedding presence, the distributed set equals the students with an ACTIVE enrolment, at least one embedding and a profile whose `model_id` equals the active id; and it is empty whenever distribution is disabled.

**Validates: Requirements 6.5, 6.6**

### Property 15: Embedding serialisation round-trips exactly

*For any* finite Float vector, converting each component to Double, writing the stored text (`joinToString`), parsing it back and converting to Float yields the original vector bit-for-bit.

**Validates: Requirements 15.1, 15.2**

## Requirements Traceability

| Design area | Requirements |
|---|---|
| A. Model contract and versioning | 1, 3.7, 5.6, 6.4, 6.5, 7 |
| B. Shared pipeline and seams | 2, 4.7, 9.3 |
| C. Policy ownership | 3.1, 3.2, 6.1 to 6.4, 6.7, 14.1 |
| D. Spoof and misidentification mitigation | 3.3 to 3.6 |
| E. Compute and threading | 2.7, 3.9, 3.11 |
| F. Registration quality | 4 |
| G. Validation, legacy, kill switch | 5, 6.5 to 6.7, 7 |
| H. Admin perimeter | 8, 9 |
| I. Seeds and migrations | 10 |
| J. Logging, secrets, CORS | 11 |
| K. Android transport | 12 |
| L. Web admin | 9.3, 13 |
| M. Serialisation and payload | 11.6, 15 |
| N. Rollout | 14 |
