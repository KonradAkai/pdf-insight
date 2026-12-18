interface ImportMetaEnv {
  /** Address of the Worker, see .env.example. */
  readonly VITE_API_URL: string;
  /** Commit of the built page, set in vite.config.ts. */
  readonly VITE_APP_VERSION: string;
}
