import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { runableManagedAuth } from '@runablehq/managed-auth/server';
import { db } from './database';
import ports from '../../../../.runable/ports.json';

const url = process.env.WEBSITE_URL;
if (!url || !process.env.BETTER_AUTH_SECRET) throw new Error('Auth environment is incomplete');
// The Runable preview proxy rewrites Origin to the sandbox's exact host.
const developmentOrigins = process.env.NODE_ENV === 'production' ? [] : [
  `http://localhost:${ports.website}`, `http://127.0.0.1:${ports.website}`,
  ...(/^[a-z0-9]+$/.test(process.env.E2B_SANDBOX_ID ?? '') ? [`https://${ports.website}-${process.env.E2B_SANDBOX_ID}.e2b.app`] : []),
];
export const auth = betterAuth({
  basePath: '/api/auth',
  baseURL: url,
  database: drizzleAdapter(db, { provider: 'sqlite' }),
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: [new URL(url).origin, ...developmentOrigins],
  emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 12, maxPasswordLength: 128 },
  user: { additionalFields: { role: {type:'string', defaultValue:'user', input:false} } },
  rateLimit: {enabled:true,window:60,max:50,customRules:{'/sign-in/email':{window:60,max:8},'/change-password':{window:60,max:8}}},
  plugins: [...runableManagedAuth({applicationId:process.env.APPLICATION_ID!,issuer:process.env.VITE_RUNABLE_AUTH_ISSUER!})],
});
