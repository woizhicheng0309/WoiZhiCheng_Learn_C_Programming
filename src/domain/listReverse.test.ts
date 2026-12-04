import { DEFAULT_LIST_REVERSE_CONFIG, LIST_REVERSE_SAMPLES, simulateListReverse, type ListReverseConfig, type ListReverseFrame } from './listReverse'
const run = (overrides: Partial<ListReverseConfig> = {}) => simulateListReverse({ ...DEFAULT_LIST_REVERSE_CONFIG, ...overrides })
function chain(frame: ListReverseFrame, start: string) {
  const ids: string[] = []
  let current = start
  while (current !== 'NULL') {
    expect(ids).not.toContain(current)
    const node = frame.nodes.find(node => node.id === current)!
    expect(node.status).toBe('live'); ids.push(current); current = node.next
  }
  return ids
}

it('reverses links and endpoint identities without changing values or allocating during reversal', () => {
  const simulation = run()
  expect(simulation).toMatchObject({ status: 'completed', accepted: [4, 7, 4, 2, 9], passValues: [[9, 2, 4, 7, 4]],
    passIds: [['B5', 'B4', 'B3', 'B2', 'B1']], attempts: 5, releases: 5, rewrites: 5, exitCode: 0 })
  const returned = simulation.frames.find(frame => frame.phase === 'returned')!
  expect(returned).toMatchObject({ head: 'B5', tail: 'B1', releases: 0, headRef: '—', tailRef: '—', oldHead: '—' })
  expect(returned.nodes.map(node => node.value)).toEqual([4, 7, 4, 2, 9])
  expect(returned.nodes.map(node => node.next)).toEqual(['NULL', 'B1', 'B2', 'B3', 'B4'])
  expect(simulation.output).toBe('pass=1\nhead=9, tail=4\nvalue=9\nvalue=2\nvalue=4\nvalue=7\nvalue=4\nvisited=5\n')
})

it('preserves the original next before rewriting and marks both segments accurately between assignments', () => {
  const simulation = run()
  const saved = simulation.frames.find(frame => frame.phase === 'save-next')!
  expect(saved).toMatchObject({ prev: 'NULL', cur: 'B1', next: 'B2', oldHead: 'B1', processed: 'NULL', unprocessed: 'B1' })
  const linked = simulation.frames[saved.index + 1]
  expect(linked).toMatchObject({ phase: 'reverse-link', prev: 'NULL', cur: 'B1', next: 'B2', processed: 'B1', unprocessed: 'B2' })
  expect(chain(linked, linked.processed)).toEqual(['B1'])
  expect(chain(linked, linked.unprocessed)).toEqual(['B2', 'B3', 'B4', 'B5'])
  expect(simulation.frames[saved.index + 2]).toMatchObject({ prev: 'B1', cur: 'B1', unprocessed: 'B2' })
  expect(simulation.frames[saved.index + 3]).toMatchObject({ prev: 'B1', cur: 'B2', unprocessed: 'B2' })
  expect(simulation.frames[saved.index + 4]).toMatchObject({ phase: 'iteration', next: '—' })
  expect(saved.nodes[0].next).toBe('B2')
  expect(linked.nodes[0].next).toBe('NULL')
})

it('updates head after the loop and then adopts the original head as tail', () => {
  const simulation = run()
  const newHead = simulation.frames.find(frame => frame.phase === 'new-head')!
  expect(newHead).toMatchObject({ cur: 'NULL', prev: 'B5', head: 'B5', tail: 'B5', oldHead: 'B1' })
  expect(simulation.frames[newHead.index + 1]).toMatchObject({ phase: 'new-tail', head: 'B5', tail: 'B1' })
  expect(simulation.source.lines[newHead.activeLine - 1].code).toContain('*head = prev;')
})

it('restores every node identity and link when reversing twice and waits to reveal the final prediction', () => {
  const simulation = run({ reverseTwice: true })
  expect(simulation.passIds).toEqual([['B5', 'B4', 'B3', 'B2', 'B1'], ['B1', 'B2', 'B3', 'B4', 'B5']])
  expect(simulation.passValues[1]).toEqual(LIST_REVERSE_SAMPLES.mixed.values)
  const summaries = simulation.frames.filter(frame => frame.phase === 'pass-summary')
  expect(summaries.map(frame => frame.revealed)).toEqual([false, true])
  expect(summaries[1].nodes.map(node => node.next)).toEqual(['B2', 'B3', 'B4', 'B5', 'NULL'])
  expect(simulation).toMatchObject({ attempts: 5, rewrites: 10, releases: 5 })
})

