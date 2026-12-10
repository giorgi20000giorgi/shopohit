import { connection } from "next/server"
import NextAuth from "next-auth"
import { accessBlocked, saveCustomer, socialCustomerId, type AccountProvider } from "@/lib/auth/customers"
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
      async signIn({ user, account, profile }) {
        if (account?.provider === "google" && profile && "email_verified" in profile && profile.email_verified !== true) {
          return false
        }
        const id = account ? socialCustomerId(account.provider, account.providerAccountId) : ""
        if (await accessBlocked({ id, email: user.email ?? "" })) return "/account?error=Blocked"
        return true
      },
      async jwt({ token, account, user }) {
        const provider = account?.provider === "credentials" ? "email" : accountProvider(account?.provider)
        if (provider) token.provider = provider
        if (user?.id && provider) token.customerId = provider === "email" ? user.id : `${provider}:${user.id}`
        if (!token.customerId && token.provider && token.sub) {
          token.customerId = token.provider === "email" ? token.sub : `${token.provider}:${token.sub}`
        }
        if (user?.name && user.name !== user.email) token.name = user.name
        const customerId = typeof token.customerId === "string" ? token.customerId : ""
        const email = typeof token.email === "string" ? token.email : ""
        if (customerId || email) token.blocked = await accessBlocked({ id: customerId, email })
        return token
      },
      async session({ session, token }) {
        if (token.blocked) {
          session.blocked = true
          session.user.name = ""
          session.user.email = ""
          session.user.image = ""
          return session
        }
        const provider = accountProvider(typeof token.provider === "string" ? token.provider : undefined)
        if (session.user && provider) session.user.provider = provider
        if (typeof token.customerId === "string") session.customerId = token.customerId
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
