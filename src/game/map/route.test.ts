import { describe, expect, it } from 'vitest'
import { metres, minutesFor, nextTurn, pathLength } from './route'

// north = -z, east = +x: walking north then turning east is a right turn
describe('directions', () => {
  it('reads a turn the way you would take it', () => {
    expect(nextTurn([[0, 0], [0, -10], [8, -10]])).toEqual({ dir: 'right', inM: 10 })
    expect(nextTurn([[0, 0], [0, -10], [-8, -10]])).toEqual({ dir: 'left', inM: 10 })
    // heading east, then north, is a left
    expect(nextTurn([[0, 0], [6, 0], [6, -9]]).dir).toBe('left')
  })

  it('ignores gentle bends and tiny jogs', () => {
    expect(nextTurn([[0, 0], [0, -10], [2, -20]]).dir).toBe('straight')
    expect(nextTurn([[0, 0], [0, -10], [0.2, -10], [0.2, -20]]).dir).toBe('straight')
  })

  it('says straight on, with the whole distance, when there is no turn', () => {
    expect(nextTurn([[0, 0], [0, -25]])).toEqual({ dir: 'straight', inM: 25 })
  })

  it('times a walk at a Mysuru pace and rounds distances like a maps app', () => {
    expect(pathLength([[0, 0], [3, 4], [3, 10]])).toBe(11)
    expect(minutesFor(30)).toBe(1)
    expect(minutesFor(400)).toBe(5)
    expect(metres(43)).toBe('45 M')
    expect(metres(1234)).toBe('1.2 KM')
  })
})
