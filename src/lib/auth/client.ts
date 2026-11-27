import { createAuthClient } from "better-auth/react";

// Client Components import this file. Do not use `useSession`: it calls
// /get-session, which is disabled.
export const authClient = createAuthClient();
