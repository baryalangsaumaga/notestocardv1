# 📱 Notes to Card — Complete Mobile Setup & Production Deployment Guide

This guide provides step-by-step instructions for converting **Notes to Card (Flipcards AI)** into a native mobile application for **Android** and **iOS** using **Capacitor**.

---

## 📋 Table of Contents
1. [Prerequisites](#1-prerequisites)
2. [Project Architecture & Environment Setup](#2-project-architecture--environment-setup)
3. [App Icon & Splash Screen Assets](#3-app-icon--splash-screen-assets)
4. [Building & Syncing for Capacitor](#4-building--syncing-for-capacitor)
5. [Android Native Build (APK / Google Play AAB)](#5-android-native-build-apk--google-play-aab)
6. [iOS Native Build (Xcode / App Store IPA)](#6-ios-native-build-xcode--app-store-ipa)
7. [API & Remote Server Integration](#7-api--remote-server-integration)
8. [Troubleshooting & Common Fixes](#8-troubleshooting--common-fixes)

---

## 1. Prerequisites

Before starting, ensure your local development machine has the following installed:

### General Requirements
- **Node.js**: v18.x or higher
- **npm**: v9.x or higher
- **Git**: installed and configured

### For Android Build
- **Android Studio**: Installed with Android SDK (API Level 33 or higher recommended).
- **Java Development Kit (JDK)**: JDK 17 (bundled with recent Android Studio versions).
- **Android Emulator** or an Android device with Developer Options & USB Debugging enabled.

### For iOS Build (macOS Required)
- **macOS**: Required for iOS compilation.
- **Xcode**: Version 15+ installed from the Mac App Store.
- **CocoaPods**: Installed via `sudo gem install cocoapods` or `brew install cocoapods`.
- **Apple Developer Account**: Required for signing and publishing to TestFlight / App Store.

---

## 2. Project Architecture & Environment Setup

Notes to Card uses a hybrid architecture:
- **Client App**: Single Page Application built with React, Vite, Tailwind CSS, and WebLLM for offline local AI generation via WebGPU.
- **Backend API**: Node.js / Express server for server-side **Gemini 3.6 Flash** AI generation and OCR document parsing.

### Step 1: Clone the Repository
```bash
git clone https://github.com/baryalangsaumaga/notestocard.git
cd notestocard
npm install
```

### Step 2: Configure Environment Variables
Create a `.env` file in the project root:
```env
# Required for server-side Gemini generation
GEMINI_API_KEY=your_google_gemini_api_key_here

# Required ONLY for Mobile builds connecting to a hosted server
VITE_API_BASE_URL=https://your-hosted-server-domain.com
```

> 💡 **Note**: When running as a native mobile app, relative API calls like `/api/generate-cards` need to point to your hosted Express backend URL (e.g., Cloud Run, Railway, Heroku, or AWS). Set `VITE_API_BASE_URL` in `.env` before building the mobile bundle.

---

## 3. App Icon & Splash Screen Assets

Notes to Card comes pre-packaged with the official **Flipcards** high-resolution master icon located at `assets/icon/icon.png`.

To automatically generate all required Android `mipmap` icon densities and iOS `AppIcon` asset catalogs, run:

```bash
npx @capacitor/assets generate --iconPath assets/icon/icon.png
```

This creates all platform-specific launcher icons seamlessly.

---

## 4. Building & Syncing for Capacitor

The project is configured with `@capacitor/core` and `capacitor.config.ts` (`appId: com.notestocard.app`).

Run the following commands in your terminal:

```bash
# 1. Build the production React web bundle into the dist/ directory
npm run build

# 2. Add native platform folders (Run once per environment)
npm run cap:add:android
npm run cap:add:ios

# 3. Copy web assets and sync plugins to native projects
npm run cap:sync
```

---

## 5. Android Native Build (APK / Google Play AAB)

### Step 1: Open in Android Studio
```bash
npm run cap:open:android
```

### Step 2: Configure Permissions & Network Security
In `android/app/src/main/AndroidManifest.xml`, ensure the following permissions exist inside `<manifest>`:

```xml
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" />
```

If connecting to an HTTP (non-HTTPS) development backend, add `android:usesCleartextTraffic="true"` to `<application>`.

### Step 3: Build & Run
1. In Android Studio, select your physical USB device or virtual emulator.
2. Click **Run** (green play button `Shift + F10`).
3. To generate a signed release build for Google Play Store:
   - Go to **Build** → **Generate Signed Bundle / APK**.
   - Select **Android App Bundle (.aab)**.
   - Create or select your Keystore file, sign the app, and choose **Release**.

---

## 6. iOS Native Build (Xcode / App Store IPA)

### Step 1: Open in Xcode
```bash
npm run cap:open:ios
```

### Step 2: Configure Signing & Team
1. In Xcode, click on the **App** project in the left navigator.
2. Select the **App** target and go to **Signing & Capabilities**.
3. Select your **Team** and choose a unique **Bundle Identifier** if needed (`com.notestocard.app`).

### Step 3: Configure Privacy Descriptions (Camera / Photo Library)
In `ios/App/App/Info.plist`, verify privacy keys are present for document uploads:
```xml
<key>NSPhotoLibraryUsageDescription</key>
<string>Notes to Card requires photo library access to upload lecture notes and study material images.</string>
<key>NSCameraUsageDescription</key>
<string>Notes to Card requires camera access to snap photos of textbook pages and notes.</string>
```

### Step 4: Build & Run
1. Select an iPhone simulator or connected iOS device from the top toolbar.
2. Press **Cmd + R** to build and run.
3. For App Store submission:
   - Select **Any iOS Device (arm64)** as target.
   - Go to **Product** → **Archive**.
   - Follow the Xcode Organizer wizard to distribute to **TestFlight** or the **App Store**.

---

## 7. API & Remote Server Integration

When mobile users click **Generate Cards**, the mobile app makes HTTP requests:

1. **Remote Gemini Server Generation**:
   - Sends the text chunk to `${VITE_API_BASE_URL}/api/generate-cards`.
   - Your Express server handles the request with `GEMINI_API_KEY` securely on the server.

2. **Offline WebLLM Generation**:
   - If WebGPU is supported by the native WebView (Android Chrome WebView or iOS Safari WebGPU), the app loads **Llama-3.2-3B** directly in the browser memory for 100% offline generation.

---

## 8. Troubleshooting & Common Fixes

### Issue: "Network Error" when calling `/api/generate-cards` on mobile
- **Cause**: The mobile app is trying to fetch `http://localhost:3000` instead of your remote server.
- **Fix**: Define `VITE_API_BASE_URL=https://your-api-domain.com` in `.env`, then re-run `npm run cap:sync`.

### Issue: CORS error on native WebView
- **Fix**: In `server.ts`, ensure CORS header middleware is enabled for Express:
  ```ts
  app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept");
    next();
  });
  ```

### Issue: WebLLM / WebGPU is unavailable on older mobile devices
- **Behavior**: Notes to Card automatically detects WebGPU support. If unavailable, it seamlessly falls back to the server-side Gemini API engine.

### Quick Command Cheat-Sheet
| Action | Command |
| --- | --- |
| Rebuild & Sync Mobile Assets | `npm run cap:sync` |
| Open Android Studio | `npm run cap:open:android` |
| Open Xcode | `npm run cap:open:ios` |
| Generate App Icons | `npx @capacitor/assets generate --iconPath assets/icon/icon.png` |

---

*Made with ❤️ for students using React, Capacitor & Gemini AI.*
