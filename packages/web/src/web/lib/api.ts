import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import { authClient,emailToken } from './auth';
import type { AppRouterClient } from "../../api";

const link = new RPCLink({
  url: `${window.location.origin}/api/rpc`,
  headers: () => { const token = authClient.managedAuth.getToken() || emailToken(); return token ? { Authorization: `Bearer ${token}` } : {}; },
});

/** Direct typed client: await client.ping() */
export const client: AppRouterClient = createORPCClient(link);

/** TanStack Query helpers: useQuery(orpc.ping.queryOptions()) */
export const orpc = createTanstackQueryUtils(client);
