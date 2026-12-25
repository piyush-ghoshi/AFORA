# Implementation Plan: face-recognition-production-readiness

## Overview

This plan hardens the finished `face-recognition` feature for production. It is implementation-only: every task is code, configuration, SQL, test or documentation work. Pure matching, capture and serialisation logic goes into `shared` so it can be property-tested. The backend gains a validated, versioned, server-configured policy. The admin perimeter is locked down. Development artefacts, seed data and unsafe logging are removed from production. Android and web-admin are brought in line.

Four tasks need a human decision or a device and are flagged **HUMAN GATE**: 1.3 (model licence and source), 9.3 (seed-data inventory sign-off), 11.2 (consent policy for minors) and 18.1 (on-device orientation check and pilot sign-off). A coding agent can prepare them, but cannot complete them.

## Binding conventions

1. **Java for the backend is Zulu 17.** `JAVA_HOME=C:\Program Files\Zulu\zulu-17`. The default JDK 26 fails Kotlin's version parser. Run backend tests from `backend/` (`./gradlew test`) and the other suites from the repository root (`./gradlew :androidApp:testDebugUnitTest :shared:testDebugUnitTest`). The shared module has no `allTests` task.
2. **Mocking is MockK only.** No Mockito, `mockito-kotlin`, `@Mock`, `when(...)` or `thenReturn`.
3. **`Optional` is unwrapped with `.orElseThrow {}`, never with elvis.**
4. **Property tests** use `kotest-property`, called as `checkAll(PropTestConfig(iterations = 100), ...)` from a plain JUnit test inside `runTest {}`, never via the Kotest runner. Each carries `// Feature: face-recognition-production-readiness, Property N: <text>`. Property numbers are those in design.md.
5. **`@SpringBootTest` uses the default MOCK web environment.** `WebEnvironment.NONE` breaks on the missing `mvcHandlerMappingIntrospector` bean.
6. **Never print, log or commit a secret.** Do not run searches whose patterns match the contents of `firebase-service-account.json`. Exclude it explicitly.
7. **`FaceDeduplicator.kt` is not modified.** Temporal aggregation is a separate class (face-recognition R12.5 still holds).
8. **No threshold literal** (0.80, 0.60, 0.05 and so on) appears in Android or `shared` production code. The only sources are `application.yml` defaults, the golden vectors file and tests.
9. **Embedding values are never logged**, at any level, in any module.
10. **Additive wire changes carry defaults** so existing tests and older clients keep decoding. Fakes in tests are updated explicitly where behaviour now depends on the new fields.
11. **Regression baseline** is recorded at execution time (task 1.1). Every checkpoint compares against it. Planned edits to existing tests are limited to those named in tasks 6.3, 7.2, 7.4, 14.2, 14.3 and 15.1. Any other existing test that fails is a defect to report, not a test to edit.

### Files edited by more than one task (strictly sequential)

| File or area | Order |
|---|---|
| `backend/src/main/resources/application*.yml` | 6.1, then 9.1, then 9.3 |
| `FaceProfileService.kt`, `FaceProfileController.kt`, face DTOs | 7.2, then 7.4, then 7.6 |
| `AdminAcademicService.kt` register call | 8.3 removes it before 7.2 changes the signature |
| `SecurityConfig.kt` | 8.1 only |
| `AdminAcademicController.kt`, `AdminAcademicService.kt`, `AdminAcademicDtos.kt` | 8.3 only |
| `AttendanceConfirmationService.kt` (sibling-owned) | 6.3 only |
| `FaceDetectionAnalyzer.kt`, `CameraAttendanceScreen.kt`, `OnDeviceFaceMatcher.kt` | 14.2 only |
| `MobileFaceNetMatcher.kt` | read by 14.2 and 15.1, deleted by 15.3 only |
| `CameraAttendanceViewModel.kt`, `CameraAttendanceModels.kt` | 14.4 only |
| `FaceRegistrationViewModel.kt`, `FaceRegistrationScreen.kt` | 15.1 only |
| `shared/.../data/api/FaceProfileWire.kt`, `FaceProfileRepository.kt`, `HttpFaceProfileRepository.kt` | 14.3 only |
| `shared/.../data/api/ApiClient.kt` | 16.2 only |
| `web-admin/src/api.js` | 17.1, then 17.2 |

---

## Tasks

