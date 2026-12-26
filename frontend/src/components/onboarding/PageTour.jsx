import { useEffect, useState } from 'react'
import api from '../../lib/api'
import ContextualTourCard from './ContextualTourCard'

/**
 * Reusable contextual tour that persists per-user progress in PostgreSQL.
 * Shows once on first visit to a page, never repeats after Finish or Skip,
 * and can be restarted anytime via POST /api/onboarding/:tutorialId/reset.
 */
function PageTour({ tutorialId, steps, enabled = true }) {
  const [open, setOpen] = useState(false)
  const [stepIndex, setStepIndex] = useState(0)

  useEffect(() => {
    if (!enabled || !tutorialId || !steps?.length) return
    const token = localStorage.getItem('mirro_token')
    if (!token) return

    let cancelled = false
    api
      .get(`/onboarding/${tutorialId}`)
      .then((res) => {
        if (cancelled) return
        const t = res.data?.tutorial
        if (!t || (!t.completed && !t.skipped)) {
          const initial = Math.min(
            Math.max(0, Number(t?.current_step || 0)),
            steps.length - 1
          )
          setStepIndex(initial)
          // Small delay so page content finishes rendering before measuring targets
          setTimeout(() => {
            if (!cancelled) setOpen(true)
          }, 300)
        }
      })
      .catch(() => {})

    return () => {
      cancelled = true
    }
  }, [tutorialId, enabled, steps?.length])

  if (!open || !steps?.length) return null

  const save = (payload) => {
    api.put(`/onboarding/${tutorialId}`, payload).catch(() => {})
  }

  return (
    <ContextualTourCard
      steps={steps}
      stepIndex={stepIndex}
      onStepChange={(next) => {
        setStepIndex(next)
        save({ current_step: next, completed: false, skipped: false })
      }}
      onSkip={() => {
        save({ current_step: stepIndex, completed: false, skipped: true })
        setOpen(false)
      }}
      onFinish={() => {
        save({
          current_step: steps.length - 1,
          completed: true,
          skipped: false,
        })
        setOpen(false)
      }}
    />
  )
}

export default PageTour
