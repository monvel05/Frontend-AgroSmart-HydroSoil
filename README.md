# AgroSmart-HydroSoil — Frontend (Web & Android)

Standalone web and mobile client for **AgroSmart Hydro-Soil**, built with **Ionic 9** (`9.0.10`), **Angular 22** (`22.2.3` standalone components), and **Capacitor 8** (`8.6.0`, Android package `com.utc.agrosmart.hydrosoil`).

It provides a bilingual (**Spanish / English**) and dual-theme (**Light / Dark**) interface for real-time soil (`rodado`) and hydroponic (`hidroponico`) telemetry, manual and AI-driven irrigation scheduling, NLP pest log analysis, multi-circuit ESP32 hardware security with dynamic `.ino` firmware viewing, Conpot/Dozzle ICS/SCADA honeypot monitoring, and a built-in **Offline Demo Mode** when the backend is stopped.

> **Companion Repository:** Requires [`Backend-AgroSmart-HydroSoil`](https://github.com/monvel05/Backend-AgroSmart-HydroSoil.git) (FastAPI on port `8000`) for live persistence, AI `.joblib` inference, and ESP32 IoT integration.

---

## Tech Stack & Versions

| Component | Version | Notes |
|---|---|---|
| **Angular** | `22.2.3` (`@angular/cli` `22.2.4`) | Standalone components, functional `authGuard` & `authInterceptor` |
| **Ionic** | `^9.0.0` (`9.0.10`) | `@ionic/angular`, `@ionic/angular-toolkit ^13.0.0`, `ionicons ^8.1.0` |
| **Capacitor** | `8.6.0` | `@capacitor/android ^8.6.2`, `app`, `haptics`, `keyboard`, `status-bar` |
| **Language / Rx** | TypeScript `~6.0.0`, RxJS `~7.8.0` | Strict compilation (`tsconfig.app.json`) |
| **Testing** | Vitest `^5.1.0` (`jsdom`), Playwright `^1.64.1` | Unit tests via `@angular/build:unit-test`; E2E via Playwright |
| **Linting / Format** | ESLint `^10.10.0`, `angular-eslint 22.6.0`, Prettier `^3.9.10` | `@ionic/eslint-config` & `@ionic/prettier-config` |
| **Android Native** | `minSdk 24` (Android 7.0), `compileSdk`/`targetSdk 36` | AGP `8.13.0`, Gradle `8.14.3`, **JDK 21** required |

---

## Prerequisites

### Web Development
- **Node.js `22–26+`** (24 LTS or newer recommended; `package.json` specifies `@types/node: ^24.0.0`)
- **`npm`** (run Angular/Ionic/Capacitor CLIs via `npx` or `npm` scripts—no global install required)

### Android Build / Mobile (Optional)
- **JDK 21** (`JAVA_HOME` set to JDK 21; required by `sourceCompatibility JavaVersion.VERSION_21` in [android/app/capacitor.build.gradle](android/app/capacitor.build.gradle))
- **Android Studio** with **Android SDK Platform 36** (`minSdkVersion 24`)
- **Android Emulator** or a **physical Android device** (with USB debugging or on the same Wi-Fi LAN as the backend PC)

---

## Installation & Critical Environment Setup

### 1. Clone and install dependencies

```bash
git clone https://github.com/monvel05/Frontend-AgroSmart-HydroSoil.git
cd Frontend-AgroSmart-HydroSoil
npm ci
```

*(You may use `npm install` if you prefer, though `npm ci` uses [package-lock.json](package-lock.json) deterministically.)*

### 2. Create `src/environments/` from Templates (Required!)

> **Important:** As explained in [`.env.example`](.env.example), Angular/Ionic does **not** load runtime `.env` files. Instead, it compiles `src/environments/environment.ts` (dev) and `src/environments/environment.prod.ts` (production/Capacitor) at build time. Because `src/environments/` is gitignored in [`.gitignore`](.gitignore), **a fresh clone will fail to build or serve until you copy the templates**:

**Windows (PowerShell):**

```powershell
New-Item -ItemType Directory -Force -Path src\environments | Out-Null
Copy-Item environments.template\environment.example.ts src\environments\environment.ts
Copy-Item environments.template\environment.prod.example.ts src\environments\environment.prod.ts
```

**macOS / Linux / Git Bash:**

```bash
mkdir -p src/environments
cp environments.template/environment.example.ts src/environments/environment.ts
cp environments.template/environment.prod.example.ts src/environments/environment.prod.ts
```

Template sources:
- [environments.template/environment.example.ts](environments.template/environment.example.ts) (`production: false`)
- [environments.template/environment.prod.example.ts](environments.template/environment.prod.example.ts) (`production: true`)

### 3. Configure `apiUrl` per Target

Keep the `/api` suffix and **no trailing slash**:

| Target | File Used | `apiUrl` Value | Notes |
|---|---|---|---|
| **Web browser (`npm start`)** | `src/environments/environment.ts` | `http://localhost:8000/api` | Default in `environment.example.ts` |
| **Android Emulator** | `src/environments/environment.prod.ts` | `http://10.0.2.2:8000/api` | `10.0.2.2` maps to host PC `localhost` |
| **Physical Android device (LAN)** | `src/environments/environment.prod.ts` | `http://<YOUR_PC_LAN_IP>:8000/api` | Start backend with `--host 0.0.0.0 --port 8000` and allow TCP `8000` in firewall |

> **Cleartext HTTP Support:** Local/LAN `http://` requests from Android WebView are already enabled in [capacitor.config.ts](capacitor.config.ts) (`androidScheme: 'http'`, `cleartext: true`) and [android/app/src/main/AndroidManifest.xml](android/app/src/main/AndroidManifest.xml) (`android:usesCleartextTraffic="true"`).

---

## Running the Web Dev Server & Demo Accounts

Start the Angular development server (`http://localhost:4200`):

```bash
npm start
```

### Demo Accounts & Registration

The login screen ([src/app/login/login.page.html](src/app/login/login.page.html)) offers both pre-filled credentials / 1-click quick-login buttons and a **Register** tab (requires `nombre`, `email`, `rol`, and `password` >= 6 characters):

| Role / Button | Email | Password | `agricultor_id` | Notes |
|---|---|---|---|---|
| **Admin IA** (pre-filled default) | `admin@agrosmart.mx` | `admin123` | `AGR-UTC-01` | `Ing. Monserrat Valdivia`; includes seeded Conpot/Dozzle honeypot config & events |
| **Field Operator (`Campo`)** | `campo@agrosmart.mx` | `campo123` | `AGR-UTC-02` | `Carlos Mendoza`; seeded with `ESP32-CIRCUITO-03` in `"Alerta Seguridad"` |

### Built-in Offline Demo Mode

If the FastAPI backend is unreachable (`HTTP status === 0`), [AgroSmartService](src/app/services/agrosmart.service.ts) activates **Offline Demo Mode**:
- **Supported offline:** Demo login (`jwt_local_demo` token), dashboard view, manual/AI routine creation, routine status changes, reading simulation, local lexical NLP preview/log creation, circuit add/valve/token-rotate/intruder simulation, and `.ino` preview. Note: calling `restaurarSeed()` offline returns a simulated local confirmation message without resetting the in-memory `fallback*` arrays.
- **Requires live FastAPI backend:** Account registration (`/auth/register`), full database seed reset (`POST /api/seed`), `DELETE` endpoints (routines, logs, circuits), `PUT /circuitos/{id}`, and Honeypot config/ingestion mutations.

---

## Scripts: Build, Unit Tests, E2E & Lint

All 13 scripts defined in [package.json](package.json):

| Script | Command | Underlying Command | Current Verified Status & Notes |
|---|---|---|---|
| `npm run ng` | `ng` | Direct Angular CLI pass-through (`npm run ng -- <args>`) | Use to invoke arbitrary `ng` subcommands |
| `npm start` | `ng serve` | Dev server on `http://localhost:4200` (`environment.ts`) | Ready once `src/environments/environment.ts` exists |
| `npm run build` | `ng build` | Production build to `www/` (`environment.prod.ts`) | Passes; see **`20kb` / `30kb` style budget** note below |
| `npm run watch` | `ng build --watch --configuration development` | Incremental dev build | — |
| `npm run test:unit` | `ng test --no-watch` | Vitest (`vitest.config.mts`) | **Passes (`2/2` specs)** |
| `npm run test:unit:watch` | `ng test --watch` | Vitest watch mode | — |
| `npm run test:e2e` | `playwright test` | Playwright (`playwright.config.ts`, `Pixel 7`) | **Caveat:** `e2e/app.spec.ts` still checks starter `#container` text (`Ready to create an app?`) |
| `npm run test` | `npm run test:unit && npm run test:e2e` | Runs unit then E2E tests | E2E fails until `e2e/app.spec.ts` is updated |
| `npm run lint` | `eslint` + `typecheck:e2e` + `prettier --check` | Combined lint & format check | **Caveat:** Reports pre-existing ESLint (`src/`) & Prettier issues; `typecheck:e2e` passes (`0`) |
| `npm run lint:fix` | `ng lint --fix` + `prettier --write` | Auto-fixes lint & formatting | Modifies `src/` files |
| `npm run eslint` | `ng lint --max-warnings 0` | ESLint (`eslint.config.js`) | Pre-existing errors in unmodified `src/` |
| `npm run prettier` | `prettier "**/*.{ts,html}"` | Prettier formatting | Pre-existing formatting diffs in 5 `src/` files |
| `npm run typecheck:e2e` | `tsc -p tsconfig.e2e.json` | Type-checks Playwright tests | **Passes (exit `0`)** |

> **Style Budget Note ([angular.json](angular.json)):** Production builds enforce `anyComponentStyle` budgets of `20kb` warning / `30kb` error. [src/app/home/home.page.scss](src/app/home/home.page.scss) is ~`29.5 KB` (`29,541` bytes raw source; currently `23.11 kB` compiled CSS, which already triggers the `20kb` warning), so avoid adding large inline CSS blocks to `home.page.scss` without raising the budget or splitting styles.

---

## Building & Running on Android (Capacitor)

### 1. Set `apiUrl` for Android

Edit `src/environments/environment.prod.ts` to point to `http://10.0.2.2:8000/api` (Android Emulator) or `http://<YOUR_PC_LAN_IP>:8000/api` (physical device).

### 2. Build web assets & sync Capacitor

```bash
npm run build
npx cap sync android
```

This compiles the production Angular bundle into `www/` and copies it into `android/app/src/main/assets/public/`, syncing `@capacitor/app`, `@capacitor/haptics`, `@capacitor/keyboard`, and `@capacitor/status-bar`.

### 3. Configure Android SDK & JDK 21

- **Android Studio (GUI):** Run `npx cap open android` (or open the `android/` folder directly in Android Studio). Android Studio automatically generates `android/local.properties`, uses Gradle `8.14.3` / AGP `8.13.0`, and lets you run on an emulator or USB device.
- **Gradle CLI:**
  1. Ensure `JAVA_HOME` points to **JDK 21**.
  2. Create `android/local.properties` (gitignored) pointing to your Android SDK:
     - **Windows:** `sdk.dir=C:\\Users\\<YOUR_USER>\\AppData\\Local\\Android\\Sdk`
     - **macOS:** `sdk.dir=/Users/<YOUR_USER>/Library/Android/sdk`
     - **Linux:** `sdk.dir=/home/<YOUR_USER>/Android/Sdk`
  3. Build the debug APK from inside `android/` (or pass `-p android` from the repository root—running `gradlew` directly from the repo root without `-p android` fails because `settings.gradle` lives in `android/`):

     **Windows (PowerShell):**
     ```powershell
     cd android
     .\gradlew.bat assembleDebug
     cd ..
     # Or directly from the repository root:
     .\android\gradlew.bat -p android assembleDebug
     ```
     **macOS / Linux:**
     ```bash
     cd android && ./gradlew assembleDebug && cd ..
     # Or directly from the repository root:
     ./android/gradlew -p android assembleDebug
     ```

  Output APK path: `android/app/build/outputs/apk/debug/app-debug.apk`.

*(Note: `google-services.json` in [android/app/build.gradle](android/app/build.gradle) is optional and only applied if present for Firebase push notifications.)*

---

## App Features & Backend Integration

### Routing, Auth & Storage Keys
- **Routes ([src/app/app.routes.ts](src/app/app.routes.ts)):** `/login` (`LoginPage`) and `/home` (`HomePage`, protected by [authGuard](src/app/guards/auth.guard.ts)). [authInterceptor](src/app/interceptors/auth.interceptor.ts) attaches `Authorization: Bearer <token>` automatically.
- **`localStorage` Keys:** `agrosmart_token`, `agrosmart_user`, `agrosmart_theme` (`'light'` | `'dark'`), `agrosmart_lang` (`'es'` | `'en'`).

### `HomePage` Views & Behavior ([src/app/home/home.page.ts](src/app/home/home.page.ts))
- **Auto-Polling:** Refreshes `GET /api/dashboard` every **8 seconds** (`8000 ms`). `HomePage` includes an `err?.status === 401` logout guard to redirect to `/login`, **however** `AgroSmartService.getDashboard()` ([src/app/services/agrosmart.service.ts](src/app/services/agrosmart.service.ts)) currently catches all HTTP errors (including `401`) into Offline Demo Mode fallback rather than rethrowing to `HomePage`.
- **ESP32 Online Heartbeat Threshold:** A circuit is treated as online (`esp32EnLinea`) only when `ultimo_heartbeat_iot` is newer than **35 seconds** (`< 35 * 1000 ms`). Valve Open/Close buttons are disabled when no recent heartbeat is detected.
- **4 Primary Views:**
  1. **Dashboard (`dashboard`):** KPI cards, live soil/hydroponic telemetry gauges, quick valve controls, sensor simulator, and recent readings table.
  2. **Irrigation (`riegos`):** Manual irrigation + A/B fertigation form, Model 2 AI irrigation optimizer, and routine lifecycle management (`Programado` -> `En Curso` -> `Completado` / `Cancelado`).
  3. **Field Logs (`bitacoras`):** Spanish field observation editor with 3 quick-sample chips, live keystroke Model 1 NLP preview, urgency/category badges, and persisted logs.
  4. **Circuits & Security (`circuitos`):** Add/edit ESP32 circuits with 7 GPIO-mapped peripherals (`GPIO 34, 35, 32, 4, 33, 27, 26`), `.ino` Arduino code viewer & clipboard copy, `X-Device-Token` rotation, intrusion simulation, and **Conpot + Dozzle Honeypot** panel.
- **Sidebar & Mobile Header Controls:** Light/dark theme toggle and ES/EN language toggle live in the desktop left sidebar (`.pref-bar`) and mobile header (`.mobile-header`, `<= 1024px`). **Restore Demo Data (Seed)** (`.btn-seed`, visible for `admin@agrosmart.mx` and `campo@agrosmart.mx`) lives in the **desktop left sidebar** (`.sidebar-status`, hidden on `<= 1024px` mobile viewports; use `POST /api/seed` as the API alternative).
- **Top Bar Controls (`.topbar`):** Circuit & crop system (`todos` / `rodado` / `hidroponico`) filters, `↻ Refresh ESP32`, and the 5-topic `? Help` modal (also accessible from the mobile header).

### `AgroSmartService` Endpoints Summary

| Feature Group | Method & Path (relative to `apiUrl`) |
|---|---|
| **Auth** | `POST /auth/login`, `POST /auth/register` |
| **Dashboard & Seed** | `GET /dashboard`, `POST /seed` |
| **Telemetry** | `POST /lecturas/simular` |
| **Irrigation Routines** | `POST /rutinas/manual`, `POST /rutinas/optimizar-ia`, `PATCH /rutinas/{id}/estado`, `DELETE /rutinas/{id}` |
| **Pest NLP Logs** | `POST /ia/analizar-texto`, `POST /bitacoras`, `DELETE /bitacoras/{id}` |
| **ESP32 Circuits & `.ino`** | `POST /circuitos`, `PUT /circuitos/{id}`, `DELETE /circuitos/{id}`, `POST /circuitos/{id}/valvula`, `POST /circuitos/{id}/rotar-token`, `POST /circuitos/{id}/simular-intruso`, `GET /circuitos/{id}/codigo-ino` |
| **Honeypot** | `GET /honeypot/eventos`, `POST /honeypot/config`, `DELETE /honeypot/config`, `POST /honeypot/ingestar` |

---

## Project Structure

```text
Frontend-AgroSmart-HydroSoil/
├── android/                           # Capacitor Android project (minSdk 24, targetSdk 36, JDK 21)
├── e2e/
│   └── app.spec.ts                    # Playwright E2E spec (starter test, see caveats)
├── environments.template/
│   ├── environment.example.ts         # Dev template -> copy to src/environments/environment.ts
│   └── environment.prod.example.ts    # Prod template -> copy to src/environments/environment.prod.ts
├── src/
│   ├── app/
│   │   ├── guards/auth.guard.ts
│   │   ├── home/                      # 4-view dashboard, irrigation, NLP logs, ESP32 & honeypot
│   │   ├── interceptors/auth.interceptor.ts
│   │   ├── login/                     # Auth + registration + 1-click demo buttons
│   │   ├── models/agrosmart.models.ts
│   │   ├── services/agrosmart.service.ts
│   │   ├── services/ui-preferences.service.ts
│   │   ├── app.component.*
│   │   └── app.routes.ts
│   ├── environments/                  # Gitignored; created locally from environments.template/
│   └── theme/variables.scss
├── .env.example                       # Explains Angular environment file workflow
├── angular.json
├── capacitor.config.ts
├── eslint.config.js
├── ionic.config.json
├── package.json
├── playwright.config.ts
└── vitest.config.mts
```

---

## Troubleshooting

### 1. Build/Serve Error: `Could not resolve "src/environments/environment"`
- **Cause:** `src/environments/` is gitignored and has not been created yet after cloning.
- **Fix:** Copy `environments.template/environment.example.ts` and `environments.template/environment.prod.example.ts` into `src/environments/` using the commands in [Installation & Critical Environment Setup](#2-create-srcenvironments-from-templates-required).

### 2. Android `ERR_CONNECTION_REFUSED` or Network Error Against Local Backend
- **Cause:** `environment.prod.ts` still points to `localhost` or `YOUR_PC_LAN_IP`, backend isn't listening on `0.0.0.0`, or firewall blocks port `8000`.
- **Fix:**
  - On **Android Emulator**, set `apiUrl` to `http://10.0.2.2:8000/api`.
  - On a **physical device**, set `apiUrl` to `http://<YOUR_PC_LAN_IP>:8000/api`, start FastAPI with `--host 0.0.0.0 --port 8000`, and allow TCP port `8000` in your firewall.
  - Re-run `npm run build` and `npx cap sync android` after editing `environment.prod.ts`.

### 3. Gradle Build Fails with Java Version or `SDK location not found`
- **Cause:** `JAVA_HOME` is not JDK 21 (e.g. JDK 17) or `android/local.properties` is missing `sdk.dir`.
- **Fix:** Set `JAVA_HOME` to a JDK 21 installation and either open `android/` in Android Studio once or create `android/local.properties` with `sdk.dir=<path-to-Android-Sdk>`.

### 4. `npm run build` Fails on `anyComponentStyle` (`30kb` Budget)
- **Cause:** `src/app/home/home.page.scss` is already ~`29.5 KB`, near the `30kb` error limit in `angular.json`.
- **Fix:** Keep new global styles in `src/global.scss` / `src/theme/variables.scss` or split large component styles before extending `home.page.scss`.

### 5. ESP32 Valve Open/Close Buttons Are Disabled
- **Cause:** The UI enforces a **35-second** IoT heartbeat check (`ultimo_heartbeat_iot`). If the physical ESP32 hasn't sent telemetry/command polling within 35 seconds, valve controls are locked for safety.
- **Fix:** Verify the ESP32 is powered, connected to Wi-Fi, reaching `/api/iot/telemetria` or `/api/iot/comando/{id}`, and not locked in `"Alerta Seguridad"`.