- [ ] 1. Baseline and prerequisites
  - [ ] 1.1 Record the regression baseline
    - Run the backend suite (Zulu 17, from `backend/`) and the androidApp and shared suites (from the root). Record the passing counts in the task notes. Do not write them into this file.
    - **Blocked by: nothing**
  - [ ] 1.2 Confirm additive-field tolerance and the property-testing dependency
    - Add a shared test that decodes an `EnrolledEmbeddingSetResponse` JSON containing an unknown key with `ApiClient`'s JSON configuration, to settle V4. If it fails, set `ignoreUnknownKeys = true` in the configuration.
    - Confirm `kotest-property` is on the `shared` `commonTest` classpath; add it to `shared/build.gradle.kts` if missing (V5).
    - **Blocked by: nothing**
    - _Requirements: 6.4_
  - [ ] 1.3 Create the model provenance record (**HUMAN GATE**)
    - Create `androidApp/MODEL_PROVENANCE.md` with the model file name, size (5,233,552 bytes) and SHA-256 `BE4BC7CFC53F7BC336D0F28B1AB92535F618C913A422B683210750F6B5354854`, plus the contract identifier `mobilefacenet-112-192-v1`.
    - Leave `Source`, `Licence` and `Approved for production use by` as fields that the **owner must complete**. Do not infer or invent them. Nothing in this plan treats the licence as confirmed (V6).
    - **Blocked by: nothing**
    - _Requirements: 1.6_

- [ ] 2. Shared logic: embedding math, wire format and geometry
  - [ ] 2.1 Implement the shared embedding foundations
    - In `shared/src/commonMain/kotlin/com/afora/shared/face/`: `FaceModelContract`, `MatchingPolicy` (with the ordering `require`), `MatchBand`, `EmbeddingMath` (`finalize`, `cosine`), `EmbeddingWire` (`toWire`, `fromWire`), `PixelRotation`, and `CropGeometry` (aligned-crop computation plus upright-to-raw rectangle mapping).
    - No Android types, no threshold literals. `MatchingPolicy` values are always supplied by the caller.
    - **Blocked by: nothing**
    - _Requirements: 1.1, 2.1, 2.3, 2.5, 15.1_
  - [ ]* 2.2 Write the Property 1 and Property 2 tests
    - **Property 1** (pixel rotation round-trips) and **Property 2** (crop geometry stays inside the frame and upright-to-raw mapping round-trips), one test each.
    - **Blocked by: 2.1, 1.2**
    - _Requirements: 2.1, 2.3_
  - [ ]* 2.3 Write the Property 3 test
    - **Property 3**: `finalize` yields unit-norm finite vectors for finite non-zero input and no vector for zero or non-finite input.
    - **Blocked by: 2.1, 1.2**
    - _Requirements: 2.4, 2.5_
  - [ ]* 2.4 Write the device half of the Property 15 test
    - **Property 15** (device half): for any finite Float vector, `toWire`, then text, then `fromWire` returns the original bit-for-bit.
    - **Blocked by: 2.1, 1.2**
    - _Requirements: 15.1, 15.2_

- [ ] 3. Shared logic: matching
  - [ ] 3.1 Implement the matching components
    - `FaceMatcher.rank` (best score per distinct student, same-length vectors only, descending) and `FaceMatcher.classify` (floor, HIGH, margin cap), `TrackAggregator` (K consecutive agreeing frames, mean score, `forget`), `FrameResolver` (duplicate-claim cap), and `EmbeddingScheduler` (budget, unresolved tracks first, slow re-verification of HIGH tracks).
    - **Blocked by: 2.1**
    - _Requirements: 3.1, 3.3, 3.4, 3.5, 3.6, 3.8, 3.9, 3.10_
  - [ ]* 3.2 Write the Property 4 and Property 5 tests
    - **Property 4** (best distinct student, wrong-sized vectors ignored) and **Property 5** (band classification follows the policy and margin), one test each.
    - **Blocked by: 3.1, 1.2**
    - _Requirements: 3.1, 3.3, 3.8, 3.10_
  - [ ]* 3.3 Write the Property 6, Property 7 and Property 8 tests
    - **Property 6** (HIGH after K consistent frames, mean score), **Property 7** (duplicate claims capped), **Property 8** (scheduler budget and priority), one test each.
    - **Blocked by: 3.1, 1.2**
    - _Requirements: 3.4, 3.5, 3.6, 3.9_
  - [ ] 3.4 Create the golden policy vectors and the device half of Property 13
    - Create `docs/contract/matching-policy-vectors.json`: a list of `(policy, ranked scores, expected band or none)` cases covering every boundary, equality, margin and floor edge, plus server gate verdicts for each (`accepted`, `needs-confirmation`, `rejected`).
    - Add a shared test that classifies every case with `FaceMatcher.classify` and asserts the expected band. **Property 13** is implemented across this task and 6.4.
    - **Blocked by: 3.1**
    - _Requirements: 3.1, 6.3_

