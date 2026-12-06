import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { trackEvent } from '../services/analytics.js'

export function usePublicTracking() {
  const location = useLocation()
  const trackedSections = useRef(new Set())

  useEffect(() => {
    if (location.pathname.startsWith('/admin')) return
    trackEvent('page_view', location.pathname)
  }, [location.pathname, location.search])

  useEffect(() => {
    if (location.pathname.startsWith('/admin')) return
    trackedSections.current = new Set()
    const sections = Array.from(document.querySelectorAll('[id]'))
      .filter((element) => /^(about|skills|projects|education|certificates|achievements|journey|experience|blog|contact)$/.test(element.id))
    if (!sections.length || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && !trackedSections.current.has(entry.target.id)) {
          trackedSections.current.add(entry.target.id)
          trackEvent('section_view', location.pathname, entry.target.id)
        }
      })
    }, { threshold: 0.35 })
    sections.forEach((section) => observer.observe(section))
    const mutationObserver = new MutationObserver(() => {
      Array.from(document.querySelectorAll('[id]'))
        .filter((element) => /^(about|skills|projects|education|certificates|achievements|journey|experience|blog|contact)$/.test(element.id))
        .forEach((section) => observer.observe(section))
    })
    mutationObserver.observe(document.body, { childList: true, subtree: true })
    return () => {
      observer.disconnect()
      mutationObserver.disconnect()
    }
  }, [location.pathname])
}
