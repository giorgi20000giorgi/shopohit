import type { ComponentProps } from "react"
import { Input } from "@/components/ui/input"
import type { PlaceRecord } from "@/lib/logistics/place"
import { cn } from "cn"

export function PlaceFields({
  place,
  nameLabel,
  namePlaceholder,
}: {
  place?: PlaceRecord
  nameLabel: string
  namePlaceholder: string
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field
        label={nameLabel}
        name="name"
        defaultValue={place?.name}
        placeholder={namePlaceholder}
        required
        maxLength={80}
        className="sm:col-span-2"
      />
      <Field
        label="ქუჩა"
        name="street"
        defaultValue={place?.address.street}
        placeholder="132 Christiana Mall"
        required
        maxLength={120}
        className="sm:col-span-2"
      />
      <Field
        label="მისამართის მე-2 ხაზი"
        name="addressLine2"
        defaultValue={place?.address.addressLine2}
        placeholder="Suite, ოთახი ან შენობა"
        maxLength={120}
        className="sm:col-span-2"
      />
      <Field label="ქალაქი" name="city" defaultValue={place?.address.city} placeholder="Newark" required maxLength={80} />
      <Field label="შტატი" name="state" defaultValue={place?.address.state} placeholder="DE" required maxLength={20} className="uppercase" />
      <Field label="ZIP" name="zipCode" defaultValue={place?.address.zipCode} placeholder="19702" required maxLength={12} className="uppercase" />
      <Field
        label="ქვეყანა"
        name="country"
        defaultValue={place?.address.country}
        placeholder="US"
        required
        maxLength={2}
        className="uppercase"
      />
      <Field
        label="განედი"
        name="latitude"
        defaultValue={place?.latitude == null ? "" : String(place.latitude)}
        placeholder="39.6789"
        inputMode="decimal"
      />
      <Field
        label="გრძედი"
        name="longitude"
        defaultValue={place?.longitude == null ? "" : String(place.longitude)}
        placeholder="-75.6501"
        inputMode="decimal"
      />
      <Field
        label="Place ID"
        name="placeId"
        defaultValue={place?.placeId}
        placeholder="ChIJ..."
        maxLength={200}
        className="sm:col-span-2"
      />
    </div>
  )
}

function Field({ label, className, ...props }: { label: string } & ComponentProps<typeof Input>) {
  return (
    <label className={cn("grid gap-1.5 text-sm", className)}>
      <span className="font-medium text-neutral-700">{label}</span>
      <Input {...props} className="h-10" />
    </label>
  )
}
