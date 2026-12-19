/**
 * A field label, with a trailing "*" (required) shown in red, e.g.
 * "Buyer Name *" -> Buyer Name <red>*</red>. Other labels are left as they are.
 */
export function LabelText({ label }: { label: string }) {
  const match = /^(.*?)\s*\*\s*$/.exec(label)
  if (!match) return <>{label}</>
  return (
    <>
      {match[1]}{' '}
      <span className="text-red-500" aria-hidden="true">
        *
      </span>
    </>
  )
}
