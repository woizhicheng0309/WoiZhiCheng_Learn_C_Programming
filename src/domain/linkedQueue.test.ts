import { DEFAULT_LINKED_QUEUE_CONFIG, QUEUE_SCRIPTS, simulateLinkedQueue, validateLinkedQueueConfig, type LinkedQueueConfig } from './linkedQueue'
const run = (overrides: Partial<LinkedQueueConfig> = {}) => simulateLinkedQueue({ ...DEFAULT_LINKED_QUEUE_CONFIG, ...overrides })
it('interleaves FIFO operations and cleans up the final node', () => {
  const result = run()
  expect(result.operations.map(op => op.queue)).toEqual([[4], [4, 7], [7], [7, 2], [2], [], [], [9]])
  expect(result.operations.filter(op => op.operation === null).map(op => [op.success, op.value])).toEqual([[true, 4], [true, 7], [true, 2], [false, null]])
  expect(result).toMatchObject({ remaining: 1, attempts: 4, releases: 4, exitCode: 0 })
  expect(result.output).toBe('enqueue=4 ok\nenqueue=7 ok\ndequeue=4\nenqueue=2 ok\ndequeue=7\ndequeue=2\ndequeue=EMPTY\nenqueue=9 ok\nremaining=1\n')
  expect(result.frames.at(-1)).toMatchObject({ phase: 'done', front: 'NULL', rear: 'NULL', size: 0, out: null })
})
it('initializes the Queue before size, and sets both endpoints on the first insertion', () => {
  const result = run(), frames = result.frames.filter(frame => frame.opIndex === 0)
  expect(result.frames.find(f => f.phase === 'initialize')).toMatchObject({ front: 'NULL', rear: 'NULL', size: null })
  expect(result.frames.find(f => f.phase === 'size')).toMatchObject({ size: 0 })
  expect(frames.find(f => f.phase === 'allocate')).toMatchObject({ front: 'NULL', rear: 'NULL', queueRef: '&main.queue', node: 'B1', nodes: [{ value: null, next: '未初始化' }] })
  expect(frames.find(f => f.phase === 'set-front')).toMatchObject({ front: 'B1', rear: 'NULL' })
  expect(frames.find(f => f.phase === 'set-rear')).toMatchObject({ front: 'B1', rear: 'B1', nodes: [{ next: 'NULL', value: 4 }] })
})
it('links the old rear to the new node before updating rear without moving front', () => {
  const frames = run().frames.filter(f => f.opIndex === 1)
  const linked = frames.find(f => f.phase === 'check-rear')!
  expect(linked).toMatchObject({ front: 'B1', rear: 'B1', nodes: [{ next: 'B2', value: 4 }, { next: 'NULL', value: 7 }] })
  expect(frames.find(f => f.phase === 'set-rear')).toMatchObject({ front: 'B1', rear: 'B2' })
  expect(frames.some(f => f.phase === 'set-front')).toBe(false)
})
it('copies the front value and advances front while retaining a live rear on nonlast removal', () => {
  const frames = run().frames.filter(f => f.opIndex === 2)
  const read = frames.find(f => f.phase === 'read-value')!, freed = frames.find(f => f.phase === 'free')!
  expect(read).toMatchObject({ front: 'B1', rear: 'B2', node: 'B1', out: 4, outRef: '&main.value' })
  expect(frames.find(f => f.phase === 'advance-front')).toMatchObject({ front: 'B2', rear: 'B2', releases: 0 })
  expect(freed).toMatchObject({ front: 'B2', rear: 'B2', node: '失效，不可讀取', out: 4, releases: 1, nodes: [{ status: 'freed', value: null }, { status: 'live', next: 'NULL' }] })
  expect(read.nodes[0].status).toBe('live')
})
it('clears rear before freeing the last node and safely refills the empty queue', () => {
  const result = run(), frames = result.frames.filter(f => f.opIndex === 5)
  expect(frames.find(f => f.phase === 'advance-front')).toMatchObject({ front: 'NULL', rear: 'B3', node: 'B3', nodes: [{ status: 'freed' }, { status: 'freed' }, { status: 'live' }] })
  expect(frames.find(f => f.phase === 'clear-rear')).toMatchObject({ front: 'NULL', rear: 'NULL', node: 'B3', releases: 2 })
  expect(frames.find(f => f.phase === 'free')).toMatchObject({ front: 'NULL', rear: 'NULL', node: '失效，不可讀取', releases: 3 })
  expect(result.operations[7].ids).toEqual(['B4'])
  expect(result.frames.find(f => f.phase === 'returned' && f.opIndex === 7)).toMatchObject({ front: 'B4', rear: 'B4' })
})
it('distinguishes zero data from empty and preserves the output sentinel on empty', () => {
  const result = run({ script: 'zeros' })
  expect(result.frames.filter(f => f.phase === 'returned' && [1, 2].includes(f.opIndex!)).map(f => [f.result, f.out])).toEqual([[1, 0], [0, -1]])
  expect(result).toMatchObject({ remaining: 0, releases: 3, exitCode: 0 })
})
it.each([false, true])('preserves both endpoints and links after allocation failure, stop=%s', stopOnFailure => {
  const result = run({ failAt: 2, stopOnFailure })
  expect(result.frames.find(f => f.phase === 'check-node' && f.node === 'NULL')).toMatchObject({ front: 'B1', rear: 'B1', size: 1, nodes: [{ id: 'B1', next: 'NULL', value: 4 }] })
  expect(result).toMatchObject({ exitCode: 1, remaining: 1, attempts: stopOnFailure ? 2 : 4, releases: stopOnFailure ? 1 : 3 })
  if (!stopOnFailure) expect(result.output).toContain('dequeue=4\nenqueue=2 ok')
  else expect(result.output).toBe('enqueue=4 ok\nenqueue=7 failed\nremaining=1\n')
})
it('checks every configuration against an independent FIFO model and validates endpoint invariants at operation returns', () => {
  for (const script of Object.keys(QUEUE_SCRIPTS) as LinkedQueueConfig['script'][]) for (let operationCount = 0; operationCount <= 8; operationCount++) for (let failAt = 0; failAt <= 4; failAt++) for (const stopOnFailure of [false, true]) {
    const result = run({ script, operationCount, failAt, stopOnFailure }), queue: number[] = []
    let attempts = 0, allocations = 0, status = 0, output = '', index = 0
    for (const value of QUEUE_SCRIPTS[script].operations.slice(0, operationCount)) {
      let success: boolean, removed: number | null = null
      if (value === null) {
        success = queue.length > 0; removed = success ? queue.shift()! : null
        output += success ? `dequeue=${removed}\n` : 'dequeue=EMPTY\n'
      } else {
        success = ++attempts !== failAt
        if (success) { queue.push(value); allocations++ } else status = 1
        output += `enqueue=${value} ${success ? 'ok' : 'failed'}\n`
      }
      expect(result.operations[index++]).toMatchObject({ operation: value, success, value: removed, queue: [...queue] })
      if (!success && value !== null && stopOnFailure) break
    }
    expect(result).toMatchObject({ remaining: queue.length, attempts, releases: allocations, exitCode: status, output: output + `remaining=${queue.length}\n` })
    expect(result.frames.at(-1)!.nodes.every(node => node.status === 'freed')).toBe(true)
    for (const frame of result.frames) {
      expect(frame.activePart).toBe(`line-${frame.activeLine}`)
      expect(result.source.lines[frame.activeLine - 1]).toBeDefined()
      if (!['returned', 'operation', 'cleanup-size', 'summary', 'done'].includes(frame.phase)) continue
      const ids: string[] = []
      for (let id = frame.front; id !== 'NULL';) {
        expect(ids).not.toContain(id)
        const node = frame.nodes.find(n => n.id === id)!
        expect(node.status).toBe('live'); ids.push(id); id = node.next
      }
      expect(ids.length).toBe(frame.nodes.filter(n => n.status === 'live').length)
      expect(frame.rear).toBe(ids.at(-1) ?? 'NULL')
      if (frame.phase !== 'returned') expect(ids.length).toBe(frame.size)
    }
  }
})
it.each([{ script: 'bad' }, { script: { toString: null } }, { operationCount: -1 }, { operationCount: 9 }, { operationCount: 2.5 }, { failAt: 5 }, { failAt: NaN }, { stopOnFailure: 1 }])('blocks malformed settings %j', bad => {
  const config = { ...DEFAULT_LINKED_QUEUE_CONFIG, ...bad } as LinkedQueueConfig
  expect(validateLinkedQueueConfig(config).length).toBeGreaterThan(0)
  expect(simulateLinkedQueue(config)).toMatchObject({ status: 'blocked', attempts: 0, exitCode: null })
})
