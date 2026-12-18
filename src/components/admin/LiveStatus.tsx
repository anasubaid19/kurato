/**
 * Pesan status yang dibacakan pembaca layar. Wilayah live-nya selalu ada di DOM
 * (kosong dulu), supaya perubahan isinya diumumkan; teks yang terlihat dirender terpisah.
 */
export function LiveStatus({ message, className }: { message: string; className?: string }) {
  return (
    <>
      <span role="status" className="sr-only">
        {message}
      </span>
      {message && (
        <p aria-hidden className={className}>
          {message}
        </p>
      )}
    </>
  )
}
