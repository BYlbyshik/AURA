import java.util.Properties
plugins { id("com.android.application") }
val auraVersion = Regex("\"version\"\\s*:\\s*\"(\\d+\\.\\d+\\.\\d+)\"").find(rootProject.file("../package.json").readText())?.groupValues?.get(1)
    ?: error("Missing semantic version in package.json")
val auraVersionParts = auraVersion.split('.').map { it.toInt() }
require(auraVersionParts.all { it in 0..999 }) { "Android version parts must be within 0..999" }
val auraVersionCode = auraVersionParts[0] * 1_000_000 + auraVersionParts[1] * 1_000 + auraVersionParts[2]
val signingFile = rootProject.file("../.build-cache/signing/release.properties")
val releaseKey = Properties().apply { if (signingFile.exists()) signingFile.inputStream().use { load(it) } }
android {
    namespace = "app.aura.music"
    compileSdk = 36
    buildToolsVersion = "36.0.0"
    defaultConfig {
        applicationId = "app.aura.music"
        minSdk = 26
        targetSdk = 36
        versionCode = auraVersionCode
        versionName = auraVersion
        ndk { abiFilters += listOf("arm64-v8a", "armeabi-v7a", "x86_64") }
    }
    signingConfigs {
        create("auraRelease") {
            if (signingFile.exists()) {
                storeFile = file(releaseKey.getProperty("storeFile"))
                storePassword = releaseKey.getProperty("storePassword")
                keyAlias = "aura"
                keyPassword = releaseKey.getProperty("storePassword")
            }
        }
    }
    buildFeatures { buildConfig = true }
    buildTypes {
        release { isMinifyEnabled = false; signingConfig = signingConfigs.getByName("auraRelease") }
    }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    sourceSets["main"].assets.srcDir("../../ui")
    testOptions { unitTests.isReturnDefaultValues = true }
    packaging { jniLibs.useLegacyPackaging = false }
    lint { abortOnError = true; disable += "OldTargetApi" }
}
dependencies {
    implementation("org.videolan.android:libvlc-all:3.6.5")
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20250517")
}
