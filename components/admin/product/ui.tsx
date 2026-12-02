import type { ReactNode } from "react"

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="grid gap-1.5 text-sm">
      <span className="font-medium text-neutral-950">{label}</span>
      {children}
      {hint ? <span className="text-xs leading-5 text-neutral-500">{hint}</span> : null}
    </div>
  )
}

export function Card({ step, title, children }: { step: number; title: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-center gap-3">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-neutral-950 text-xs font-semibold text-white">
          {step}
        </span>
        <h2 className="text-base font-semibold">{title}</h2>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  )
}

export const controlClass = "h-10 rounded-lg bg-white px-3 text-sm"
