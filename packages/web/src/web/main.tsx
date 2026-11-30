import { authClient } from './lib/auth';
try { await authClient.managedAuth.handleRedirect(); } catch { /* Auth page remains available for email login. */ }
await import('./__main');
