import type { DefaultSession } from "next-auth"
import type { AccountProvider } from "@/lib/auth/customers"

declare module "next-auth" {
  interface Session {
    blocked?: boolean
    customerId?: string
    user: {
      provider?: AccountProvider
    } & DefaultSession["user"]
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    provider?: AccountProvider
    customerId?: string
    blocked?: boolean
  }
}
