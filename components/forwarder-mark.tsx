const marks: Record<string, string> = {
  camex: "/carriers/camex.png",
  gflex: "/carriers/gflex.png",
}

export function ForwarderMark({ name }: { name: string }) {
  const src = marks[name.toLowerCase().replace(/[^a-z]/g, "")]
  if (!src) return null
  return (
    <span className="grid h-14 w-28 shrink-0 place-items-center overflow-hidden rounded-lg border border-black/10 bg-white p-1.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="h-full w-full object-contain" />
    </span>
  )
}