- [ ] 4. Shared logic: capture quality
  - [ ] 4.1 Implement the capture-quality components
    - `QualityLimits`, `FaceObservation`, `GateResult`, `CaptureQualityGate.evaluate` (single face, size, pitch, roll, yaw, brightness, sharpness; returns every failing reason), `PoseCoverage.satisfied` (minimum shots plus centre, left and right yaw bins), and `ShotConsistency.outliers` (cosine to the median embedding below a threshold).
    - Limits are constructor parameters. The defaults named in design.md are documented as initial and uncalibrated.
    - **Blocked by: 2.1**
    - _Requirements: 4.1, 4.2, 4.3, 4.5, 4.6_
  - [ ]* 4.2 Write the Property 9 and Property 10 tests
    - **Property 9** (gate and coverage match their specification) and **Property 10** (inconsistent shots are exactly those below the threshold), one test each.
    - **Blocked by: 4.1, 1.2**
    - _Requirements: 4.1, 4.2, 4.3, 4.5, 4.6_

- [ ] 5. Checkpoint: shared logic complete
  - Run `./gradlew :shared:testDebugUnitTest` and confirm the baseline count plus every new test passes with zero regressions. Ask the user if questions arise.
  - **Blocked by: 2.2, 2.3, 2.4, 3.2, 3.3, 3.4, 4.2**

- [ ] 6. Backend: matching policy and gate
  - [ ] 6.1 Add the model and matching configuration
    - `FaceModelProperties` (`afora.face.model.*`: id, dimensions, minSamples, maxSamples) and `FaceMatchingProperties` (`afora.face.matching.*`: high, medium, floor, ambiguityMargin, minConsistentFrames), plus `afora.face.distribution.enabled`. Defaults in `application.yml` equal today's constants plus margin 0.05 and frames 3; all environment-overridable.
    - `FaceMatchingPolicy` bean validates the invariants at startup (`floor ≤ medium < high`, all in (0, 1], margin in [0, 0.5], frames in [1, 10]), fails with a message naming the property, and logs the active model id and policy once at startup.
    - **Blocked by: nothing**
    - _Requirements: 6.1, 6.2, 14.1_
  - [ ]* 6.2 Write the Property 12 test
    - **Property 12**: startup validation accepts exactly the five-tuples that satisfy the invariants.
    - **Blocked by: 6.1**
    - _Requirements: 6.2_
  - [ ] 6.3 Make the review gate a bean over the policy
    - Convert `FaceMatchReviewGate` from an `object` to a `@Component` taking `FaceMatchingPolicy`. Inject it into `AttendanceConfirmationService` and call it at step 7.5. Remove the gate's default-parameter use of `FaceMatchingThresholds`.
    - **Keep the `FaceMatchingThresholds` object for now**, as the single source of `FaceMatchingProperties`' default values and as the constants `FaceProfileService` still reads. Task 7.4 switches `FaceProfileService` to the policy and then deletes the object; deleting it here would break the build between tasks.
    - Find every construction and reference with `grep` for `AttendanceConfirmationService(` and `FaceMatchReviewGate`, and update those tests (gate tests, `AttendanceConfirmationFaceGateOrderingTest`, controller tests). Behaviour is unchanged for default values. This reverses face-recognition Decision B deliberately (design.md decision C).
    - **Blocked by: 6.1**
    - _Requirements: 6.3_
  - [ ] 6.4 Write the backend half of Property 13
    - **Property 13** (backend half): for every golden case, `FaceMatchReviewGate` returns the expected verdict under the case's policy, and for generated valid policies and scores the gate agrees with the classification defined by the vectors.
    - **Blocked by: 6.3, 3.4**
    - _Requirements: 6.3, 3.1_

