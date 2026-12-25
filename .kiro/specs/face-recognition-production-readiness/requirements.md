# Requirements Document

## Introduction

The `face-recognition` feature is functionally complete and fully tested, but it is not safe to ship to real students. A code review of the repository found a missing model asset that silently produces zero vectors, three paths that can register zero vectors, device thresholds that ignore the server, probable orientation mismatch between enrolment and scanning, inference on the main thread, an unauthenticated `/admin/**` API that can forge or delete biometric records, probable SQL parameter logging in production, seed data in production migrations, and a web admin that reports success for failed purges.

This document specifies the behaviour required to ship the feature: a verifiable model contract, a faithful and consistent capture pipeline, server-owned matching policy with misidentification and spoof mitigation, validated and versioned enrolment, a locked-down admin perimeter, removal of development artefacts from production, safe logging and secrets handling, honest transport configuration, and an operational runbook for the pilot and rollback.

It builds on `.kiro/specs/face-recognition` and `.kiro/specs/attendance-marking` and changes none of their requirements except where stated. Where this document supersedes an earlier requirement, the criterion says so. In particular, requirement 3.5 supersedes the retention of the single highest Match_Confidence in face-recognition R6.6 for HIGH eligibility.

Liveness detection is out of scope by decision. Requirement 3 mitigates, but does not eliminate, photo spoofing. That residual risk is recorded in the Ops_Runbook (requirement 14).

## Glossary

- **Android_App**: The AFORA Android application in `androidApp`.
- **Backend**: The Spring Boot service in `backend`.
- **Web_Admin**: The React administration portal in `web-admin`.
- **ApiClient**: The shared Ktor HTTP client in `shared` used by every repository.
- **Face_Profile**, **Face_Embedding**, **Face_Consent**, **Enrolled_Embedding_Set**, **Class_Section**, **Camera_Session**, **Review_Queue**, **Match_Confidence**, **Confidence_Band**: As defined in the `face-recognition` requirements glossary.
- **Face_Model_Contract**: The single declaration of the embedding model identifier, embedding dimensionality, input size and model file SHA-256 that the Android_App is built against.
- **Model_Provenance_Record**: A file recording the model's source, licence and SHA-256.
- **Face_Embedder**: The on-device component that turns an Aligned_Face_Crop into a unit-norm embedding.
- **Aligned_Face_Crop**: A square pixel array, upright, margin-expanded and roll-corrected, sized for the embedder.
- **Face_Capture_Pipeline**: The shared sequence that rotates a frame upright, detects faces, applies quality checks, and produces Aligned_Face_Crop values for both registration and attendance scanning.
- **Face_Matcher**: The pure component that ranks enrolled students by cosine similarity and classifies a score against the Matching_Policy.
- **Matching_Policy**: The Backend-owned values that govern matching: the HIGH, MEDIUM and unmatched-floor boundaries, the ambiguity margin, the minimum consistent frames, and the model identifier.
- **Track_Aggregator**: The component that combines per-frame matches for one tracked face into one candidate.
- **Frame_Resolver**: The component that resolves conflicting claims by several faces in one sampled frame on the same student.
- **Embedding_Scheduler**: The component that chooses which tracked faces are embedded in a sampled frame.
- **Capture_Quality_Gate**: The component that decides whether a registration frame is good enough to capture.
- **Face_Registration_Screen**: The Android screen on which a student gives consent and captures shots.
- **Registration_Validator**: The Backend component that validates a registration request.
- **Face_Profile_Service**: The Backend service that owns consent, registration, distribution and purge.
- **Review_Gate**: The Backend component that enforces the Review_Queue at attendance confirmation.
- **Kill_Switch**: The Backend configuration flag that disables embedding distribution.
- **Security_Configuration**: The Backend's HTTP security filter-chain configuration.
- **Admin_Authorization_Manager**: The Backend component that authorises requests to `/admin/**`.
- **Dev_Profile**: The Spring profile `dev`, used for local development.
- **Prod_Profile**: The Spring profile `prod`, used for the deployed service.
- **Seed_Migration**: A Flyway migration that inserts sample or test data (currently V2, V4 and V8).
- **Release_Build**: The Gradle release assemble of the Android_App.
- **Docker_Image**: The container image built from `backend/Dockerfile`.
- **Container_Entrypoint**: The script `backend/docker-entrypoint.sh`.
- **Ops_Runbook**: The operator documentation and SQL scripts under `docs/` and `ops/`.

