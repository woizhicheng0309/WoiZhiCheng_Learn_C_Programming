import { DEFAULT_SORTED_RECORDS_CONFIG, SORTED_RECORD_SAMPLES, simulateSortedRecords, type SortedRecordsConfig } from './sortedRecords'
const run = (overrides: Partial<SortedRecordsConfig> = {}) => simulateSortedRecords({ ...DEFAULT_SORTED_RECORDS_CONFIG, ...overrides })
const stableSort = (rows: readonly { id: number; score: number }[]) => rows.map((row, order) => ({ ...row, order }))
  .sort((a, b) => a.score - b.score || a.order - b.order).map(({ id, score }) => ({ id, score }))

it('keeps each successful prefix stably sorted, then queries every duplicate and releases the last block', () => {
  const simulation = run()
  expect(simulation).toMatchObject({ status: 'completed', used: 6, capacity: 8, attempts: 3, releases: 1, begin: 2, end: 5, exitCode: 0,
    matches: [{ id: 11, score: 80 }, { id: 13, score: 80 }, { id: 15, score: 80 }], report: '11,80\n13,80\n15,80\n' })
  const inserted = simulation.frames.filter(frame => frame.phase === 'inserted')
  inserted.forEach((frame, index) => expect(frame.rows?.slice(0, frame.used!)).toEqual(stableSort(SORTED_RECORD_SAMPLES.mixed.rows.slice(0, index + 1))))
  expect(inserted.at(-1)!.rows?.slice(6)).toEqual([null, null])
  expect(simulation.output).toBe('used=6, capacity=8\nbegin=2, end=5, matches=3\n11,80\n13,80\n15,80\n')
  expect(simulation.frames.at(-1)).toMatchObject({ phase: 'done', data: '—', rows: null, used: null, capacity: null, begin: null, end: null })
})

it('uses the upper bound for equal scores while retaining a full pending record across shifts', () => {
  const simulation = run()
  const position = simulation.frames.find(frame => frame.phase === 'receive-bound' && frame.inputIndex === 4)!
  expect(position).toMatchObject({ pos: 3, used: 4, pending: { id: 15, score: 80 } })
  const place = simulation.frames.find(frame => frame.phase === 'place' && frame.inputIndex === 4)!
  expect(place.pos).toBe(3)
  expect(place.rows?.slice(0, 5)).toEqual([{ id: 12, score: 60 }, { id: 11, score: 80 }, { id: 13, score: 80 }, { id: 15, score: 80 }, { id: 14, score: 100 }])
  const shifted = simulation.frames.find(frame => frame.phase === 'shift' && frame.inputIndex === 1)!
  expect(shifted).toMatchObject({ cursor: 1, used: 1, hole: 0, pending: { id: 12, score: 60 } })
  expect(shifted.rows).toEqual([{ id: 11, score: 80 }, { id: 11, score: 80 }])
  expect(simulation.frames.find(frame => frame.phase === 'inserted')!.rows).toEqual([{ id: 11, score: 80 }, null])
})

it('acquires capacity before writing to used and adopts a new lifetime before changing capacity', () => {
  const simulation = run()
  const resized = simulation.frames.filter(frame => frame.phase === 'resized')[1]
  expect(resized).toMatchObject({ used: 2, capacity: 2, data: '失效，待接回', temp: 'B2' })
  expect(resized.rows).toEqual([{ id: 12, score: 60 }, { id: 11, score: 80 }, null, null])
  const firstPlace = simulation.frames.find(frame => frame.phase === 'place')!
  expect(firstPlace).toMatchObject({ used: 0, capacity: 2, pos: 0, temp: '—', next: null })
  expect(simulation.source.lines[firstPlace.activeLine - 1].code).toContain('list->data[pos] = value;')
})

it.each([[1, 0, 0, 0, 0], [2, 2, 2, 1, 2], [3, 4, 4, 1, 3]])('queries only accepted records after failure %i', (failAt, used, capacity, begin, end) => {
  const simulation = run({ failAt })
  expect(simulation).toMatchObject({ used, capacity, attempts: failAt, begin, end, exitCode: 1, releases: used ? 1 : 0 })
  expect(simulation.sorted).toEqual(stableSort(SORTED_RECORD_SAMPLES.mixed.rows.slice(0, used)))
  expect(simulation.output).toContain(`insert failed at index=${used}\nused=${used}, capacity=${capacity}\n`)
  expect(simulation.frames.filter(frame => frame.phase === 'inserted')).toHaveLength(used)
  const failed = simulation.frames.find(frame => frame.phase === 'check' && frame.temp === 'NULL')!
  expect(failed).toMatchObject({ used, capacity, data: used ? `B${failAt - 1}` : 'NULL' })
})