- [ ] 7. Backend: registration validation, versioning and distribution
  - [ ] 7.1 Add the model-version migration and entity field
    - `V12__face_profile_model_version.sql` exactly as in design.md (add `model_id` default `legacy`, drop the default, index). Add `FaceProfile.modelId` with `@Column(name = "model_id")`; add repository finders for profiles by student ids and model id.
    - **Blocked by: nothing**
    - _Requirements: 7.1, 5.6_
  - [ ] 7.2 Implement the registration validator and wire it in
    - `RegistrationValidator`: model id, dimensionality, finiteness, norm in [0.98, 1.02], count in [min, max], and the stored-dimension rule only when the stored model id equals the submitted one. Add `modelId` to `RegisterFaceProfileRequestDto` (null is rejected by the validator) and store it on the profile. A LEGACY profile is replaced in full on a valid registration.
    - Extract the vector-to-text and text-to-vector conversion from `FaceProfileService` into an internal `EmbeddingText` object that the service uses, so the round trip can be tested directly (task 7.7).
    - `register` gains a `modelId` parameter, which breaks every caller. Task 8.3 has already removed the only production caller outside this feature (`registerSampleFace`), so this task keeps the build green.
    - **Update the existing tests that call `register(...)` or build `FaceProfileService`** (`FaceProfileRegistrationPropertyTest`, `FaceProfileServiceDeletionAtomicityTest`, `EnrolledEmbeddingSetPropertyTest`, `PurgeIfLastActiveEnrollmentEndedTest`, `FaceProfileControllerAuthorizationTest`, and any other found by `grep`). The validator now rejects non-unit vectors and any dimensionality other than the configured one, so these tests build `RegistrationValidator` with a test-chosen dimension and generate unit-norm vectors. Their original assertions (replacement, atomicity, dimensionality continuity, purge) must be preserved.
    - **Blocked by: 7.1, 6.1, 8.3**
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 7.4_
  - [ ]* 7.3 Write the Property 11 test
    - **Property 11**: `validate` accepts exactly the requests that satisfy every rule, against an oracle written independently of the implementation.
    - **Blocked by: 7.2**
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.7_
  - [ ] 7.4 Update distribution
    - `enrolledEmbeddingSet` returns only profiles whose `model_id` equals the active id; returns no entries when `afora.face.distribution.enabled=false`; adds `modelId`, `ambiguityMargin` and `minConsistentFrames` to `EnrolledEmbeddingSetResponseDto`; reads thresholds from `FaceMatchingPolicy`; and writes one INFO audit line (caller, class section, student count, no vectors).
    - Then delete the `FaceMatchingThresholds` object (its last consumer is now gone; the policy defaults already live in `application.yml` and `FaceMatchingProperties` from task 6.1, so this task does not edit any YAML) and update `FaceMatchingThresholdsTest` to test the policy's invariants instead.
    - **Blocked by: 7.2, 6.1, 6.3**
    - _Requirements: 6.4, 6.5, 6.6, 6.7_
  - [ ]* 7.5 Write the Property 14 test
    - **Property 14**: the distributed set is exactly the ACTIVE-enrolled students with embeddings and an active-model profile, and is empty when distribution is disabled (`@DataJpaTest`, extends face-recognition Property 2).
    - **Blocked by: 7.4**
    - _Requirements: 6.5, 6.6_
  - [ ] 7.6 Add the profile status endpoint
    - `GET /face-profiles/me` (STUDENT only, through `FaceProfileAccessGuard`) returning `FaceProfileStatusDto(status NONE|ACTIVE|LEGACY, consent, embeddingCount, registeredAt, modelId)` and never any vector.
    - **Blocked by: 7.4**
    - _Requirements: 7.2_
  - [ ]* 7.7 Write the backend half of the Property 15 test
    - **Property 15** (storage half): for any finite Float vector, `joinToString`, then `parseEmbeddingVector`, then `toFloat` returns the original bit-for-bit.
    - **Blocked by: 7.2**
    - _Requirements: 15.2_
  - [ ]* 7.8 Write example tests
    - Status endpoint for NONE, ACTIVE and LEGACY and the absence of vectors; legacy replacement through `register`; the audit line names caller, class section and count and contains no vector values.
    - **Blocked by: 7.6, 7.4**
    - _Requirements: 6.7, 7.2, 7.4_

