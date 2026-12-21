// Side-effect import: must be the FIRST import of a script that loads lib/env.ts (imports run before any code).
// Never overrides variables that are already set (so DATABASE_URL=… on the command line wins).
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });
