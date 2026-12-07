import { describe, expect, test } from 'vitest'
import { checkDigit, mrz, passportNo, splitName } from './passportId'

describe('passport page details', () => {
  test('check digits match the ICAO 9303 worked example', () => {
    expect(checkDigit('L898902C3')).toBe('6')
    expect(checkDigit('740812')).toBe('2')
    expect(checkDigit('120415')).toBe('9')
  })

  test('a passport number is stable and passport-shaped', () => {
    expect(passportNo('abc')).toBe(passportNo('abc'))
    expect(passportNo('abc')).not.toBe(passportNo('abd'))
    expect(passportNo('11111111-1111-4111-8111-111111111111')).toMatch(/^MYS[2-9A-HJ-NP-Z]{7}$/)
  })

  test('names split into surname and given names', () => {
    expect(splitName('Kavya Rao')).toEqual({ surname: 'RAO', given: 'KAVYA' })
    expect(splitName('Ananya Shree Rao')).toEqual({ surname: 'RAO', given: 'ANANYA SHREE' })
    expect(splitName('Pruthvi')).toEqual({ surname: 'PRUTHVI', given: '' })
  })

  test('the machine-readable lines are 44 characters, no accents or spaces', () => {
    const [a, b] = mrz('x', 'Zoë D’Souza', Date.UTC(2026, 11, 7))
    expect(a).toHaveLength(44)
    expect(b).toHaveLength(44)
    expect(a.startsWith('P<MYSD<SOUZA<<ZOE<')).toBe(true)
    expect(b).toMatch(/^MYS[2-9A-HJ-NP-Z]{7}\dMYS261207\d</)
  })
})