## Requirements

### Requirement 1: Model contract and integrity
**User Story:** As a release engineer, I want the app to prove it is running the exact model it was built against, so that a missing or swapped model can never silently corrupt biometric data.

#### Acceptance Criteria

1. THE Android_App SHALL declare exactly one Face_Model_Contract that names the model identifier, embedding dimensionality, input size and model SHA-256.
2. WHEN the Face_Embedder is first used in a process, THE Face_Embedder SHALL compute the SHA-256 of the bundled model and compare it with the Face_Model_Contract.
3. IF the bundled model is missing, unreadable or has a SHA-256 that differs from the Face_Model_Contract, THEN THE Face_Embedder SHALL report itself unavailable and SHALL NOT produce any embedding.
4. IF the bundled model file is absent or its SHA-256 differs from the Face_Model_Contract, THEN THE Release_Build SHALL fail before producing an installable artefact.
5. THE Android_App SHALL create at most one Face_Embedder per process and SHALL serialise concurrent inference calls.
6. THE Android_App SHALL track the bundled model file in version control together with a Model_Provenance_Record naming its source, licence and SHA-256.

### Requirement 2: Capture pipeline fidelity
**User Story:** As a teacher, I want enrolment and scanning to treat faces identically, so that a student enrolled on one device is recognised on another.

#### Acceptance Criteria

1. WHEN a camera frame is analysed, THE Face_Capture_Pipeline SHALL present the frame to face detection in upright orientation using the frame's reported rotation.
2. THE Face_Capture_Pipeline SHALL apply the same upright, crop, alignment and normalisation steps for registration and for attendance scanning.
3. WHEN producing an Aligned_Face_Crop, THE Face_Capture_Pipeline SHALL expand the detected face box by a fixed margin and rotate the crop to cancel the face's roll angle.
4. IF the Face_Embedder is unavailable or inference fails, THEN THE Face_Embedder SHALL signal an error and SHALL NOT return a zero or placeholder vector.
5. THE Face_Embedder SHALL return only embeddings that have unit L2 norm within a tolerance of 0.001 and finite components.
6. THE Android_App SHALL provide no code path in the release build that generates a placeholder, zero or random embedding for registration or matching.
7. THE Face_Capture_Pipeline SHALL perform detection post-processing, embedding and matching off the main thread.

### Requirement 3: Matching policy, misidentification and spoof mitigation
**User Story:** As a teacher, I want matching to be conservative and consistent, so that the wrong student is not marked present and a held-up photo does not easily pass.

#### Acceptance Criteria

