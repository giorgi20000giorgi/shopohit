"use server"

import { syncFamousFootwearStock, type ScanState } from "@/lib/scanners/famousfootwear"

export async function syncFamousFootwear(_prev: ScanState, _formData: FormData): Promise<ScanState> {
  return syncFamousFootwearStock()
}
