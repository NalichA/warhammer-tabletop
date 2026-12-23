import { describe, expect, it } from 'vitest'
import { battle, column, place } from '../game/__tests__/helpers'
import { eyePose, lookAt, modelHeight } from './eyeView'

describe('model’s-eye view', () => {
  it('stands at the model’s head and looks at the target', () => {
    const s = battle('adeptus_custodes', 'necrons', 'shooting', 'adeptus_custodes')
    const guard = s.units.find((u) => u.datasheetId === 'sentinelGuard')!
    const foe = s.units.find((u) => u.datasheetId === 'necronWarriors')!
    place(s, guard.id, column(10, 10, 3))
    place(s, foe.id, column(20, 10, 3)) // east of the guard, same rows on average
    const p = eyePose(guard, guard.models[0], foe)
    expect(p.eye).toEqual([10, -10, modelHeight(guard) * 0.88])
    const [x, y] = lookAt(p)
    expect(x).toBeGreaterThan(10) // east
    expect(y).toBeLessThan(-10) // the target's middle is lower on the board (y 11.5), so further down in the scene
    expect(p.pitch).toBeLessThan(0) // looking down at the shorter target from the guard's head
  })
})
