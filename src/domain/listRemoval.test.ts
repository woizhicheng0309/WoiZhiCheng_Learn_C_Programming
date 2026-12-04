import { DEFAULT_LIST_REMOVAL_CONFIG, LIST_REMOVAL_SAMPLES, simulateListRemoval, type ListRemovalConfig } from './listRemoval'
const run = (overrides: Partial<ListRemovalConfig> = {}) => simulateListRemoval({ ...DEFAULT_LIST_REMOVAL_CONFIG, ...overrides })

it('unlinks the first matching head before freeing it and preserves the remaining chain', () => {
  const simulation = run()
  expect(simulation).toMatchObject({ status: 'completed', accepted: [4, 7, 4, 2, 9], values: [7, 4, 2, 9], removed: 1, remaining: 4,
    deleteReleases: 1, cleanupReleases: 4, attempts: 5, exitCode: 0 })
  const saved = simulation.frames.find(frame => frame.phase === 'save-next')!
  expect(saved).toMatchObject({ prev: 'NULL', cur: 'B1', next: 'B2', head: 'B1', tail: 'B5' })
  expect(simulation.frames.find(frame => frame.phase === 'set-head')).toMatchObject({ head: 'B2', cur: 'B1' })
  const freed = simulation.frames.find(frame => frame.phase === 'free-remove')!
  expect(freed).toMatchObject({ head: 'B2', tail: 'B5', cur: '失效，待改寫', next: 'B2' })
  expect(freed.nodes[0]).toMatchObject({ status: 'freed', value: null, next: '—' })
  expect(simulation.frames[freed.index + 1]).toMatchObject({ phase: 'advance-delete', cur: 'B2', prev: 'NULL' })
  expect(saved.nodes[0]).toMatchObject({ status: 'live', value: 4, next: 'B2' })
  expect(simulation.output).toBe('removed=1\nhead=7, tail=9\nvalue=7\nvalue=4\nvalue=2\nvalue=9\nremaining=4\n')
})

it.each([[7, 'B1', 'B3', 'B5'], [9, 'B4', 'NULL', 'B4']])('relinks around target %i and updates the tail before free when needed', (target, prev, next, tail) => {
  const simulation = run({ target })
  const relink = simulation.frames.find(frame => frame.phase === 'relink-prev')!
  expect(relink).toMatchObject({ prev, next })
  expect(relink.nodes.find(node => node.id === prev)!.next).toBe(next)
  const checked = simulation.frames.find(frame => frame.phase === 'check-tail')!
  expect(checked.tail).toBe(tail)
  expect(simulation.frames.find(frame => frame.phase === 'free-remove')!.tail).toBe(tail)
  expect(simulation.values).toEqual(LIST_REMOVAL_SAMPLES.mixed.values.filter(value => value !== target))
})

it('turns both endpoints into NULL when removing the only node', () => {
  const simulation = run({ count: 1 })
  expect(simulation).toMatchObject({ values: [], removed: 1, remaining: 0, deleteReleases: 1, cleanupReleases: 0 })
  expect(simulation.frames.find(frame => frame.phase === 'check-tail')).toMatchObject({ head: 'NULL', tail: 'NULL', prev: 'NULL', cur: 'B1' })
  expect(simulation.frames.some(frame => frame.phase === 'free-cleanup')).toBe(false)
})

it('leaves endpoints and all links unchanged when no target matches', () => {
  const simulation = run({ target: 8 })
  expect(simulation).toMatchObject({ values: LIST_REMOVAL_SAMPLES.mixed.values, removed: 0, deleteReleases: 0, cleanupReleases: 5 })
  const returned = simulation.frames.find(frame => frame.phase === 'returned')!
  expect(returned).toMatchObject({ head: 'B1', tail: 'B5', headRef: '—', tailRef: '—', cur: '—', prev: '—' })
  expect(returned.nodes.map(node => node.next)).toEqual(['B2', 'B3', 'B4', 'B5', 'NULL'])
})

it('keeps prev at the last survivor across consecutive matching head and tail nodes', () => {
  const simulation = run({ sample: 'runs', removeAll: true })
  expect(simulation).toMatchObject({ values: [7], removed: 4, remaining: 1, deleteReleases: 4, cleanupReleases: 1 })
  expect(simulation.frames.filter(frame => frame.phase === 'deleted').map(frame => [frame.prev, frame.cur])).toEqual([
    ['NULL', 'B2'], ['NULL', 'B3'], ['B3', 'B5'], ['B3', 'NULL'],
  ])
  expect(simulation.frames.find(frame => frame.phase === 'returned')).toMatchObject({ head: 'B3', tail: 'B3' })
})