1. THE Face_Matcher SHALL take the HIGH, MEDIUM and unmatched-floor boundaries exclusively from the Matching_Policy received from the Backend and SHALL declare no threshold literals.
2. IF no Matching_Policy has been received for the Camera_Session, THEN THE Face_Matcher SHALL produce no candidates.
3. WHEN the best and second-best distinct-student scores for a face differ by less than the Matching_Policy's ambiguity margin, THE Face_Matcher SHALL cap the candidate for that face at MEDIUM.
4. THE Track_Aggregator SHALL assign HIGH to a tracked face only when the same student was the best match in at least the Matching_Policy's minimum consistent frames consecutive sampled frames.
5. THE Track_Aggregator SHALL report as a tracked face's Match_Confidence the mean of the agreeing frames' scores rather than their maximum.
6. WHEN two or more distinct tracked faces in one sampled frame resolve to the same student, THE Frame_Resolver SHALL cap every such candidate at MEDIUM.
7. IF the model identifier of an Enrolled_Embedding_Set differs from the Face_Model_Contract's model identifier, THEN THE Android_App SHALL treat the set as empty and offer the manual-marking fallback.
8. THE Face_Matcher SHALL ignore any enrolled vector whose length differs from the embedding's length.
9. THE Embedding_Scheduler SHALL select, up to the configured per-frame maximum, tracked faces that have no HIGH candidate before tracked faces that have one.
10. THE Face_Matcher SHALL treat as the best match the enrolled student with the highest cosine similarity over that student's same-length vectors.
11. WHEN a detected face's upright crop is smaller than the configured minimum size, THE Face_Capture_Pipeline SHALL skip embedding that face and present it as unmatched.

### Requirement 4: Registration capture quality
**User Story:** As a student, I want registration to guide me to a good capture, so that I am recognised reliably afterwards.

#### Acceptance Criteria

1. THE Capture_Quality_Gate SHALL accept a frame only if exactly one face is detected and that face's height is at least the configured minimum fraction of the frame height.
2. THE Capture_Quality_Gate SHALL accept a frame only if the face's pitch, roll and yaw lie within the configured limits.
3. THE Capture_Quality_Gate SHALL accept a frame only if the face crop's mean brightness and sharpness lie within the configured limits.
4. WHILE no frame has passed the Capture_Quality_Gate, THE Face_Registration_Screen SHALL keep the capture control disabled and display the failing reason.
5. THE Face_Registration_Screen SHALL treat capture as complete only when at least the configured minimum number of shots has been captured and the shots cover the centre, left and right yaw ranges.
6. IF a captured shot's cosine similarity to the median embedding of the captured shots is below the configured consistency threshold, THEN THE Android_App SHALL reject that shot and request a recapture.
7. WHEN the student submits a registration, THE Android_App SHALL transmit only the embeddings and the model identifier and SHALL NOT transmit any image.

### Requirement 5: Server-side registration validation
**User Story:** As a data protection owner, I want the server to reject malformed biometric submissions, so that bad or forged vectors can never be stored.

#### Acceptance Criteria

1. IF a registration request's model identifier is missing or differs from the active model identifier, THEN THE Registration_Validator SHALL reject the request with a bad-request response.
2. IF any submitted vector's length differs from the configured dimensionality, THEN THE Registration_Validator SHALL reject the request with a bad-request response.
3. IF any submitted vector contains a component that is not finite, THEN THE Registration_Validator SHALL reject the request with a bad-request response.
4. IF any submitted vector's L2 norm lies outside the range 0.98 to 1.02, THEN THE Registration_Validator SHALL reject the request with a bad-request response.
5. IF the number of submitted vectors lies outside the configured minimum and maximum, THEN THE Registration_Validator SHALL reject the request with a bad-request response.
6. WHEN a registration is accepted, THE Face_Profile_Service SHALL store the submitted model identifier with the Face_Profile.
7. WHEN the stored Face_Profile has the same model identifier as the request, THE Registration_Validator SHALL require the submitted dimensionality to equal the stored dimensionality.

### Requirement 6: Server-owned matching policy and distribution
**User Story:** As an operator, I want matching thresholds to be configuration owned by the server and used identically by device and gate, so that I can tune them without a release and without causing unexplained confirmation failures.

#### Acceptance Criteria

