import { DEFAULT_TAIL_INSERT_CONFIG, TAIL_INSERT_SAMPLES, simulateTailInsert, type TailInsertConfig } from './tailInsert'
const run = (overrides: Partial<TailInsertConfig> = {}) => simulateTailInsert({ ...DEFAULT_TAIL_INSERT_CONFIG, ...overrides })

it('uses pointer-variable addresses and updates both endpoints when appending to an empty list', () => {
  const simulation = run()
  expect(simulation.frames.find(frame => frame.phase === 'call')).toMatchObject({ headRef: '&main.head', tailRef: '&main.tail', head: 'NULL', tail: 'NULL' })
  const setHead = simulation.frames.find(frame => frame.phase === 'set-head')!
  expect(setHead).toMatchObject({ head: 'B1', tail: 'NULL', node: 'B1', last: 'NULL' })
  expect(setHead.nodes[0]).toMatchObject({ value: 4, next: 'NULL' })
  expect(simulation.frames.find(frame => frame.phase === 'set-tail')).toMatchObject({ head: 'B1', tail: 'B1' })
  expect(simulation.frames.find(frame => frame.phase === 'appended')).toMatchObject({ headRef: '—', tailRef: '—', node: '—', last: '—' })
  expect(simulation).toMatchObject({ values: [4, 7, 4, 2, 9], first: 4, last: 9, visited: 5, attempts: 5, releases: 5, scanReads: 0, exitCode: 0 })
  expect(simulation.output).toBe('head=4, tail=9\nvalue=4\nvalue=7\nvalue=4\nvalue=2\nvalue=9\nvisited=5\n')
})

it('links the previous tail before adopting the new tail and preserves earlier snapshots', () => {
  const simulation = run()
  const linked = simulation.frames.find(frame => frame.phase === 'link')!
  expect(linked).toMatchObject({ head: 'B1', tail: 'B1', node: 'B2', last: 'B1' })
  expect(linked.nodes).toEqual([{ id: 'B1', value: 4, next: 'B2', status: 'live' }, { id: 'B2', value: 7, next: 'NULL', status: 'live' }])
  expect(simulation.source.lines[linked.activeLine - 1].code).toContain('last->next = node;')
  expect(simulation.frames.filter(frame => frame.phase === 'appended')[1]).toMatchObject({ head: 'B1', tail: 'B2' })
  expect(simulation.frames.find(frame => frame.phase === 'appended')!.nodes[0].next).toBe('NULL')
})

it.each([1, 3, 5])('preserves all existing links on failure %i before scanning or modifying them', failAt => {
  const simulation = run({ failAt, strategy: 'scan' })
  const count = failAt - 1
  expect(simulation).toMatchObject({ values: TAIL_INSERT_SAMPLES.mixed.values.slice(0, count), attempts: failAt, releases: count, exitCode: 1 })
  const failed = simulation.frames.find(frame => frame.phase === 'check-node' && frame.node === 'NULL')!
  expect(failed).toMatchObject({ head: count ? 'B1' : 'NULL', tail: count ? `B${count}` : 'NULL', last: '—' })
  if (count) expect(failed.nodes.at(-1)!.next).toBe('NULL')
  expect(simulation.output).toContain(`append failed at index=${count}\n`)
})

it('compares full source-level next reads in scan conditions and advances without changing the list', () => {
  const tracked = run(), scan = run({ strategy: 'scan' })
  expect(scan).toMatchObject({ scanReads: 16, values: tracked.values, output: tracked.output })
  expect(scan.frames.filter(frame => frame.phase === 'appended').map(frame => frame.scanReads)).toEqual([0, 1, 4, 9, 16])
  expect(scan.frames.find(frame => frame.phase === 'scan-condition' && frame.last === 'NULL')!.scanReads).toBe(0)
})