- [ ] 8. Backend: admin perimeter and development tools
  - [ ] 8.1 Lock down `/admin/**`
    - `AdminAuthorizationManager` (an `AuthorizationManager<RequestAuthorizationContext>`) resolves the verified UID to `users.role` and `users.active` in the database and allows only an active ADMIN. In `SecurityConfig`, remove `/admin/**` and the API-documentation matchers from `permitAll`, and apply the manager to `/admin/**`. Anonymous callers receive 401 through the existing entry point, others 403.
    - **Blocked by: nothing**
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_
  - [ ]* 8.2 Write the perimeter integration tests
    - MOCK web environment: anonymous gives 401; student, teacher and inactive admin give 403; active admin gives 200; a token claiming `role=ADMIN` for a non-admin user is still denied.
    - **Blocked by: 8.1**
    - _Requirements: 8.1, 8.2, 8.3, 8.5_
  - [ ] 8.3 Move development tools out of the production routes
    - Create `DevToolsController` with `@Profile("dev")` and `@ConditionalOnProperty("afora.dev-tools.enabled")` (set only in `application-dev.yml`) holding the sample-face and test-user provisioning operations, moved from `AdminAcademicController` and `AdminAcademicService`. Remove them from the production controller and service.
    - Add `faceStatus`, `faceModelId` and `faceRegisteredAt` to `StudentSummaryResponse` and populate them in `listStudents`.
    - **Blocked by: 8.1, 7.1**
    - _Requirements: 9.1, 9.2, 13.8_
  - [ ]* 8.4 Write the profile-gating tests
    - Under the `prod` profile (DB and Firebase beans stubbed) the dev routes do not exist (404); under `dev` with the flag they do; the admin student summary carries the new fields.
    - **Blocked by: 8.3**
    - _Requirements: 8.4, 9.2, 13.8_

- [ ] 9. Backend: configuration hardening and migrations
  - [ ] 9.1 Fix logging, compression, documentation and CORS
    - Move `org.hibernate.SQL`, `BasicBinder` and `show-sql` from base `application.yml` to `application-dev.yml`; pin them to WARN in `application-prod.yml`. Disable `springdoc` in prod. Enable JSON response compression above 1 KiB in prod. Add a `CorsOriginsValidator` that fails startup in prod when `CORS_ORIGINS` is unset, contains `*`, or contains a placeholder host (`your-`, `example`).
    - **Blocked by: 6.1**
    - _Requirements: 11.1, 11.5, 11.6, 8.4_
  - [ ]* 9.2 Write the effective-configuration and log-capture tests
    - Resolve the merged `prod` environment and assert the SQL and `BasicBinder` loggers are not at DEBUG or TRACE (settles V2). Capture log output during `register` and `enrolledEmbeddingSet` with known vector values and assert none appear.
    - **Blocked by: 9.1**
    - _Requirements: 11.1, 11.2_
  - [ ] 9.3 Separate seed migrations (**HUMAN GATE**: sign-off on the inventory)
    - Inventory exactly what V2, V4 and V8 insert (V4 inserts an ADMIN user, three students and two teachers) and record it in `ops/SEED_INVENTORY.md`.
    - Move them to `backend/src/main/resources/db/seed/` keeping their file names and contents. Set `spring.flyway.locations` to `classpath:db/migration,classpath:db/seed` in dev and to `classpath:db/migration` in prod with `ignore-migration-patterns: "*:missing"`. Do not edit any migration's content.
    - **Blocked by: 9.1**
    - _Requirements: 10.1, 10.2_
  - [ ]* 9.4 Add the migration CI job
    - In `.github/workflows/backend-ci.yml`, with a PostgreSQL service: (a) migrate an empty database with the prod locations and assert success (settles V3); (b) apply V1 to V11 including seeds, then migrate with the prod locations and assert validation passes and V12 marks existing profiles `legacy`.
    - **Blocked by: 9.3, 7.1**
    - _Requirements: 10.3, 7.1_

- [ ] 10. Container and secrets
  - [ ] 10.1 Keep secrets out of the image and fail fast
    - Add `backend/.dockerignore` excluding `**/firebase-service-account.json` and `**/application-secrets.yml`. Exclude the same file from `processResources` for `bootJar`. Change `docker-entrypoint.sh` to exit non-zero in prod when `FIREBASE_SERVICE_ACCOUNT_JSON` is unset (remove the bundled-file fallback). Replace the placeholder `CORS_ORIGINS` value in `render.yaml` with a note that it must be set, without a default host.
    - **Blocked by: nothing**
    - _Requirements: 11.3, 11.4, 11.5_
  - [ ]* 10.2 Write the container smoke checks
    - A script that builds the jar and asserts it contains no `firebase-service-account.json`, and runs the entrypoint with the variable unset and asserts exit status non-zero.
    - **Blocked by: 10.1**
    - _Requirements: 11.3, 11.4_

