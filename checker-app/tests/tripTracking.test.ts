import { describe, it, expect } from 'vitest'
import {
  EMPTY_STATUS, STALE_AFTER_MS, SESSION_MAX_MS, addisClock, addisDate, afterFailure, agoText, fixFrom, isNewFix,
  pickNewest, positionBody, sessionExpired, sharingHealth, shiftDate, tripPhase,
} from '../src/logic/tripTracking'
import { whyNotAllowed, type AppUser } from '../src/api'

const loc = (timestamp: number, over: Partial<{ accuracy: number | null; speed: number | null; heading: number | null }> = {}) => ({
  coords: { latitude: 9.01, longitude: 38.75, accuracy: 12.4, speed: 8.26, heading: 91.2, ...over },
  timestamp,
})

describe('trip phase', () => {
  it('is not started, live, or ended', () => {
    expect(tripPhase({})).toBe('NOT_STARTED')
    expect(tripPhase({ startedAt: '2026-11-28T05:00:00Z' })).toBe('LIVE')
    expect(tripPhase({ startedAt: '2026-11-28T05:00:00Z', endedAt: '2026-11-28T08:00:00Z' })).toBe('ENDED')
  })
})

describe('the position body', () => {
  it('has the time the phone took the reading, and rounded extras', () => {
    expect(positionBody(fixFrom(loc(1_800_000_000_000)))).toEqual({
      lat: 9.01, lng: 38.75, recordedAt: new Date(1_800_000_000_000).toISOString(), accuracy: 12, speed: 8.3, heading: 91,
    })
  })
  it('leaves out a value the server would refuse, instead of failing the send', () => {
    const body = positionBody(fixFrom(loc(1, { accuracy: -1, speed: 400, heading: -1 })))
    expect(body).not.toHaveProperty('accuracy')
    expect(body).not.toHaveProperty('speed')
    expect(body).not.toHaveProperty('heading')
    expect(positionBody(fixFrom(loc(1, { accuracy: null, speed: null, heading: null })))).not.toHaveProperty('speed')
  })
})

describe('coordinates', () => {
  it('are rounded to six decimals', () => {
    const body = positionBody(fixFrom({ ...loc(5), coords: { ...loc(5).coords, longitude: 38.720000000000006, latitude: 9.123456789 } }))
    expect(body.lng).toBe(38.72)
    expect(body.lat).toBe(9.123457)
  })
})

describe('what is worth sending', () => {
  it('takes the newest of a batch of readings', () => {
    expect(pickNewest([loc(5), loc(9), loc(7)])!.timestamp).toBe(9)
    expect(pickNewest([])).toBeNull()
  })
  it('sends only a reading newer than the last one sent', () => {
    const fix = fixFrom(loc(100))
    expect(isNewFix(fix, 99)).toBe(true)
    expect(isNewFix(fix, 100)).toBe(false)
    expect(isNewFix(null, 0)).toBe(false)
  })
  it('a sharing session that is a day old is over', () => {
    expect(sessionExpired(0, SESSION_MAX_MS)).toBe(false)
    expect(sessionExpired(0, SESSION_MAX_MS + 1)).toBe(true)
  })
})

describe('what to do when a send fails', () => {
  it('keeps going when there is no signal, a timeout, a busy or broken server', () => {
    for (const status of [undefined, 408, 429, 500, 502, 503]) expect(afterFailure(status)).toEqual({ action: 'RETRY', problem: 'NO_SIGNAL' })
  })
  it('stops when the trip is not live, and when this person may no longer do it', () => {
    expect(afterFailure(404)).toEqual({ action: 'STOP', problem: 'NOT_LIVE' })
    expect(afterFailure(409)).toEqual({ action: 'STOP', problem: 'NOT_LIVE' })
    expect(afterFailure(403)).toEqual({ action: 'STOP', problem: 'NOT_ALLOWED' })
  })
  it('asks for a new login when the old one ended', () => {
    expect(afterFailure(401)).toEqual({ action: 'LOGIN', problem: 'LOGIN' })
  })
  it('keeps going, but says so, when the server refuses the position itself', () => {
    expect(afterFailure(400)).toEqual({ action: 'RETRY', problem: 'REJECTED' })
  })
})

describe('the status block', () => {
  const T0 = 1_000_000
  it('starts, is OK while sends succeed, goes stale after two minutes', () => {
    expect(sharingHealth(EMPTY_STATUS, T0, T0 + 10_000)).toBe('STARTING')
    expect(sharingHealth(EMPTY_STATUS, T0, T0 + STALE_AFTER_MS + 1)).toBe('STALE') // never sent anything
    expect(sharingHealth({ ...EMPTY_STATUS, lastSentAt: T0 }, T0, T0 + STALE_AFTER_MS)).toBe('OK')
    expect(sharingHealth({ ...EMPTY_STATUS, lastSentAt: T0 }, T0, T0 + STALE_AFTER_MS + 1)).toBe('STALE')
  })
  it('a weak signal is not a problem until it has lasted two minutes', () => {
    expect(sharingHealth({ lastSentAt: T0, accuracy: 10, problem: 'NO_SIGNAL' }, T0, T0 + 30_000)).toBe('OK')
  })
  it('any real problem shows as a problem', () => {
    for (const problem of ['NOT_LIVE', 'LOGIN', 'NOT_ALLOWED', 'REJECTED', 'GPS'] as const) {
      expect(sharingHealth({ lastSentAt: T0, accuracy: 10, problem }, T0, T0 + 5)).toBe('PROBLEM')
    }
  })
})

