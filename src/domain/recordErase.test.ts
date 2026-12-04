import { DEFAULT_RECORD_ERASE_CONFIG, RECORD_ERASE_ROWS, simulateRecordErase, type RecordEraseConfig } from './recordErase'
const run = (overrides: Partial<RecordEraseConfig> = {}) => simulateRecordErase({ ...DEFAULT_RECORD_ERASE_CONFIG, ...overrides })
const survivors = RECORD_ERASE_ROWS.filter((_, index) => index !== 2)

it('moves whole records stably, reduces used, and independently compacts capacity', () => {
  const simulation = run()
  expect(simulation).toMatchObject({ status: 'completed', removed: 1, compacted: 1, finalUsed: 5, finalCapacity: 5,
    remaining: survivors, resizeCalls: 1, releases: 1, exitCode: 0 })
  const shift = simulation.frames.find(frame => frame.phase === 'shift')!
  expect(shift).toMatchObject({ cursor: 2, from: 3, used: 6, capacity: 8 })
  expect(shift.rows?.slice(2, 4)).toEqual([RECORD_ERASE_ROWS[3], RECORD_ERASE_ROWS[3]])
  expect(simulation.source.lines[shift.activeLine - 1].code).toContain('list->data[i] = list->data[i + 1];')
  const erased = simulation.frames.find(frame => frame.phase === 'erased')!
  expect(erased).toMatchObject({ used: 5, capacity: 8, data: 'B1' })
  expect(erased.rows).toEqual([...survivors, RECORD_ERASE_ROWS[5], null, null])
  expect(simulation.frames.find(frame => frame.phase === 'loaded')!.rows?.[2]).toEqual(RECORD_ERASE_ROWS[2])
  expect(simulation.output).toBe('removed=1, compacted=1\nused=5, capacity=5\n101,75\n205,90\n444,88\n509,100\n610,60\n')
})

it.each([[0, 5], [5, 0], [6, 0]])('checks index %i before shifting %i records', (eraseIndex, shifts) => {
  const simulation = run({ eraseIndex, compact: false })
  expect(simulation.frames.filter(frame => frame.phase === 'shift')).toHaveLength(shifts)
  expect(simulation.remaining).toEqual(RECORD_ERASE_ROWS.filter((_, index) => index !== eraseIndex))
  expect(simulation.removed).toBe(eraseIndex < 6 ? 1 : 0)
  expect(simulation).toMatchObject({ compacted: -1, finalCapacity: 8, resizeCalls: 0 })
})

it('retains the original allocation and the completed erasure when shrinking fails', () => {
  const simulation = run({ outcome: 'shrink-failure' })
  const failed = simulation.frames.find(frame => frame.phase === 'check-temp')!
  expect(failed).toMatchObject({ temp: 'NULL', data: 'B1', used: 5, capacity: 8, removed: 1 })
  expect(failed.rows?.slice(0, 5)).toEqual(survivors)
  expect(simulation).toMatchObject({ remaining: survivors, finalCapacity: 8, compacted: 0, releases: 1, exitCode: 1 })
})

it('adopts a new lifetime before updating capacity without evaluating the old pointer', () => {
  const simulation = run()
  const resized = simulation.frames.find(frame => frame.phase === 'resized')!
  expect(resized).toMatchObject({ data: '失效，待接回', temp: 'B2', capacity: 8, used: 5, rows: survivors })
  expect(simulation.frames.find(frame => frame.phase === 'adopt')).toMatchObject({ data: 'B2', capacity: 8 })
  expect(simulation.frames.find(frame => frame.phase === 'capacity')).toMatchObject({ data: 'B2', capacity: 5 })
  expect(simulation.frames.find(frame => frame.phase === 'compacted')).toMatchObject({ temp: '—' })
})

it.each([0, 1])('clears an empty list after starting with %i records without calling realloc', count => {
  const simulation = run({ count, eraseIndex: 0, outcome: 'shrink-failure' })
  expect(simulation).toMatchObject({ finalUsed: 0, finalCapacity: 0, compacted: 1, resizeCalls: 0, releases: 1, remaining: [], exitCode: 0 })
  expect(simulation.frames.find(frame => frame.phase === 'free-empty')).toMatchObject({ rows: null, data: '失效，待清空', releases: 1 })
  expect(simulation.frames.find(frame => frame.phase === 'free')).toMatchObject({ data: 'NULL', releases: 1 })
})