- [ ] 11. Operations
  - [ ] 11.1 Write the operator scripts
    - `ops/audit-seed-data.sql` (read-only, lists the seed rows from the inventory), `ops/purge-seed-data.sql` (single transaction, refuses to run unless a backup-confirmation setting is supplied, deletes only inventory rows by their seed identifiers), and `ops/create-admin.sql` (placeholders for Firebase UID and email, no default credentials).
    - **Blocked by: 9.3**
    - _Requirements: 10.4, 10.5_
  - [ ] 11.2 Write the production runbook (**HUMAN GATE**: consent policy for minors)
    - `docs/face-recognition-production-runbook.md`: environment variables, key rotation (the service-account key was printed in a transcript during review; rotate as a precaution), pilot protocol with numeric go/no-go criteria and a spoof drill, threshold calibration steps, rollback (distribution switch and raising the HIGH boundary), the residual photo-spoof risk, the on-device orientation checklist (V1), the payload budget, and an explicit section for the institution to record its policy on consent for students under 18.
    - **Blocked by: 11.1, 7.4**
    - _Requirements: 14.2, 14.3_

- [ ] 12. Checkpoint: backend complete
  - From `backend/` with Zulu 17, run `./gradlew test`. Confirm the baseline plus all new tests pass and the migration CI job is green. Ask the user if questions arise.
  - **Blocked by: 6.2, 6.4, 7.3, 7.5, 7.7, 7.8, 8.2, 8.4, 9.2, 9.4, 10.2, 11.2**

- [ ] 13. Android: model integrity and embedder
  - [ ] 13.1 Make the model a build-time guarantee
    - Ensure `androidApp/src/main/assets/mobilefacenet.tflite` is not ignored and is ready to commit (report the `git add` command; do not run it). Add a `verifyFaceModel` Gradle task comparing the file's SHA-256 with the contract and make every `assemble*` and `bundle*` task depend on it, so a missing or altered model fails the build.
    - **Blocked by: 1.3**
    - _Requirements: 1.4, 1.6_
  - [ ] 13.2 Implement the embedder
    - `ModelIntegrity.verify(bytes, contract)`, `TfliteFaceEmbedder` (`FaceEmbedder.embed(AlignedFaceCrop)`; checks integrity once; throws `EmbedderUnavailableException`; never returns zeros; uses `EmbeddingMath.finalize`; serialises `Interpreter.run` behind a lock), and a Hilt `FaceModule` providing one singleton.
    - **Do not delete `MobileFaceNetMatcher` here.** Both screens still construct it until tasks 14.2 and 15.1 migrate them; task 15.3 deletes it.
    - **Blocked by: 13.1, 2.1**
    - _Requirements: 1.2, 1.3, 1.5, 2.4, 2.5_
  - [ ]* 13.3 Write the embedder tests
    - With a fake model source: a corrupted or missing model gives an unavailable embedder and no vector; concurrent calls are serialised; the singleton is shared.
    - **Blocked by: 13.2**
    - _Requirements: 1.2, 1.3, 1.5, 2.4_