1. THE Backend SHALL load the three confidence boundaries, the ambiguity margin and the minimum consistent frames from configuration, using documented defaults when a value is not supplied.
2. IF the loaded Matching_Policy violates the ordering or range invariants, THEN THE Backend SHALL refuse to start and name the offending property.
3. THE Backend SHALL supply the Review_Gate and the Face_Profile_Service with the same Matching_Policy instance.
4. WHEN the Backend distributes an Enrolled_Embedding_Set, THE Backend SHALL include the active model identifier, the ambiguity margin and the minimum consistent frames in the response.
5. THE Face_Profile_Service SHALL exclude from an Enrolled_Embedding_Set every Face_Profile whose model identifier differs from the active model identifier.
6. WHILE the Kill_Switch is engaged, THE Face_Profile_Service SHALL return an Enrolled_Embedding_Set with no entries.
7. WHEN the Backend distributes an Enrolled_Embedding_Set, THE Backend SHALL write one audit log entry naming the caller, the Class_Section and the number of students, and containing no embedding values.

### Requirement 7: Legacy profiles and profile status
**User Story:** As a student with an older profile, I want to be told to re-enrol, so that my biometric data is current and trustworthy.

#### Acceptance Criteria

1. WHEN the model-version migration is applied, THE Backend SHALL assign the model identifier `legacy` to every existing Face_Profile.
2. WHEN a student requests their profile status, THE Backend SHALL return NONE, ACTIVE or LEGACY together with consent, embedding count and registration time, and no embedding values.
3. WHEN a student's profile status is LEGACY, THE Android_App SHALL present a re-enrolment prompt on the Face_Registration_Screen.
4. WHEN a student with a LEGACY Face_Profile submits a valid registration, THE Face_Profile_Service SHALL replace all of that student's stored embeddings and mark the Face_Profile with the active model identifier.

### Requirement 8: Admin access control
**User Story:** As a data protection owner, I want only active administrators to reach administration endpoints, so that nobody can forge or delete biometric records anonymously.

#### Acceptance Criteria

1. IF a request to an `/admin/**` path carries no valid Firebase identity, THEN THE Security_Configuration SHALL respond with status 401.
2. IF an authenticated request to an `/admin/**` path comes from a user who is not an active ADMIN, THEN THE Admin_Authorization_Manager SHALL deny it with status 403.
3. THE Admin_Authorization_Manager SHALL decide administrator status from the persisted user role and active flag and not from token claims.
4. WHILE the Prod_Profile is active, THE Security_Configuration SHALL NOT expose API documentation endpoints to anonymous callers.
5. WHEN an active ADMIN calls an `/admin/**` path, THE Admin_Authorization_Manager SHALL allow the request.

### Requirement 9: Removal of development artefacts from production
**User Story:** As a data protection owner, I want development shortcuts absent from production, so that no endpoint can forge a face profile or create accounts with a known password.

#### Acceptance Criteria

1. WHERE the Dev_Profile is active and the dev-tools flag is enabled, THE Backend SHALL register the sample face enrolment and test-user provisioning operations.
2. WHILE the Prod_Profile is active, THE Backend SHALL contain no registered route that creates a Face_Profile on behalf of a student or provisions an account with a default password.
3. THE Web_Admin SHALL NOT offer any action that creates a Face_Profile on behalf of a student.

### Requirement 10: Seed data and migrations
**User Story:** As an operator, I want production databases free of sample data and reproducible from migrations, so that no test account or fake record can exist in production.

#### Acceptance Criteria

1. WHILE the Prod_Profile is active, THE Backend SHALL NOT apply any Seed_Migration.
2. WHILE the Prod_Profile is active, THE Backend SHALL pass Flyway validation on a database that has already applied Seed_Migrations that are absent from its locations.
3. WHEN the Prod_Profile migrates an empty PostgreSQL database, THE Backend SHALL complete every remaining migration without error.
4. THE Ops_Runbook SHALL provide a read-only query that lists seed rows present in a database and a guarded script that removes them only after an explicit backup confirmation.
5. THE Ops_Runbook SHALL provide an administrator bootstrap procedure that does not depend on any Seed_Migration.

### Requirement 11: Secrets, logging and privacy
**User Story:** As a data protection owner, I want secrets and biometric values kept out of logs and images, so that a log leak or image pull cannot expose them.

