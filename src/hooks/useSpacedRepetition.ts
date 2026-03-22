import { useState, useEffect } from 'react'
import { getDueReviews } from '@/lib/spaced-rep'

export interface DueReview {
  moduleId: string
  nextReviewAt: string
  daysPastDue: number
}

export function useSpacedRepetition(userId: string | undefined) {
  const [dueReviews, setDueReviews] = useState<DueReview[]>([])
  const [isLoading, setIsLoading]   = useState(true)

  useEffect(() => {
    if (!userId) { setIsLoading(false); return }

    getDueReviews(userId).then(reviews => {
      setDueReviews(reviews)
      setIsLoading(false)
    })
  }, [userId])

  const hasDueReviews = dueReviews.length > 0

  return { dueReviews, hasDueReviews, isLoading }
}
