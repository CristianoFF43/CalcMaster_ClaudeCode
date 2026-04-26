import { describe, expect, it } from 'vitest'
import {
  getNextLessonIndex,
  parseLessonOrder,
  resolveLessonProgressStatus,
} from '@/lib/lesson-progress'

describe('lesson-progress', () => {
  it('parses lesson order from persisted lesson ids', () => {
    expect(parseLessonOrder('x11_lesson_0')).toBe(0)
    expect(parseLessonOrder('vocabulary_lesson_4')).toBe(4)
    expect(parseLessonOrder('3')).toBe(3)
    expect(parseLessonOrder('x11')).toBeNull()
  })

  it('keeps partial module progress as in_progress until all lessons are done', () => {
    expect(resolveLessonProgressStatus({
      rawStatus: 'completed',
      sessionsCount: 1,
      stageCount: 5,
    })).toBe('in_progress')

    expect(resolveLessonProgressStatus({
      rawStatus: 'in_progress',
      sessionsCount: 4,
      stageCount: 5,
    })).toBe('in_progress')
  })

  it('marks the module as completed only when the final lesson count is reached', () => {
    expect(resolveLessonProgressStatus({
      rawStatus: 'in_progress',
      sessionsCount: 5,
      stageCount: 5,
    })).toBe('completed')
  })

  it('resolves the next lesson index without overshooting the module length', () => {
    expect(getNextLessonIndex(0, 5)).toBe(0)
    expect(getNextLessonIndex(1, 5)).toBe(1)
    expect(getNextLessonIndex(4, 5)).toBe(4)
    expect(getNextLessonIndex(8, 5)).toBe(4)
  })
})
