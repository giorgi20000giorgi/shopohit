import { NextResponse, type NextRequest } from "next/server"
import { ADMIN_COOKIE, validSession } from "@/lib/admin/session"

function hasCustomerSession(request: NextRequest) {
  return request.cookies.getAll().some((cookie) => {
    const name = cookie.name
    return (
      name === "authjs.session-token" ||
      name === "__Secure-authjs.session-token" ||
      name.startsWith("authjs.session-token.") ||
      name.startsWith("__Secure-authjs.session-token.")
    )
  })
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (!pathname.startsWith("/admin")) return NextResponse.next()

  const signedIn = validSession(request.cookies.get(ADMIN_COOKIE)?.value)
  if (pathname === "/admin/login") {
    if (signedIn) return NextResponse.redirect(new URL("/admin", request.url))
    return NextResponse.next()
  }
  if (signedIn || hasCustomerSession(request)) return NextResponse.next()

  const login = new URL("/admin/login", request.url)
  login.searchParams.set("next", pathname)
  return NextResponse.redirect(login)
}

export const config = {
  matcher: ["/admin/:path*"],
}
