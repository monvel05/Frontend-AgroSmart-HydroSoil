// Copy this file to `src/environments/environment.ts` for local development (`npm start` / `ng serve`).
// Must match the `environment` object consumed in `src/app/services/agrosmart.service.ts`.
export const environment = {
  production: false,
  // Local FastAPI backend base URL (keep `/api` suffix, no trailing slash).
  // If testing from an Android Emulator in dev mode, use `http://10.0.2.2:8000/api`.
  apiUrl: 'http://localhost:8000/api',
};
