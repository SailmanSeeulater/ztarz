import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/db";
import { account, session, user, verification } from "@/db/schema";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { user, session, account, verification },
  }),
  emailAndPassword: {
    enabled: true,
    // Invite-only: accounts are made by the sign-up Server Action (with a valid invite) or by
    // `pnpm owner:create`, never by Better Auth's public sign-up endpoint.
    disableSignUp: true,
    minPasswordLength: 10,
    revokeSessionsOnPasswordReset: true,
  },
  // nginx overwrites X-Real-IP, so Better Auth's own rate limiting sees each visitor's address.
  advanced: { ipAddress: { ipAddressHeaders: ["x-real-ip"] } },
  telemetry: { enabled: false },
  plugins: [nextCookies()], // must stay last: sets cookies from Server Actions
});
