import test from "node:test";
import assert from "node:assert/strict";
import { databaseConfig, isolatedTest, liveProviderEnabled } from "../lib/runtime-scope.ts";
const base={NEXT_PUBLIC_SUPABASE_URL:"production-db",SUPABASE_SERVICE_ROLE_KEY:"production-key",WVA_TEST_SUPABASE_URL:"test-db",WVA_TEST_SUPABASE_SECRET_KEY:"test-key",ALLOW_LIVE_EMAIL:"true",ALLOW_LIVE_CRM:"true",ALLOW_LIVE_ZOOM:"true",ALLOW_LIVE_PAYMENTS:"true"};
test("preview always isolates database access and live integrations",()=>{const env={...base,VERCEL_ENV:"preview"};assert.deepEqual(databaseConfig(env),{url:"test-db",key:"test-key"});for(const flag of ["ALLOW_LIVE_EMAIL","ALLOW_LIVE_CRM","ALLOW_LIVE_ZOOM","ALLOW_LIVE_PAYMENTS"])assert.equal(liveProviderEnabled(flag,env),false);});
test("preview never falls back to production database if test secrets are missing",()=>{assert.deepEqual(databaseConfig({VERCEL_ENV:"preview",NEXT_PUBLIC_SUPABASE_URL:"production-db",SUPABASE_SERVICE_ROLE_KEY:"production-key"}),{url:undefined,key:undefined});});
test("production ignores test configuration",()=>{const env={...base,VERCEL_ENV:"production",WVA_TEST_MODE:"true"};assert.equal(isolatedTest(env),false);assert.deepEqual(databaseConfig(env),{url:"production-db",key:"production-key"});});