- [ ] 14. Android: pipeline, matcher and attendance flow
  - [ ] 14.1 Implement the shared capture pipeline
    - `FaceCapturePipeline`: pass the frame's `rotationDegrees` to `InputImage.fromBitmap`, apply `CaptureQualityGate` where requested, map the upright box back with `CropGeometry`, cut the margin-expanded patch from the raw bitmap, rotate only that patch with `PixelRotation`, cancel roll, resize to the contract's input size, and return `AlignedFaceCrop`. Skip faces below the minimum size (mark them "too small"). Used by both registration and scanning.
    - **Blocked by: 2.1**
    - _Requirements: 2.1, 2.2, 2.3, 2.7, 3.11_
  - [ ] 14.2 Reshape the matcher and rewrite the analyzer
    - Replace `OnDeviceFaceMatcher` with `embed(crop)` and `match(embedding, enrolled, policy)`; add `DefaultOnDeviceFaceMatcher` over `FaceMatcher`. Delete `StubFaceMatcher` and `OnDeviceFaceMatcherStubTest` (the guarantee is now the absence of any placeholder path, see 15.1), and update any other test that references the old interface (find them with `grep` for `generateEmbedding` and `StubFaceMatcher`). `FaceDetectionAnalyzer` takes the matcher and policy by injection, passes the analysis executor to ML Kit listeners, uses `EmbeddingScheduler`, `TrackAggregator` and `FrameResolver`, and publishes through the existing `onDetections`. `CameraAttendanceScreen` obtains the matcher from Hilt and stops constructing one in `remember {}`.
    - **Blocked by: 14.1, 13.2, 3.1, 14.3**
    - _Requirements: 2.6, 2.7, 3.1, 3.3, 3.4, 3.5, 3.6, 3.9, 3.11_
  - [ ] 14.3 Add the wire changes and repository method
    - `shared`: `RegisterFaceProfileRequest.modelId`; `EnrolledEmbeddingSetResponse` gains `modelId`, `ambiguityMargin`, `minConsistentFrames`; new `FaceProfileStatusResponse`; `FaceProfileRepository.getMyProfileStatus()` and its `HttpFaceProfileRepository` implementation. All new fields default so existing decoding is unchanged. Update both `FakeFaceProfileRepository` fakes (their default `modelId` is the `FaceModelContract` identifier), the wire serialization tests and `HttpFaceProfileRepositoryTest`.
    - **Blocked by: 2.1**
    - _Requirements: 4.7, 6.4, 7.2_
  - [ ] 14.4 Apply the policy and compatibility rules in the attendance view model
    - `CameraAttendanceViewModel` keeps the `MatchingPolicy` and `modelId` from the response. A `modelId` that differs from the contract is treated as an empty set and triggers the manual-marking fallback; a missing policy yields no candidates. The enrolled set stays in memory only and is never written to `SavedStateHandle`.
    - **Blocked by: 14.2, 14.3**
    - _Requirements: 3.2, 3.7, 12.7_
  - [ ]* 14.5 Write the attendance-flow example tests
    - A `modelId` mismatch falls back to manual marking; no policy means no candidates; detection post-processing runs on the injected analysis executor, not the main dispatcher; the enrolled set is absent from saved state.
    - **Blocked by: 14.4**
    - _Requirements: 2.7, 3.2, 3.7, 12.7_

- [ ] 15. Android: registration
  - [ ] 15.1 Rebuild the registration flow on the shared pipeline
    - `FaceRegistrationViewModel.captureShot(embedding: FloatArray)` has no nullable overload and no placeholder generator. Delete the "Capture Without Camera (Test Mode)" button and `generatePlaceholderEmbedding`. Use `FaceCapturePipeline`, `CaptureQualityGate` (shutter disabled with the failing reason), `PoseCoverage` (target five shots), and `ShotConsistency` (reject outliers). Send the embeddings through `EmbeddingWire` together with `modelId`. When the status is LEGACY show the re-enrolment prompt. Show "face scanning unavailable" when the embedder is unavailable.
    - **Blocked by: 14.1, 13.2, 4.1, 14.3**
    - _Requirements: 2.6, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 7.3, 15.1_
  - [ ]* 15.2 Update and extend the registration tests
    - Update `FaceRegistrationViewModelTest` for the new `captureShot` signature and `modelId`; add tests for the disabled shutter, coverage, outlier rejection, the LEGACY prompt, and that only embeddings and `modelId` are transmitted.
    - **Blocked by: 15.1**
    - _Requirements: 4.4, 4.6, 4.7, 7.3_

  - [ ] 15.3 Delete the legacy matcher
    - Delete `MobileFaceNetMatcher.kt` once neither screen references it, and confirm with `grep` that no class named `MobileFaceNetMatcher` or constant `HIGH_CONFIDENCE`, `MEDIUM_CONFIDENCE` or `UNMATCHED_FLOOR` remains anywhere under `androidApp/src/main`.
    - **Blocked by: 14.2, 15.1**
    - _Requirements: 2.6, 3.1_

- [ ] 16. Android: transport and configuration
  - [ ] 16.1 Fix transport, manifest and backup
    - Send the FCM token through `BuildConfig.API_BASE_URL` (reuse `ApiClient` or build the URL from the constant); no `localhost` literal remains. Add `network_security_config.xml` with cleartext disabled in `main` and a debug override permitting only `localhost` and `10.0.2.2`; remove `usesCleartextTraffic`. Remove `READ_MEDIA_IMAGES` and `READ_EXTERNAL_STORAGE` after confirming no code uses them. Set `allowBackup="false"`. Correct the stale base-URL comment in `RepositoryModule`.
    - **Blocked by: nothing**
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.6_
  - [ ] 16.2 Retry idempotent GETs
    - In `ApiClient`, retry GET requests twice with exponential backoff on timeout and 5xx; never retry POST, PUT or DELETE.
    - **Blocked by: nothing**
    - _Requirements: 12.5_
  - [ ]* 16.3 Write the retry tests
    - `MockEngine`: GET succeeds on the third attempt; GET fails after the retries are exhausted; POST is attempted once.
    - **Blocked by: 16.2**
    - _Requirements: 12.5_

