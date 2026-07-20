/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_FLOGGY_SERVER_URL: string;
  readonly VITE_FLOGGY_SECRET_KEY: string;
  readonly VITE_FLOGGY_APP_ID: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
