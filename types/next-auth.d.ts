import type { DefaultSession } from "next-auth"
import type { AccountProvider } from "@/lib/auth/customers"

declare module "next-auth" {
  interface Session {
    user: {
      provider?: AccountProvider
    } & DefaultSession["user"]
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    provider?: AccountProvider
  }
}
