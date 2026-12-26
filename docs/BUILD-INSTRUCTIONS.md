# FinFlow AI — Android Release APK Build Instructions

## Prerequisites Verified on This Machine
- Node.js `v25.9.0` & npm `11.12.1`
- Android Studio with bundled JDK (`OpenJDK 25.0.4`):
  `C:\Program Files\Android\Android Studio\jbr`
- Android SDK:
  `C:\Users\Ayush\AppData\Local\Android\Sdk`
  (`platforms/android-37.0`, `build-tools/36.0.0`, `37.0.0`, `ndk/27.1.12297006`, `cmake/3.22.1`)

## Rebuilding the Standalone Release APK (PowerShell)

```powershell
# 1. Verify code & automated tests
npm run typecheck
npm test

# 2. (Only when native deps or app.json change) regenerate android/
$env:CI = "1"
npx expo prebuild --platform android --no-install

# 3. Ensure android/local.properties points to your SDK
Set-Content -Path "android\local.properties" -Value "sdk.dir=C:\\Users\\Ayush\\AppData\\Local\\Android\\Sdk" -Encoding ASCII

# 4. Build standalone release APK with Hermes bundle
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
$env:ANDROID_HOME = "C:\Users\Ayush\AppData\Local\Android\Sdk"
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
$env:PATH = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:PATH"

Push-Location "android"
.\gradlew.bat assembleRelease --no-daemon
Pop-Location

# 5. Copy APK to release folder
New-Item -ItemType Directory -Force "release" | Out-Null
Copy-Item "android\app\build\outputs\apk\release\app-release.apk" "release\FinFlow-AI.apk" -Force
```

## Signing Note for Public Play Store Distribution
The generated release APK uses Android's standard debug signing key (`android/app/debug.keystore`) so it can be installed directly for testing and personal sideloading without external secrets. For **Google Play Store** publication or long-term public updates:
1. Generate a private release keystore with `keytool -genkeypair -v -keystore finflow-release.keystore -alias finflow -keyalg RSA -keysize 2048 -validity 10000`.
2. Store the keystore and passwords securely outside git.
3. Configure `signingConfigs.release` in `android/app/build.gradle` reading credentials from environment variables or a gitignored `gradle.properties`.

## Windows path-length workaround (used for the v1.0.0 APK)
Building from a long folder path fails in the native C++ step (260-character limit).
1. Copy the project to a short path, e.g. `robocopy "<project>" C:\fb /E` (skip android build folders and `.cxx`).
2. In `C:\fb\android\app\build.gradle`, set `buildStagingDirectory` to `C:/fb/x`.
3. From `C:\fb\android`, run (tuned for an 8 GB RAM machine):
   `gradlew.bat assembleRelease --no-daemon --no-parallel --max-workers=2 -PreactNativeArchitectures=armeabi-v7a,arm64-v8a -Pkotlin.compiler.execution.strategy=in-process "-Dorg.gradle.jvmargs=-Xmx2560m -XX:MaxMetaspaceSize=1024m"`
