plugins {
    id("com.android.application")
}

android {
    namespace = "com.nourish.dietplanner"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.nourish.dietplanner"
        minSdk = 24
        targetSdk = 34
        versionCode = 1
        versionName = "1.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

// No third-party dependencies on purpose: the app is a self-contained WebView wrapper.

