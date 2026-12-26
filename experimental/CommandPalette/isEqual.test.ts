import { describe, expect, it } from 'vitest'
import { isEqual } from './isEqual'

describe('isEqual', () => {
  it('matches command objects rebuilt on a render', () => {
    const build = () => ({
      id: 1,
      tags: ['a'],
      run: () => 'go',
      at: new Date(0),
    })
    expect(isEqual(build(), build())).toBe(true)
  })

  it('tells different commands apart', () => {
    expect(isEqual({ id: 1 }, { id: 2 })).toBe(false)
    expect(isEqual({ id: 1 }, { id: 1, label: undefined })).toBe(false)
    expect(isEqual({ a: undefined }, { b: undefined })).toBe(false)
    expect(isEqual(['a'], { 0: 'a' })).toBe(false)
    expect(isEqual('1', 1)).toBe(false)
    expect(isEqual(null, undefined)).toBe(false)
  })

  it('handles an object that points back at itself', () => {
    const build = (id: number) => {
      const value: Record<string, unknown> = { id }
      value.self = value
      return value
    }
    expect(isEqual(build(1), build(1))).toBe(true)
    expect(isEqual(build(1), build(2))).toBe(false)
  })
})
