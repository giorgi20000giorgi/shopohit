import Apple from "next-auth/providers/apple"
import Facebook from "next-auth/providers/facebook"
import Google from "next-auth/providers/google"
import { appleClientSecret, appleReady } from "@/lib/auth/apple-secret"
import type { SocialProvider } from "@/lib/auth/customers"

function pair(idName: string, secretName: string) {
  const id = process.env[idName]?.trim() ?? ""
  const secret = process.env[secretName]?.trim() ?? ""
  return id && secret ? { id, secret } : null
}

export function enabledSocialProviders(): Record<SocialProvider, boolean> {
  return {
    google: pair("AUTH_GOOGLE_ID", "AUTH_GOOGLE_SECRET") !== null,
    facebook: pair("AUTH_FACEBOOK_ID", "AUTH_FACEBOOK_SECRET") !== null,
    apple: appleReady(),
  }
}

export function authProviders() {
  const providers = []
  const google = pair("AUTH_GOOGLE_ID", "AUTH_GOOGLE_SECRET")
  if (google) providers.push(Google({ clientId: google.id, clientSecret: google.secret }))
  const facebook = pair("AUTH_FACEBOOK_ID", "AUTH_FACEBOOK_SECRET")
  if (facebook) {
    providers.push(
      Facebook({
        clientId: facebook.id,
        clientSecret: facebook.secret,
        profile(profile) {
          const picture = profile.picture?.data?.url
          return {
            id: profile.id,
            name: profile.name,
            email: profile.email,
            image: typeof picture === "string" ? picture : null,
          }
        },
      }),
    )
  }
  const appleId = process.env.AUTH_APPLE_ID?.trim() ?? ""
  const appleSecret = appleClientSecret()
  if (appleId && appleSecret) providers.push(Apple({ clientId: appleId, clientSecret: appleSecret }))
  return providers
}
