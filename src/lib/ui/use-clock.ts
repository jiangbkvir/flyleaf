import { useEffect, useState } from 'react'

export function useClock(withSeconds = true) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const interval = window.setInterval(
      () => setNow(new Date()),
      withSeconds ? 1000 : 30_000,
    )
    return () => window.clearInterval(interval)
  }, [withSeconds])

  return now
}