- [ ] 17. Web admin
  - [ ] 17.1 Add authentication
    - Add the Firebase web SDK (`VITE_FIREBASE_*` configuration, documented in `.env.example`; these values are public identifiers, not secrets). Add a sign-in screen, gate all data behind it, send `Authorization: Bearer <ID token>` from `request()`, sign out on 401 and show "access denied" on 403.
    - **Blocked by: nothing**
    - _Requirements: 13.1, 13.2, 13.3, 13.4_
  - [ ] 17.2 Make face management truthful
    - Remove the silent local fallbacks and fabricated values (`embeddingCount: 5`, fixed dates, `faceDimensions: 192`) from the face operations; show `faceStatus`, `faceModelId`, `embeddingCount` and `faceRegisteredAt` from the backend only. A failed purge shows the error and leaves the profile shown as it was. Replace "Enroll Face" and "Recreate Face" with "Request re-enrolment" (a purge). Label every browser-local view (programmes, branches, exams, notifications) "Demo data, not saved to server".
    - **Blocked by: 17.1, 8.3**
    - _Requirements: 9.3, 13.5, 13.6, 13.7, 13.9_
  - [ ]* 17.3 Write the web-admin tests
    - With Vitest: a failed purge request does not mark the profile purged; 401 triggers sign-out; 403 shows access denied; local-only views render the demo label.
    - **Blocked by: 17.2**
    - _Requirements: 13.3, 13.4, 13.6, 13.7_

- [ ] 18. Verification and sign-off
  - [ ] 18.1 Run the on-device verification (**HUMAN GATE**)
    - On a physical phone, follow the runbook checklist: save the crops produced by registration (front camera) and by scanning (back camera) in portrait and landscape and confirm they are upright and comparable (V1); confirm a registered student is recognised across both cameras; run the spoof drill; record scan latency and review rate. Record results in the runbook. Raise any failure as a defect against 14.1.
    - **Blocked by: 14.5, 15.2, 15.3, 11.2**
    - _Requirements: 2.1, 2.2, 2.3_
  - [ ] 18.2 Final checkpoint
    - Run all three suites. Confirm the baseline from 1.1 plus every new test passes with zero regressions, `git diff` shows `FaceDeduplicator.kt` untouched, no threshold literal remains in Android or `shared` production code, and no `localhost` literal remains in Android production code. Ask the user if questions arise.
    - **Blocked by: 5, 12, 13.3, 14.5, 15.2, 15.3, 16.3, 17.3, 18.1**

---

## Notes

- Tasks marked `*` are optional tests that can be skipped for a faster path. Three are exceptions in spirit: 3.4 and 6.4 are required because together they are the only guard against device and server threshold divergence (design.md decision C), and 9.4 is the only proof that production migrations work on a fresh database.
- Nothing in this plan calls the model's accuracy calibrated. The defaults are placeholders until the pilot in the runbook reports.
- Liveness detection is out of scope by decision. Requirements 3.3 to 3.6 mitigate photo spoofing without removing it.
- Web-admin views backed by browser-local data (programmes, branches, exams, notifications) have no backend today. This plan labels them; it does not build their backends.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3", "2.1", "6.1", "7.1", "8.1", "10.1", "16.1", "16.2", "17.1"] },
    { "id": 1, "tasks": ["2.2", "2.3", "2.4", "3.1", "4.1", "6.2", "6.3", "8.2", "8.3", "9.1", "10.2", "13.1", "14.1", "14.3", "16.3"] },
    { "id": 2, "tasks": ["3.2", "3.3", "3.4", "4.2", "7.2", "8.4", "9.2", "9.3", "13.2", "17.2"] },
    { "id": 3, "tasks": ["5", "6.4", "7.3", "7.4", "7.7", "9.4", "11.1", "13.3", "14.2", "15.1", "17.3"] },
    { "id": 4, "tasks": ["7.5", "7.6", "11.2", "14.4", "15.2", "15.3"] },
    { "id": 5, "tasks": ["7.8", "14.5"] },
    { "id": 6, "tasks": ["12", "18.1"] },
    { "id": 7, "tasks": ["18.2"] }
  ]
}
```