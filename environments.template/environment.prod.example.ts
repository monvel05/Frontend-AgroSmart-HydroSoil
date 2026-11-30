// Copy this file to `src/environments/environment.prod.ts` for production / Capacitor Android builds (`npm run build`).
// Angular swaps `src/environments/environment.ts` -> `src/environments/environment.prod.ts` via `angular.json`.
export const environment = {
  production: true,
  // Replace YOUR_PC_LAN_IP with your backend host's LAN IPv4 address for physical Android devices (e.g. 192.168.1.50),
  // use `http://10.0.2.2:8000/api` for Android Studio Emulator, or your deployed HTTPS `/api` URL in production.
  // Keep `/api` suffix and NO trailing slash.
  apiUrl: 'http://YOUR_PC_LAN_IP:8000/api',
};