it('skips unnecessary shrinking even when a failure is requested', () => {
  expect(run({ capacity: 6, eraseIndex: 6, outcome: 'shrink-failure' })).toMatchObject({ removed: 0, compacted: 1, resizeCalls: 0, exitCode: 0, finalCapacity: 6, remaining: RECORD_ERASE_ROWS })
})

it('can retain an empty allocation when compaction is deliberately skipped', () => {
  const simulation = run({ count: 1, eraseIndex: 0, compact: false })
  expect(simulation).toMatchObject({ finalUsed: 0, finalCapacity: 8, compacted: -1, remaining: [], releases: 1 })
  expect(simulation.frames.find(frame => frame.phase === 'skipped')!.rows?.[0]).toEqual(RECORD_ERASE_ROWS[0])
})

it('returns immediately when initial allocation fails and never touches the absent block', () => {
  const simulation = run({ outcome: 'initial-failure' })
  expect(simulation).toMatchObject({ status: 'completed', finalUsed: null, finalCapacity: null, removed: null, compacted: null, releases: 0, resizeCalls: 0, exitCode: 1, output: 'initial allocation failed\n' })
  expect(simulation.frames.every(frame => frame.rows === null)).toBe(true)
  expect(simulation.frames.some(frame => frame.phase === 'call-erase')).toBe(false)
})

it('matches an independent model for all 588 configurations and keeps each access in bounds', () => {
  for (let count = 0; count <= 6; count++) for (let eraseIndex = 0; eraseIndex <= 6; eraseIndex++) {
    for (const capacity of [6, 8] as const) for (const compact of [false, true]) {
      for (const outcome of ['success', 'initial-failure', 'shrink-failure'] as const) {
        const simulation = run({ count, eraseIndex, capacity, compact, outcome })
        if (outcome === 'initial-failure') { expect(simulation.exitCode).toBe(1); continue }
        const expected = RECORD_ERASE_ROWS.slice(0, count).filter((_, index) => index !== eraseIndex)
        const shrinkNeeded = expected.length > 0 && expected.length < capacity
        const failed = compact && shrinkNeeded && outcome === 'shrink-failure'
        expect(simulation).toMatchObject({ remaining: expected, removed: eraseIndex < count ? 1 : 0,
          compacted: compact ? failed ? 0 : 1 : -1, finalUsed: expected.length,
          finalCapacity: compact && !failed ? expected.length : capacity,
          resizeCalls: compact && shrinkNeeded ? 1 : 0, releases: 1, exitCode: failed ? 1 : 0 })
        for (const frame of simulation.frames) {
          expect(frame.activeLine).toBeGreaterThan(0); expect(frame.activeLine).toBeLessThanOrEqual(simulation.source.lines.length)
          if (frame.used !== null && frame.capacity !== null) expect(frame.used).toBeLessThanOrEqual(frame.capacity)
          if (frame.phase === 'shift') {
            expect(frame.cursor!).toBeGreaterThanOrEqual(0); expect(frame.from!).toBeLessThan(frame.used!)
            expect(frame.rows![frame.cursor!]).toEqual(frame.rows![frame.from!])
          }
          if (frame.phase === 'print') expect(frame.cursor!).toBeLessThan(frame.used!)
        }
      }
    }
  }
})

it.each([{ count: -1 }, { count: 7 }, { eraseIndex: 7 }, { eraseIndex: 0.5 }, { capacity: 4 }, { compact: 'true' }, { outcome: { toString: null } }])('blocks malformed configuration before allocation: %j', overrides => {
  const simulation = run(overrides as Partial<RecordEraseConfig>)
  expect(simulation).toMatchObject({ status: 'blocked', releases: 0, resizeCalls: 0, output: '', exitCode: null })
  expect(simulation.frames.at(-1)).toMatchObject({ phase: 'blocked', rows: null, data: '—' })
})
