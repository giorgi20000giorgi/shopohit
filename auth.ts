import { connection } from "next/server"
import NextAuth from "next-auth"
import { saveCustomer, type AccountProvider } from "@/lib/auth/customers"
import { authProviders } from "@/lib/auth/providers"

function accountProvider(value: string | undefined): AccountProvider | undefined {
  if (value === "google" || value === "facebook" || value === "apple" || value === "email") return value
  return undefined
}

export const { handlers, auth, signIn, signOut } = NextAuth(async () => {
  await connection()
  return {
    trustHost: true,
    secret: process.env.AUTH_SECRET,
    session: { strategy: "jwt" },
    pages: {
      signIn: "/account",
      error: "/account",
    },
    providers: authProviders(),
    callbacks: {
      async signIn({ account, profile }) {
        if (account?.provider !== "google" || !profile || !("email_verified" in profile)) return true
        return profile.email_verified === true
      },
      async jwt({ token, account, user }) {
        const provider = account?.provider === "credentials" ? "email" : accountProvider(account?.provider)
        if (provider) token.provider = provider
        if (user?.name && user.name !== user.email) token.name = user.name
        return token
      },
      async session({ session, token }) {
        const provider = accountProvider(typeof token.provider === "string" ? token.provider : undefined)
        if (session.user && provider) session.user.provider = provider
        return session
      },
    },
    events: {
      async signIn({ user, account }) {
        if (!account) return
        try {
          await saveCustomer({
            provider: account.provider,
            providerAccountId: account.providerAccountId,
            email: user.email ?? "",
            name: user.name && user.name !== user.email ? user.name : "",
            image: user.image ?? "",
          })
        } catch {
          console.error("customer save failed")
        }
      },
    },
  }
})