describe('time in Addis Ababa', () => {
  it('uses UTC+3 for the date and the clock', () => {
    expect(addisDate(Date.parse('2026-11-28T20:59:59Z'))).toBe('2026-11-28')
    expect(addisDate(Date.parse('2026-11-28T21:00:00Z'))).toBe('2026-11-29')
    expect(addisClock('2026-11-28T04:00:00Z')).toBe('07:00')
    expect(addisClock('2026-11-28T21:30:00Z')).toBe('00:30')
  })
  it('moves a date by days across a month end', () => {
    expect(shiftDate('2026-11-30', 1)).toBe('2026-12-01')
    expect(shiftDate('2026-03-01', -1)).toBe('2026-02-28')
  })
  it('says how long ago', () => {
    expect([agoText(12), agoText(180), agoText(7200)]).toEqual(['12 s', '3 min', '2 h'])
  })
})

describe('who can use the app', () => {
  const staff = (role: 'MANAGER' | 'SELLER' | 'CHECKER', over: Partial<AppUser> = {}): AppUser => ({
    id: 'u', name: 'N', phone: '0911', role: 'OPERATOR', mustChangePassword: false,
    staff: { role, operatorId: 'o', companyName: 'C', suspended: false }, ...over,
  })
  it('lets checkers and managers in', () => {
    expect(whyNotAllowed(staff('CHECKER'))).toBeNull()
    expect(whyNotAllowed(staff('MANAGER'))).toBeNull()
  })
  it('keeps out sellers, passengers, admins and people without a company', () => {
    expect(whyNotAllowed(staff('SELLER'))).toBe('NOT_STAFF')
    expect(whyNotAllowed(staff('CHECKER', { role: 'CUSTOMER', staff: null }))).toBe('NOT_STAFF')
    expect(whyNotAllowed(staff('CHECKER', { role: 'ADMIN' }))).toBe('NOT_STAFF')
    expect(whyNotAllowed(staff('CHECKER', { staff: null }))).toBe('NOT_STAFF')
  })
  it('explains a suspended company and a temporary password', () => {
    expect(whyNotAllowed(staff('CHECKER', { staff: { role: 'CHECKER', operatorId: 'o', companyName: 'C', suspended: true } }))).toBe('SUSPENDED')
    expect(whyNotAllowed(staff('CHECKER', { mustChangePassword: true }))).toBe('CHANGE_PASSWORD')
  })
})

import { durationText, formatDate, initials, minutesText, minutesUntil, percent, speedKmh } from '../src/logic/tripTracking'

describe('numbers and words for the screens', () => {
  it('converts GPS speed to km/h, and says nothing when there is none', () => {
    expect(speedKmh(15)).toBe(54)
    expect(speedKmh(0)).toBe(0)
    expect(speedKmh(null)).toBeNull()
    expect(speedKmh(-1)).toBeNull()
    expect(speedKmh(Number.NaN)).toBeNull()
  })
  it('counts minutes to a time, negative once it has passed', () => {
    const now = Date.parse('2026-11-29T06:00:00Z')
    expect(minutesUntil('2026-11-29T06:15:00Z', now)).toBe(15)
    expect(minutesUntil('2026-11-29T05:50:00Z', now)).toBe(-10)
  })
  it('writes minutes as min, h, and h min', () => {
    expect([minutesText(5), minutesText(60), minutesText(125), minutesText(-3)]).toEqual(['5 min', '1 h', '2 h 05 min', '0 min'])
  })
  it('works out how long a trip took', () => {
    expect(durationText('2026-11-29T04:00:00Z', '2026-11-29T08:12:00Z')).toBe('4 h 12 min')
    expect(durationText(null, '2026-11-29T08:12:00Z')).toBe('')
    expect(durationText('2026-11-29T09:00:00Z', '2026-11-29T08:00:00Z')).toBe('')
  })
  it('gives a share of a whole between 0 and 100', () => {
    expect([percent(32, 54), percent(0, 0), percent(60, 50), percent(-1, 50)]).toEqual([59, 0, 100, 0])
  })
  it('writes dates and initials', () => {
    expect(formatDate('2026-11-29', 'en')).toBe('29 Nov 2026')
    expect(formatDate('2026-03-05', 'am')).toBe('5/3/2026')
    expect(initials('Abebe Kebede')).toBe('AK')
    expect(initials('  solo ')).toBe('S')
    expect(initials('')).toBe('?')
  })
})
