import { describe, expect, it } from 'vitest'

import { CURRICULUM } from '../../src/constants/curriculum'
import {
  generateExercise,
  generateSession,
  supportsGeneratedExercises,
} from '../../src/lib/exercise-generator'
import { getLessonStageSequence } from '../../src/components/lesson/LessonFlow'
import type { ExerciseConfig, ExerciseType, Technique } from '../../src/types/exercise.types'

const GENERATED_STAGE_TO_TYPE: Record<'guided' | 'fill_step' | 'full_answer' | 'speed', ExerciseType> = {
  guided: 'step_by_step',
  fill_step: 'fill_step',
  full_answer: 'full_answer',
  speed: 'speed',
}

describe('lesson audit: curriculum coverage', () => {
  it('curriculum has unique techniques', () => {
    const techniques = CURRICULUM.map(m => m.technique)
    const unique = new Set(techniques)
    expect(unique.size).toBe(techniques.length)
  })

  it('all generated techniques support all practice stages without runtime errors', () => {
    const generatedModules = CURRICULUM.filter(m => supportsGeneratedExercises(m.technique as Technique))

    generatedModules.forEach(module => {
      const sequence = getLessonStageSequence(true)
      const practiceStages = sequence.filter(
        s => s === 'guided' || s === 'fill_step' || s === 'full_answer' || s === 'speed'
      )

      practiceStages.forEach(stage => {
        const config: ExerciseConfig = {
          technique: module.technique as Technique,
          difficulty: stage === 'speed' ? 3 : 2,
          requiresCarry: stage === 'guided' ? false : 'mixed',
          digitCount: 2,
        }

        const exercises = generateSession(config, 3, GENERATED_STAGE_TO_TYPE[stage])

        expect(exercises.length).toBe(3)
        expect(new Set(exercises.map(ex => ex.id)).size).toBe(3)
        expect(new Set(exercises.map(ex => ex.operandA)).size).toBe(3)

        exercises.forEach(ex => {
          expect(ex.correctAnswer).toBe(ex.operandA * ex.operandB)
          expect(ex.steps.length).toBeGreaterThan(0)
          ex.steps.forEach(step => {
            expect(step.digit_written).toBeGreaterThanOrEqual(0)
            expect(step.digit_written).toBeLessThanOrEqual(9)
          })

          if (stage === 'fill_step') {
            expect(ex.stepToFill).toBeTypeOf('number')
            expect(ex.stepToFill).toBeGreaterThanOrEqual(0)
            expect(ex.stepToFill).toBeLessThan(ex.steps.length)
          }
        })
      })
    })
  })

  it('all non-generated techniques are correctly blocked in generator and use concept flow stages', () => {
    const nonGeneratedModules = CURRICULUM.filter(m => !supportsGeneratedExercises(m.technique as Technique))

    const sequence = getLessonStageSequence(false)
    expect(sequence).toEqual(['intro', 'guided', 'fill_step', 'full_answer', 'complete'])
    expect(sequence.includes('speed')).toBe(false)

    nonGeneratedModules.forEach(module => {
      const config: ExerciseConfig = {
        technique: module.technique as Technique,
        difficulty: 2,
        requiresCarry: 'mixed',
        digitCount: 2,
      }

      expect(() => generateExercise(config)).toThrow()
    })
  })
})