it('can remove every zero-valued node without confusing zero with absence', () => {
  const simulation = run({ sample: 'zeros', target: 0, removeAll: true })
  expect(simulation).toMatchObject({ removed: 5, remaining: 0, values: [], deleteReleases: 5, cleanupReleases: 0 })
  expect(simulation.output).toBe('removed=5\nhead=NULL, tail=NULL\nremaining=0\n')
})

it.each([1, 3, 5])('deletes only from accepted nodes after construction failure %i', failAt => {
  const simulation = run({ failAt })
  expect(simulation.attempts).toBe(failAt)
  expect(simulation.accepted).toEqual(LIST_REMOVAL_SAMPLES.mixed.values.slice(0, failAt - 1))
  expect(simulation.deleteReleases + simulation.cleanupReleases).toBe(failAt - 1)
  expect(simulation.exitCode).toBe(1)
  expect(simulation.output).toContain(`append failed at index=${failAt - 1}\n`)
})

it('does not dereference or free an empty list and ignores failures not reached', () => {
  const empty = run({ count: 0, failAt: 1, removeAll: true })
  expect(empty).toMatchObject({ removed: 0, remaining: 0, attempts: 0, deleteReleases: 0, cleanupReleases: 0, exitCode: 0 })
  expect(empty.frames.some(frame => ['match', 'save-next', 'free-remove', 'free-cleanup'].includes(frame.phase))).toBe(false)
  expect(run({ count: 2, failAt: 5 })).toMatchObject({ attempts: 2, exitCode: 0 })
})

it('matches an independent array erase model and never leaves freed nodes reachable across 2880 settings', { timeout: 15000 }, () => {
  for (const sample of Object.keys(LIST_REMOVAL_SAMPLES) as ListRemovalConfig['sample'][]) {
    for (let count = 0; count <= 5; count++) for (let failAt = 0; failAt <= 5; failAt++) {
      for (let target = 0; target <= 9; target++) for (const removeAll of [false, true]) {
        const failed = failAt > 0 && failAt <= count
        const accepted = LIST_REMOVAL_SAMPLES[sample].values.slice(0, failed ? failAt - 1 : count)
        const expected: number[] = [...accepted]
        if (removeAll) { for (let i = expected.length - 1; i >= 0; i--) if (expected[i] === target) expected.splice(i, 1) }
        else { const index = expected.indexOf(target); if (index >= 0) expected.splice(index, 1) }
        const removed = accepted.length - expected.length
        const simulation = run({ sample, count, failAt, target, removeAll })
        expect(simulation).toMatchObject({ accepted, values: expected, removed, remaining: expected.length,
          deleteReleases: removed, cleanupReleases: expected.length, exitCode: failed ? 1 : 0 })
        const returned = simulation.frames.find(frame => frame.phase === 'returned')!
        const reached: number[] = [], ids = new Set<string>()
        let current = returned.head
        while (current !== 'NULL') {
          expect(ids.has(current)).toBe(false); ids.add(current)
          const node = returned.nodes.find(node => node.id === current)!
          expect(node.status).toBe('live'); reached.push(node.value!); current = node.next
        }
        expect(reached).toEqual(expected)
        expect(returned.tail).toBe(ids.size ? Array.from(ids).at(-1) : 'NULL')
        for (const frame of simulation.frames.filter(frame => frame.phase === 'free-remove')) {
          for (const pointer of [frame.head, frame.tail, frame.prev, frame.next]) {
            if (pointer !== 'NULL') expect(frame.nodes.find(node => node.id === pointer)?.status).toBe('live')
          }
        }
        expect(simulation.frames.at(-1)!.nodes.every(node => node.status === 'freed')).toBe(true)
      }
    }
  }
})

it.each([{ count: 6 }, { count: -1 }, { failAt: 6 }, { target: 10 }, { target: 1.5 }, { removeAll: 'true' }, { sample: { toString: null } }])('blocks malformed controls before construction: %j', overrides => {
  const simulation = run(overrides as Partial<ListRemovalConfig>)
  expect(simulation).toMatchObject({ status: 'blocked', attempts: 0, deleteReleases: 0, cleanupReleases: 0, output: '', exitCode: null })
  expect(simulation.frames.at(-1)).toMatchObject({ phase: 'blocked', nodes: [], head: '—', tail: '—' })
})
