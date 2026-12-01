import "server-only";
import { z } from "zod";

// Validated view of the env vars the server cannot run without. Parsed
// lazily on first use (not at module load) so `next build` doesn't fail on
// machines/CI that don't have production secrets — the error surfaces on the
// first request that actually needs them, with every missing var named.
const serverEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
});

type ServerEnv = z.infer<typeof serverEnvSchema>;
let cached: ServerEnv | null = null;

export function serverEnv(): ServerEnv {
  if (!cached) {
    const parsed = serverEnvSchema.safeParse(process.env);
    if (!parsed.success) {
      const missing = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
      throw new Error(`Missing or invalid required environment variables: ${missing}`);
    }
    cached = parsed.data;
  }
  return cached;
}