it('clears the tail alias before any free and releases each node once', () => {
  const simulation = run()
  expect(simulation.frames.find(frame => frame.phase === 'clear-tail')).toMatchObject({ head: 'B1', tail: 'NULL', cur: 'NULL', releases: 0 })
  const firstFree = simulation.frames.find(frame => frame.phase === 'free')!
  expect(firstFree).toMatchObject({ head: '失效，待改寫', tail: 'NULL', cur: 'NULL', next: 'B2', releases: 1 })
  expect(firstFree.nodes[0]).toMatchObject({ status: 'freed', value: null, next: '—' })
  expect(simulation.frames.at(-2)).toMatchObject({ phase: 'return', head: 'NULL', tail: 'NULL', releases: 5 })
  expect(simulation.frames.at(-1)).toMatchObject({ phase: 'done', head: '—', tail: '—', visited: null })
})

it('handles empty lists and distinguishes zero-valued endpoints from NULL', () => {
  const empty = run({ count: 0, failAt: 1, strategy: 'scan' })
  expect(empty).toMatchObject({ values: [], first: null, last: null, attempts: 0, releases: 0, scanReads: 0, exitCode: 0, output: 'head=NULL, tail=NULL\nvisited=0\n' })
  expect(run({ sample: 'zeros' })).toMatchObject({ first: 0, last: 0, visited: 5 })
  expect(run({ count: 2, failAt: 5 })).toMatchObject({ attempts: 2, exitCode: 0 })
})

it('matches an independent array and link model across all 216 configurations', () => {
  for (const sample of Object.keys(TAIL_INSERT_SAMPLES) as TailInsertConfig['sample'][]) {
    for (let count = 0; count <= 5; count++) for (let failAt = 0; failAt <= 5; failAt++) for (const strategy of ['tracked', 'scan'] as const) {
      const failed = failAt > 0 && failAt <= count
      const accepted = failed ? failAt - 1 : count, expected = TAIL_INSERT_SAMPLES[sample].values.slice(0, accepted)
      const simulation = run({ sample, count, failAt, strategy })
      expect(simulation).toMatchObject({ values: expected, first: expected[0] ?? null, last: expected.at(-1) ?? null,
        attempts: failed ? failAt : count, releases: accepted, exitCode: failed ? 1 : 0,
        scanReads: strategy === 'scan' ? Math.max(0, accepted - 1) ** 2 : 0 })
      const appended = simulation.frames.filter(frame => frame.phase === 'appended')
      appended.forEach((frame, index) => {
        expect(frame.head).toBe('B1'); expect(frame.tail).toBe(`B${index + 1}`)
        expect(frame.nodes.map(node => node.value)).toEqual(TAIL_INSERT_SAMPLES[sample].values.slice(0, index + 1))
        expect(frame.nodes.map(node => node.next)).toEqual(frame.nodes.map((_, i) => i === index ? 'NULL' : `B${i + 2}`))
      })
      for (const frame of simulation.frames) {
        if (['link', 'scan-condition', 'scan-advance'].includes(frame.phase) && frame.last !== 'NULL') {
          expect(frame.nodes.find(node => node.id === frame.last)?.status).toBe('live')
        }
        if (frame.phase === 'free') { expect(frame.tail).toBe('NULL'); expect(frame.cur).toBe('NULL') }
      }
      expect(simulation.frames.at(-1)!.nodes.every(node => node.status === 'freed')).toBe(true)
    }
  }
})

it.each([{ count: 6 }, { count: -1 }, { failAt: 6 }, { failAt: 2.5 }, { strategy: 'other' }, { strategy: { toString: null } }, { sample: { toString: null } }])('blocks invalid controls before allocation: %j', overrides => {
  const simulation = run(overrides as Partial<TailInsertConfig>)
  expect(simulation).toMatchObject({ status: 'blocked', attempts: 0, releases: 0, output: '', exitCode: null })
  expect(simulation.frames.at(-1)).toMatchObject({ phase: 'blocked', nodes: [], head: '—', tail: '—' })
})
