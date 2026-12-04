import path from "node:path";

/** Where JSON files live when there is no DATABASE_URL (local development). */
export const dataDir = () =>
  process.env.LEADLOOP_DATA_DIR || (process.env.VERCEL ? "/tmp/leadloop" : path.join(process.cwd(), ".data"));
