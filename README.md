# LifeSync

LifeSync is a browser-based personal performance workspace built with React, TypeScript, and Vite.

## Development and verification

```sh
npm ci
npm run dev
npm test
npm run lint
npm run build
npm run preview
```

The production build is emitted to `dist/`. The app requires the LifeSync API for authentication and user data; it does not provide a demo/offline account.

## API configuration and deployment

The frontend calls same-origin `/api` routes by default. For a separate API host, set `VITE_API_BASE_URL` to the backend **origin** (for example `https://api.example.com`, without a trailing `/api`). The client then calls that origin's `/api/*` routes and sends the signed-in token as `Authorization: Bearer <token>`. Tokens are held in `sessionStorage`, never logged, cleared on sign-out or HTTP 401, and attached only to the configured API origin; authenticated fetches reject redirects.

Cross-origin deployments must configure backend CORS for the exact frontend origin, allow the `Authorization` and `Content-Type` headers, and handle preflight `OPTIONS` requests for the used methods. Serve the frontend over HTTPS in production. Configure the hosting platform to route `/api/*` to the backend. `vercel.json` intentionally has no catch-all SPA rewrite, so an unconfigured API path cannot be rewritten by this repository's Vercel configuration to `index.html`. This client uses in-memory tab navigation rather than URL routes.

### Browser API surfaces used

- Authentication: `POST /api/auth/register` (`{email,password,name?}`) and `/api/auth/login` (`{email,password}`), returning `{token,user:{id,email,name,role}}`; role is `athlete` or `coach`.
- Athlete/coach connections: athletes use `GET /api/connections/directory` (`{id,name}[]`), `GET /api/connections/me`, and `POST /api/connections/requests` (`{coachId}`); coaches review requests with `PATCH /api/connections/:id` (`{status:'accepted'|'rejected'}`); either party can `DELETE /api/connections/:id` to cancel an own pending request or disconnect an accepted pair. Auth users include role `athlete|coach`; coach accounts require trusted backend provisioning. Messaging, qualifications, specialties, and availability are not exposed by the current frontend contract. Only accepted connection DTOs are used to show counterpart contact details.
- Zumba: authenticated video library (`GET /api/zumba/videos`) backed by a configured YouTube playlist. Only embeddable videos are returned; the official embedded player provides playback, seek, volume, and fullscreen controls.
- Nutrition: `GET /api/nutrition/foods/search?q=`, `GET /api/nutrition/daily?date=YYYY-MM-DD`, `GET /api/nutrition/history`, `GET/PUT /api/nutrition/goals`, `POST /api/nutrition/meals`, and `PATCH/DELETE /api/nutrition/meals/:id`. Meal type is persisted as `breakfast`, `lunch`, `dinner`, or `snack`; per-serving USDA macros are multiplied by serving count for displayed totals.
- Existing execution, workout, finance, and biomarker telemetry routes.

The frontend treats non-2xx responses as failures and surfaces API error codes/messages. It does not synthesize successful writes when the service is unavailable.

## Install as a browser app

LifeSync is a Progressive Web App, not an Android APK/AAB or native application. The production build includes a web app manifest, icon, install prompt where supported, and a service worker that precaches the app shell and hashed build assets on installation. The service worker does not cache API responses or queue writes, so user data and mutations need a working backend connection.

Install requires a secure context (HTTPS; localhost is suitable for development) and browser support. Chromium browsers can show an in-app install action when the browser emits its install prompt. On browsers that do not expose that prompt (including some Safari versions), use the browser's Share or menu action and choose **Add to Home Screen**. A fresh installation opens the regular sign-in/register screen; install does not bundle credentials or pre-seed an account. Sign-in state is scoped to the browser tab session.

## Local yoga pose coach

Yoga landmarks are inferred locally in the browser using `@mediapipe/tasks-vision`; webcam frames are not sent to the API. The browser downloads the MediaPipe WASM runtime and official Pose Landmarker model from their configured public URLs when the coach starts. Initial model use therefore requires network access. The offline service worker does not cache those model assets, and camera access requires HTTPS or localhost plus user permission. Choose the front or rear camera before starting; only the front-camera preview and skeleton overlay are mirrored, while MediaPipe left/right landmark identities remain unchanged for feedback. Model setup tries the GPU delegate first and retries with CPU if GPU setup fails. An inference failure is shown and stops the camera.

Only Tadasana (Mountain) and Virabhadrasana II (Warrior II) are evaluated; other positions are reported as unsupported rather than guessed. Each has an original local SVG reference illustration, instructions, target alignment and common-mistake notes. Joint angles and relative geometry use aspect-corrected landmark coordinates. Criteria include knee angles, arm extension/height, feet-to-hip width ratio and shoulder-to-pelvis alignment. Missing/cropped landmarks, low visibility, an out-of-frame/too-distant user and multiple people block classification. Corrections are prioritized one at a time. A target match must remain stable for 1.2 seconds before the UI confirms it. The live panel shows progress, confidence, skeleton overlay and measured inference latency/FPS. These criteria are approximate 2D visual cues, not a medical assessment; real-world suitability requires camera/device testing.