it('searches a NULL-backed empty range without reading or allocating any record', () => {
  const simulation = run({ count: 0, failAt: 1 })
  expect(simulation).toMatchObject({ used: 0, capacity: 0, attempts: 0, releases: 0, begin: 0, end: 0, report: '', exitCode: 0 })
  expect(simulation.frames.some(frame => frame.phase === 'mid')).toBe(false)
  expect(simulation.frames.find(frame => frame.phase === 'free')).toMatchObject({ data: 'NULL', rows: null })
})

it('ignores an allocation failure that is never reached', () => {
  expect(run({ count: 2, failAt: 2 })).toMatchObject({ attempts: 1, exitCode: 0, used: 2, capacity: 2 })
})

it.each([[75, 75, 0, 6], [76, 100, 6, 6], [0, 74, 0, 0], [0, 100, 0, 6]])('handles equal scores in range %i through %i', (low, high, begin, end) => {
  const simulation = run({ sample: 'equal', low, high })
  expect(simulation).toMatchObject({ begin, end, sorted: SORTED_RECORD_SAMPLES.equal.rows })
  expect(simulation.matches).toHaveLength(end - begin)
})

it('matches an independent stable sort and linear query model across 756 configurations', { timeout: 15000 }, () => {
  for (const sample of Object.keys(SORTED_RECORD_SAMPLES) as SortedRecordsConfig['sample'][]) {
    for (let count = 0; count <= 6; count++) for (let failAt = 0; failAt <= 3; failAt++) {
      let used = 0, capacity = 0, attempts = 0, exitCode = 0
      while (used < count) {
        if (used === capacity) { attempts++; if (attempts === failAt) { exitCode = 1; break }; capacity = capacity === 0 ? 2 : capacity * 2 }
        used++
      }
      const expected = stableSort(SORTED_RECORD_SAMPLES[sample].rows.slice(0, used))
      for (const [low, high] of [[0, 100], [80, 80], [75, 75], [76, 100], [0, 0], [100, 100], [10, 20], [60, 80], [81, 99]]) {
        const simulation = run({ sample, count, failAt, low, high })
        const lower = expected.findIndex(row => row.score >= low), upper = expected.findIndex(row => row.score > high)
        const begin = lower < 0 ? used : lower, end = upper < 0 ? used : upper
        const matches = expected.filter(row => row.score >= low && row.score <= high)
        expect(simulation).toMatchObject({ used, capacity, attempts, exitCode, sorted: expected, begin, end, matches })
        expect(simulation.report).toBe(matches.map(row => `${row.id},${row.score}\n`).join(''))
        for (const frame of simulation.frames) {
          if (frame.phase === 'mid') {
            expect(frame.search!.mid!).toBeGreaterThanOrEqual(frame.search!.left)
            expect(frame.search!.mid!).toBeLessThan(frame.search!.right)
            expect(frame.search!.mid!).toBeLessThan(frame.used!)
            expect(frame.rows![frame.search!.mid!]).not.toBeNull()
          }
          if (frame.phase === 'shift') { expect(frame.cursor!).toBeGreaterThan(0); expect(frame.cursor!).toBeLessThan(frame.capacity!); expect(frame.cursor! - 1).toBeLessThan(frame.used!) }
          if (frame.phase === 'print') expect(frame.cursor!).toBeLessThan(frame.used!)
        }
      }
    }
  }
})

it.each([{ count: 7 }, { count: -1 }, { failAt: 4 }, { sample: { toString: null } }, { low: 90, high: 80 }, { low: 1.5 }, { high: 101 }])('blocks invalid controls before allocation: %j', overrides => {
  const simulation = run(overrides as Partial<SortedRecordsConfig>)
  expect(simulation).toMatchObject({ status: 'blocked', attempts: 0, releases: 0, exitCode: null, report: '', output: '' })
  expect(simulation.frames.at(-1)).toMatchObject({ phase: 'blocked', data: '—', rows: null })
})
