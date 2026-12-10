import type { DefaultSession } from "next-auth"
import type { SocialProvider } from "@/lib/auth/customers"

declare module "next-auth" {
  interface Session {
    user: {
      provider?: SocialProvider
    } & DefaultSession["user"]
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    provider?: SocialProvider
  }
}
