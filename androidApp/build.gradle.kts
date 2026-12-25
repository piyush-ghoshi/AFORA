import java.security.MessageDigest

 plugins {
    id("com.android.application")
    kotlin("android")
    id("com.google.dagger.hilt.android")
    kotlin("kapt")
    id("com.google.gms.google-services")
}

android {
    namespace = "com.afora.android"
    compileSdk = 34
    
    defaultConfig {
        // applicationId must match the package_name registered in Firebase Console
        // and in google-services.json. The Kotlin source namespace (com.afora.android)
        // is separate from the Firebase application ID (com.afora.android).
        applicationId = "com.afora.android"
        minSdk = 24
        targetSdk = 34
        versionCode = 1
        versionName = "1.0.0"
        
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        vectorDrawables {
            useSupportLibrary = true
        }
    }
    
    buildTypes {
        release {
            isMinifyEnabled = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            // ── PRODUCTION: Render.com deployed backend ──────────────────────
            buildConfigField("String", "API_BASE_URL", "\"https://afora.onrender.com\"")
        }
        debug {
            isMinifyEnabled = false
            // No applicationIdSuffix — must match com.afora.android in google-services.json
            // ── TESTING with deployed backend ────────────────────────────
            // Switch back to "http://localhost:8080" for local dev
            buildConfigField("String", "API_BASE_URL", "\"https://afora.onrender.com\"")
        }
    }
    
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    
    kotlinOptions {
        jvmTarget = "17"
    }
    
    buildFeatures {
        compose = true
        buildConfig = true
    }
    
    androidResources {
        noCompress += "tflite"
    }
    
    composeOptions {
        kotlinCompilerExtensionVersion = "1.5.3"
    }
    
    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
            excludes += "META-INF/versions/9/previous-compilation-data.bin"
            excludes += "META-INF/INDEX.LIST"
        }
    }
}

dependencies {
    // Shared KMP module
    implementation(project(":shared"))
    
    // Android Core
    implementation("androidx.core:core-ktx:1.12.0")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.6.2")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.6.2")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.6.2")
    implementation("androidx.activity:activity-compose:1.8.0")
    
    // Compose BOM
    val composeBom = platform("androidx.compose:compose-bom:2023.10.01")
    implementation(composeBom)
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-graphics")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    
    // Navigation
    implementation("androidx.navigation:navigation-compose:2.7.5")
    
    // Hilt DI
    implementation("com.google.dagger:hilt-android:2.48")
    kapt("com.google.dagger:hilt-compiler:2.48")
    implementation("androidx.hilt:hilt-navigation-compose:1.1.0")
    
    // Coroutines
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.7.3")
    
    // DataStore
    implementation("androidx.datastore:datastore-preferences:1.0.0")
    
    // Coil (Image loading)
    implementation("io.coil-kt:coil-compose:2.5.0")
    
    // Koin (for shared module)
    implementation("io.insert-koin:koin-android:3.5.0")
    implementation("io.insert-koin:koin-androidx-compose:3.5.0")
    
    // Splash Screen
    implementation("androidx.core:core-splashscreen:1.0.1")
    
    // Firebase BOM (Bill of Materials) - manages Firebase versions
    val firebaseBom = platform("com.google.firebase:firebase-bom:32.7.0")
    implementation(firebaseBom)
    
    // Firebase Authentication
    implementation("com.google.firebase:firebase-auth-ktx")
    
    // Firebase Cloud Messaging
    implementation("com.google.firebase:firebase-messaging-ktx")
    
    // Firebase UI (optional - provides pre-built auth UI)
    implementation("com.firebaseui:firebase-ui-auth:8.0.2")
    
    // Google Play Services Auth (for Google Sign-In)
    implementation("com.google.android.gms:play-services-auth:20.7.0")
    
    // Encrypted SharedPreferences for secure token storage
    implementation("androidx.security:security-crypto:1.1.0-alpha06")
    
    // CameraX
    val cameraxVersion = "1.3.1"
    implementation("androidx.camera:camera-core:$cameraxVersion")
    implementation("androidx.camera:camera-camera2:$cameraxVersion")
    implementation("androidx.camera:camera-lifecycle:$cameraxVersion")
    implementation("androidx.camera:camera-view:$cameraxVersion")

    // Google ML Kit Face Detection
    implementation("com.google.mlkit:face-detection:16.1.6")
    
    // TensorFlow Lite for on-device MobileFaceNet face embeddings
    implementation("org.tensorflow:tensorflow-lite:2.14.0")
    
    // Testing
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.jetbrains.kotlinx:kotlinx-coroutines-test:1.7.3")
    testImplementation("io.mockk:mockk:1.13.8")
    testImplementation("io.mockk:mockk-agent-jvm:1.13.8")
    androidTestImplementation("androidx.test.ext:junit:1.1.5")
    androidTestImplementation("androidx.test.espresso:espresso-core:3.5.1")
    androidTestImplementation(composeBom)
    androidTestImplementation("androidx.compose.ui:ui-test-junit4")
    debugImplementation("androidx.compose.ui:ui-tooling")
    debugImplementation("androidx.compose.ui:ui-test-manifest")
}

kapt {
    correctErrorTypes = true
}

// Build-time integrity check for the bundled MobileFaceNet model (Task 13.1).
val verifyFaceModel by tasks.registering {
    val modelFile = file("src/main/assets/mobilefacenet.tflite")
    val expectedSha256 = "BE4BC7CFC53F7BC336D0F28B1AB92535F618C913A422B683210750F6B5354854"
    inputs.file(modelFile)
    doLast {
        if (!modelFile.exists()) {
            throw GradleException("Missing face model asset: ${modelFile.path}")
        }
        val digest = MessageDigest.getInstance("SHA-256")
        modelFile.inputStream().use { input ->
            val buf = ByteArray(8192)
            while (true) {
                val read = input.read(buf)
                if (read <= 0) break
                digest.update(buf, 0, read)
            }
        }
        val actual = digest.digest().joinToString("") { "%02X".format(it) }
        if (actual != expectedSha256) {
            throw GradleException(
                "Face model SHA-256 mismatch! Expected $expectedSha256, got $actual"
            )
        }
        logger.lifecycle("Verified face model SHA-256: $actual")
    }
}

tasks.matching { it.name.startsWith("assemble") || it.name.startsWith("bundle") }.configureEach {
    dependsOn(verifyFaceModel)
}
