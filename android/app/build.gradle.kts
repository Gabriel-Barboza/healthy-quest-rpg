plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.healthyquest.rpg"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.healthyquest.rpg"
        minSdk = 24
        targetSdk = 34
        versionCode = 10
        versionName = "1.20.0"
    }

    signingConfigs {
        create("hq") {
            storeFile = file("hq-release.jks")
            storePassword = "healthyquest"
            keyAlias = "hq"
            keyPassword = "healthyquest"
        }
    }

    buildTypes {
        getByName("debug") {
            if (file("hq-release.jks").exists()) signingConfig = signingConfigs.getByName("hq")
        }
        release {
            isMinifyEnabled = false
        }
    }

    testOptions {
        unitTests {
            isIncludeAndroidResources = true
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.work:work-runtime-ktx:2.9.0")

    testImplementation("junit:junit:4.13.2")
    testImplementation("org.robolectric:robolectric:4.13")
}
