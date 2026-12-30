/** Keep preview and explicitly isolated local runs away from the production database. */
export function isolatedTest(env: NodeJS.ProcessEnv = process.env) {
  return env.VERCEL_ENV === "preview" || (env.VERCEL_ENV !== "production" && env.WVA_TEST_MODE === "true");
}

export function databaseConfig(env: NodeJS.ProcessEnv = process.env) {
  if (isolatedTest(env)) {
    return { url: env.WVA_TEST_SUPABASE_URL, key: env.WVA_TEST_SUPABASE_SECRET_KEY };
  }
  return {
    url: env.NEXT_PUBLIC_SUPABASE_URL || env.SUPABASE_URL,
    key: env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SECRET_KEY,
  };
}

export function liveProviderEnabled(flag: string, env: NodeJS.ProcessEnv = process.env) {
  return !isolatedTest(env) && env[flag] === "true";
}
