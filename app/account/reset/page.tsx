import type { Metadata } from "next"
import { AccountReset } from "@/components/account-reset"

export const metadata: Metadata = {
  title: "პაროლის აღდგენა",
}

export default async function AccountResetPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  const raw = params.token
  const token = typeof raw === "string" ? raw : ""
  return <AccountReset token={token} />
}
