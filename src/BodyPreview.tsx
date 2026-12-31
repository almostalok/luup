import { useEffect, useRef } from 'react'
export function Anatomy({ groups }: { groups: string }) {
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = host.current!
    let active = true
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          obs.disconnect()
          void import('./anatomy.js')
            .then((m) => {
              if (active) m.mount(el, groups)
            })
            .catch(() => {
              if (active) el.textContent = 'Model unavailable offline'
            })
        }
      },
      { rootMargin: '160px' },
    )
    obs.observe(el)
    return () => {
      active = false
      obs.disconnect()
    }
  }, [groups])
  return <div className="figure" ref={host} />
}
