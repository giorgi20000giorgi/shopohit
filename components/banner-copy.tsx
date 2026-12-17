import { bannerTextHex } from "@/lib/banners/colors"
import { bannerPlaceClass } from "@/lib/banners/place"
import { bannerFontSize } from "@/lib/banners/style"
import { cn } from "cn"

export type BannerCopyFields = {
  title: string
  titleColor: string
  titlePlace: string
  titleSize: number
  subtitle: string
  subtitleColor: string
  subtitlePlace: string
  subtitleSize: number
  button: string
  buttonColor: string
  buttonBg: string
  buttonPlace: string
  buttonSize: number
}

export function BannerCopy({ copy, button, heading }: { copy: BannerCopyFields; button: boolean; heading?: boolean }) {
  return (
    <>
      <Piece text={copy.title} as={heading ? "h1" : "p"} color={copy.titleColor} place={copy.titlePlace} size={copy.titleSize} strong />
      <Piece text={copy.subtitle} as="p" color={copy.subtitleColor} place={copy.subtitlePlace} size={copy.subtitleSize} />
      {button ? <Piece text={copy.button} as="span" color={copy.buttonColor} bg={copy.buttonBg} place={copy.buttonPlace} size={copy.buttonSize} /> : null}
    </>
  )
}

function Piece({
  text,
  as: Tag,
  color,
  bg,
  place,
  size,
  strong,
}: {
  text: string
  as: "h1" | "p" | "span"
  color: string
  bg?: string
  place: string
  size: number
  strong?: boolean
}) {
  if (!text) return null
  return (
    <div className={cn("pointer-events-none absolute inset-0 z-10 flex p-[4%]", bannerPlaceClass(place))}>
      <Tag
        className={cn("w-fit max-w-[78%] leading-tight", strong ? "font-semibold" : "font-medium", bg ? "rounded-lg px-[0.85em] py-[0.4em]" : "")}
        style={{ color: bannerTextHex(color), backgroundColor: bg ? bannerTextHex(bg) : undefined, fontSize: bannerFontSize(size, size) }}
      >
        {text}
      </Tag>
    </div>
  )
}
