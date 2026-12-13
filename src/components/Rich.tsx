/**
 * Body text where every number is set in Number/S (IBM Plex Mono 12):
 * "incl. 4.1M ACR" → "incl. " + <mono>4.1M</mono> + " ACR".
 * As in Figma, the month stays in Plex Sans and only the digits are mono:
 * "Dec 10" → "Dec " + <mono>10</mono>; "Dec 2, 06:00" → "Dec " + <mono>2, 06:00</mono>.
 * Also matches values ("15.4M", "−0.3M", "12%", "3–5", "1–10").
 */
const NUM = /([−+]?\d+(?:[.:]\d+)?(?:–\d+(?:\.\d+)?)?[M%]?(?:, \d\d:\d\d)?)/g

export function Rich({ text }: { text: string }) {
  const parts = text.split(NUM)
  return (
    <>
      {parts.map((p, i) =>
        i % 2 === 1 ? (
          <span key={i} className="num">
            {p}
          </span>
        ) : (
          p
        ),
      )}
    </>
  )
}
