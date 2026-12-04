import { DEFAULT_LINKED_LIST_CONFIG, LINKED_LIST_SAMPLES, simulateLinkedList, type LinkedListConfig } from './linkedList'
const run = (overrides: Partial<LinkedListConfig> = {}) => simulateLinkedList({ ...DEFAULT_LINKED_LIST_CONFIG, ...overrides })

it('initializes nodes separately and prepends without losing the existing chain', () => {
  const simulation = run()
  const allocated = simulation.frames.find(frame => frame.phase === 'allocated')!
  expect(allocated.nodes).toEqual([{ id: 'B1', value: null, next: '未初始化', status: 'live' }])
  expect(simulation.frames.find(frame => frame.phase === 'set-value')!.nodes[0]).toMatchObject({ value: 4, next: '未初始化' })
  const secondLink = simulation.frames.filter(frame => frame.phase === 'linked')[1]
  expect(secondLink).toMatchObject({ head: 'B2', node: 'B2' })
  expect(secondLink.nodes).toEqual([{ id: 'B1', value: 4, next: 'NULL', status: 'live' }, { id: 'B2', value: 7, next: 'B1', status: 'live' }])
  expect(simulation).toMatchObject({ status: 'completed', builtValues: [9, 2, 4, 7, 4], traversed: [9, 2, 4, 7, 4], visited: 5, sum: 26, attempts: 5, releases: 5, exitCode: 0 })
  expect(simulation.output).toBe('value=9\nvalue=2\nvalue=4\nvalue=7\nvalue=4\nvisited=5, sum=26\n')
  expect(allocated.nodes[0].value).toBeNull()
})

it('keeps head unchanged during traversal and frees every node after an early stop', () => {
  const simulation = run({ stopAtTarget: true, target: 4 })
  expect(simulation).toMatchObject({ traversed: [9, 2, 4], visited: 3, sum: 15, releases: 5, exitCode: 0 })
  expect(simulation.frames.find(frame => frame.phase === 'walk-done')).toMatchObject({ head: 'B5', cur: 'B3', releases: 0 })
  expect(simulation.frames.find(frame => frame.phase === 'clear-cur')).toMatchObject({ cur: 'NULL', head: 'B5' })
  expect(simulation.frames.filter(frame => frame.phase === 'save-next').map(frame => frame.head)).toEqual(['B5', 'B4', 'B3', 'B2', 'B1'])
})

it('saves the next pointer before free and rewrites the invalid head without reading it', () => {
  const simulation = run({ count: 2 })
  const saved = simulation.frames.find(frame => frame.phase === 'save-next')!
  expect(saved).toMatchObject({ head: 'B2', next: 'B1', cur: 'NULL', releases: 0 })
  const freed = simulation.frames[saved.index + 1]
  expect(freed).toMatchObject({ phase: 'free', head: '失效，待改寫', next: 'B1', releases: 1 })
  expect(freed.nodes[1]).toEqual({ id: 'B2', value: null, next: '—', status: 'freed' })
  expect(simulation.frames[saved.index + 2]).toMatchObject({ phase: 'cleanup-advance', head: 'B1', next: 'B1' })
  expect(simulation.source.lines[freed.activeLine - 1].code).toContain('free(head);')
  expect(simulation.frames.at(-1)).toMatchObject({ phase: 'done', head: '—', cur: '—', node: '—', next: '—', visited: null, sum: null, releases: 2 })
})

it.each([1, 3, 5])('traverses and frees only nodes accepted before allocation failure %i', failAt => {
  const simulation = run({ failAt })
  const expected = LINKED_LIST_SAMPLES.mixed.values.slice(0, failAt - 1).reverse()
  expect(simulation).toMatchObject({ builtValues: expected, traversed: expected, attempts: failAt, releases: failAt - 1, exitCode: 1 })
  expect(simulation.output).toContain(`allocation failed at index=${failAt - 1}\n`)
  const failed = simulation.frames.find(frame => frame.phase === 'failed')!
  expect(failed).toMatchObject({ head: failAt === 1 ? 'NULL' : `B${failAt - 1}`, node: 'NULL' })
  expect(failed.nodes).toHaveLength(failAt - 1)
})

it('handles an empty list with no allocation, dereference, or free', () => {
  const simulation = run({ count: 0, failAt: 1, stopAtTarget: true })
  expect(simulation).toMatchObject({ attempts: 0, releases: 0, visited: 0, sum: 0, exitCode: 0, output: 'visited=0, sum=0\n' })
  expect(simulation.frames.some(frame => frame.phase === 'print' || frame.phase === 'save-next' || frame.phase === 'free')).toBe(false)
})

it('treats zero as a value and lets a missing target reach NULL', () => {
  expect(run({ sample: 'zeros', stopAtTarget: true, target: 0 })).toMatchObject({ visited: 1, sum: 0, releases: 5 })
  const missing = run({ stopAtTarget: true, target: 8 })
  expect(missing).toMatchObject({ visited: 5, sum: 26, releases: 5 })
  expect(missing.frames.find(frame => frame.phase === 'walk-done')).toMatchObject({ cur: 'NULL', head: 'B5' })
  expect(run({ count: 2, failAt: 5 })).toMatchObject({ attempts: 2, exitCode: 0 })
})

it('matches an independent reversed-array model across all 2160 configurations', { timeout: 15000 }, () => {
  for (const sample of Object.keys(LINKED_LIST_SAMPLES) as LinkedListConfig['sample'][]) {
    for (let count = 0; count <= 5; count++) for (let failAt = 0; failAt <= 5; failAt++) {
      for (const stopAtTarget of [false, true]) for (let target = 0; target <= 9; target++) {
        const failed = failAt > 0 && failAt <= count
        const built = LINKED_LIST_SAMPLES[sample].values.slice(0, failed ? failAt - 1 : count).reverse()
        const match = built.findIndex(value => value === target)
        const traversed = stopAtTarget && match >= 0 ? built.slice(0, match + 1) : built
        const simulation = run({ sample, count, failAt, stopAtTarget, target })
        expect(simulation).toMatchObject({ builtValues: built, traversed, visited: traversed.length,
          sum: traversed.reduce<number>((sum, value) => sum + value, 0), attempts: failed ? failAt : count,
          releases: built.length, exitCode: failed ? 1 : 0 })
        const final = simulation.frames.at(-1)!
        expect(final.nodes.every(node => node.status === 'freed' && node.value === null && node.next === '—')).toBe(true)
        for (const frame of simulation.frames) {
          if (frame.phase === 'print') {
            const current = frame.nodes.find(node => node.id === frame.cur)!
            expect(current.status).toBe('live'); expect(current.value).not.toBeNull()
          }
          if (frame.phase === 'save-next') {
            const head = frame.nodes.find(node => node.id === frame.head)!
            expect(head.status).toBe('live'); expect(frame.next).toBe(head.next)
          }
        }
      }
    }
  }
})

it.each([{ count: -1 }, { count: 6 }, { failAt: 6 }, { failAt: 1.5 }, { target: 10 }, { stopAtTarget: 'true' }, { sample: { toString: null } }])('blocks invalid controls before allocating: %j', overrides => {
  const simulation = run(overrides as Partial<LinkedListConfig>)
  expect(simulation).toMatchObject({ status: 'blocked', attempts: 0, releases: 0, output: '', exitCode: null })
  expect(simulation.frames.at(-1)).toMatchObject({ phase: 'blocked', nodes: [], head: '—' })
})