#### Acceptance Criteria

1. WHILE the Prod_Profile is active, THE Backend SHALL NOT log SQL statements or bound parameter values.
2. WHILE the Prod_Profile is active, THE Backend SHALL NOT write embedding components to any log output during registration or distribution.
3. THE Docker_Image SHALL NOT contain the file `firebase-service-account.json`.
4. IF `FIREBASE_SERVICE_ACCOUNT_JSON` is absent while the Prod_Profile is selected, THEN THE Container_Entrypoint SHALL exit with a non-zero status without starting the Backend.
5. IF `CORS_ORIGINS` is unset, contains a wildcard or contains a placeholder host while the Prod_Profile is active, THEN THE Backend SHALL refuse to start.
6. WHILE the Prod_Profile is active, THE Backend SHALL compress JSON responses larger than 1 KiB.

### Requirement 12: Android transport and configuration
**User Story:** As a student on a real network, I want the app to reach the real backend securely and reliably, so that sign-in, push tokens and attendance work in production.

#### Acceptance Criteria

1. THE Android_App SHALL send every HTTP request, including push-token synchronisation, to the host given by `BuildConfig.API_BASE_URL`.
2. THE Release_Build SHALL disallow cleartext HTTP traffic.
3. WHERE the debug build type is used, THE Android_App SHALL permit cleartext HTTP traffic only to `localhost` and the emulator host address.
4. THE Android_App SHALL declare in its manifest only permissions that a shipped feature uses.
5. WHEN an idempotent GET request times out or receives a 5xx response, THE ApiClient SHALL retry it up to twice with exponential backoff.
6. THE Android_App SHALL disable application data backup.
7. THE Android_App SHALL hold an Enrolled_Embedding_Set only in memory for the lifetime of the Camera_Session and SHALL NOT write it to disk or saved instance state.

### Requirement 13: Authenticated and truthful web admin
**User Story:** As an administrator, I want the portal to be authenticated and truthful, so that I can trust what it shows about biometric profiles.

#### Acceptance Criteria

1. THE Web_Admin SHALL require Firebase sign-in before displaying any backend data.
2. THE Web_Admin SHALL send the signed-in user's Firebase ID token as a bearer token on every backend request.
3. IF the Backend responds with status 401, THEN THE Web_Admin SHALL sign the user out.
4. IF the Backend responds with status 403, THEN THE Web_Admin SHALL display an access-denied message.
5. THE Web_Admin SHALL display face-profile status, model identifier, embedding count and registration time only from Backend responses.
6. IF a face-profile purge request fails, THEN THE Web_Admin SHALL display the failure and SHALL NOT show the profile as purged.
7. THE Web_Admin SHALL label every view backed by browser-local data as demo data that is not saved to the server.
8. THE Backend SHALL include face status, face model identifier and face registration time in the administrator's student summary.
9. THE Web_Admin SHALL present face-profile removal as a request for the student to re-enrol.

### Requirement 14: Observability, pilot and rollback
**User Story:** As an operator, I want a measured pilot and a safe rollback, so that auto-marking is enabled only on evidence and can be switched off without a release.

#### Acceptance Criteria

1. WHEN the Backend starts, THE Backend SHALL log the active model identifier and the Matching_Policy values.
2. THE Ops_Runbook SHALL define a pilot protocol with measured go/no-go criteria, including a spoof drill, that must be met before HIGH auto-marking is enabled for any Class_Section.
3. THE Ops_Runbook SHALL define a rollback procedure that uses the Kill_Switch and raising the HIGH boundary.

### Requirement 15: Embedding serialisation fidelity
**User Story:** As a data protection owner, I want embeddings to survive storage unchanged, so that a stored profile matches the face that created it.

#### Acceptance Criteria

1. THE Android_App SHALL convert each Float embedding component to Double without loss for transmission.
2. THE Backend SHALL store and return embedding components such that parsing the stored text and converting to Float yields the original Float.
