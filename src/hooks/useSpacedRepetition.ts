import { useState, useEffect, useCallback } from 'react'
import { getDueReviews } from '@/lib/spaced-rep'

export interface DueReview {
  moduleId: string
  nextReviewAt: string
  daysPastDue: number
  technique: string
}

export function useSpacedRepetition(userId: string | undefined) {
  const [dueReviews, setDueReviews] = useState<DueReview[]>([])
  const [isLoading, setIsLoading]   = useState(true)

  const fetchReviews = useCallback(() => {
    if (!userId) { setIsLoading(false); return }
    setIsLoading(true)
    getDueReviews(userId).then(reviews => {
      setDueReviews(reviews)
      setIsLoading(false)
    })
  }, [userId])

  useEffect(() => { fetchReviews() }, [fetchReviews])

  useEffect(() => {
    window.addEventListener('calcmaster:refresh', fetchReviews)
    return () => window.removeEventListener('calcmaster:refresh', fetchReviews)
  }, [fetchReviews])

  const hasDueReviews = dueReviews.length > 0

  return { dueReviews, hasDueReviews, isLoading }
}