it('keeps distinct node identities even when every value is equal', () => {
  const simulation = run({ sample: 'zeros', reverseTwice: true })
  expect(simulation.passValues).toEqual([[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]])
  expect(simulation.passIds[0]).toEqual(['B5', 'B4', 'B3', 'B2', 'B1'])
  expect(simulation.passIds[1]).toEqual(['B1', 'B2', 'B3', 'B4', 'B5'])
})

it.each([1, 3, 5])('reverses only accepted nodes after allocation failure %i', failAt => {
  const simulation = run({ failAt })
  const accepted = LIST_REVERSE_SAMPLES.mixed.values.slice(0, failAt - 1)
  expect(simulation).toMatchObject({ accepted, passValues: [[...accepted].reverse()], attempts: failAt, releases: accepted.length, exitCode: 1 })
  expect(simulation.output).toContain(`append failed at index=${failAt - 1}\n`)
})

it.each([0, 1])('handles %i nodes without losing NULL endpoints or making a cycle', count => {
  const simulation = run({ count, reverseTwice: true })
  expect(simulation).toMatchObject({ attempts: count, releases: count, rewrites: count * 2, exitCode: 0 })
  for (const frame of simulation.frames.filter(frame => frame.phase === 'returned')) {
    expect(frame).toMatchObject({ head: count ? 'B1' : 'NULL', tail: count ? 'B1' : 'NULL' })
    if (count) expect(frame.nodes[0].next).toBe('NULL')
  }
})

it('matches array reversal and partitions every live node into two acyclic segments across 216 settings', () => {
  for (const sample of Object.keys(LIST_REVERSE_SAMPLES) as ListReverseConfig['sample'][]) {
    for (let count = 0; count <= 5; count++) for (let failAt = 0; failAt <= 5; failAt++) for (const reverseTwice of [false, true]) {
      const failed = failAt > 0 && failAt <= count
      const accepted = LIST_REVERSE_SAMPLES[sample].values.slice(0, failed ? failAt - 1 : count)
      const originalIds = accepted.map((_, index) => `B${index + 1}`)
      const simulation = run({ sample, count, failAt, reverseTwice })
      expect(simulation).toMatchObject({ accepted, passValues: reverseTwice ? [[...accepted].reverse(), accepted] : [[...accepted].reverse()],
        passIds: reverseTwice ? [[...originalIds].reverse(), originalIds] : [[...originalIds].reverse()],
        attempts: failed ? failAt : count, releases: accepted.length, rewrites: accepted.length * (reverseTwice ? 2 : 1), exitCode: failed ? 1 : 0 })
      for (const frame of simulation.frames.filter(frame => frame.context === 'reverse')) {
        expect(frame.releases).toBe(0)
        expect(frame.nodes.map(node => node.value)).toEqual(accepted)
        expect(frame.nodes.every(node => node.status === 'live')).toBe(true)
        if (frame.processed !== '—' && frame.unprocessed !== '—') {
          const processed = chain(frame, frame.processed), unprocessed = chain(frame, frame.unprocessed)
          expect(processed.filter(id => unprocessed.includes(id))).toEqual([])
          expect([...processed, ...unprocessed].sort()).toEqual(originalIds)
        }
      }
      expect(simulation.frames.at(-1)!.nodes.every(node => node.status === 'freed')).toBe(true)
    }
  }
})

it.each([{ count: 6 }, { count: -1 }, { failAt: 6 }, { failAt: 0.5 }, { reverseTwice: 'true' }, { sample: { toString: null } }])('blocks malformed controls before construction: %j', overrides => {
  const simulation = run(overrides as Partial<ListReverseConfig>)
  expect(simulation).toMatchObject({ status: 'blocked', attempts: 0, releases: 0, output: '', exitCode: null })
  expect(simulation.frames.at(-1)).toMatchObject({ phase: 'blocked', nodes: [], head: '—' })
})
