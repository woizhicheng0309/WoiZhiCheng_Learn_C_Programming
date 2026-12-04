import { DEFAULT_LINKED_STACK_CONFIG, STACK_SCRIPTS, simulateLinkedStack, validateLinkedStackConfig, type LinkedStackConfig } from './linkedStack'
const run = (overrides: Partial<LinkedStackConfig> = {}) => simulateLinkedStack({ ...DEFAULT_LINKED_STACK_CONFIG, ...overrides })
it('interleaves LIFO operations and cleans up the last pushed node', () => {
  const result = run()
  expect(result.operations.map(op => op.stack)).toEqual([[4], [7, 4], [4], [2, 4], [4], [], [], [9]])
  expect(result.operations.filter(op => op.operation === null).map(op => [op.success, op.value])).toEqual([[true, 7], [true, 2], [true, 4], [false, null]])
  expect(result).toMatchObject({ remaining: 1, attempts: 4, releases: 4, exitCode: 0 })
  expect(result.output).toBe('push=4 ok\npush=7 ok\npop=7\npush=2 ok\npop=2\npop=4\npop=EMPTY\npush=9 ok\nremaining=1\n')
  expect(result.frames.at(-1)).toMatchObject({ phase: 'done', top: 'NULL', size: 0, out: null })
})
it('initializes the new node and preserves the old top until linking is ready', () => {
  expect(run().frames.find(frame => frame.phase === 'initialize')).toMatchObject({ top: 'NULL', size: null })
  expect(run().frames.find(frame => frame.phase === 'size')).toMatchObject({ size: 0 })
  const frames = run().frames.filter(frame => frame.opIndex === 1)
  expect(frames.find(f => f.phase === 'allocate')).toMatchObject({ top: 'B1', node: 'B2', nodes: [{ value: 4 }, { value: null, next: '未初始化' }] })
  expect(frames.find(f => f.phase === 'set-next')).toMatchObject({ top: 'B1', nodes: [{ next: 'NULL' }, { next: 'B1', value: 7 }] })
  expect(frames.find(f => f.phase === 'set-top')).toMatchObject({ top: 'B2', size: 1 })
})
it('copies data and detaches a node before freeing without reading an invalid pointer', () => {
  const frames = run().frames.filter(frame => frame.opIndex === 2)
  const read = frames.find(f => f.phase === 'read-value')!, advance = frames.find(f => f.phase === 'advance-top')!, freed = frames.find(f => f.phase === 'free')!
  expect(read).toMatchObject({ top: 'B2', node: 'B2', out: 7, outRef: '&main.value' })
  expect(advance).toMatchObject({ top: 'B1', node: 'B2', releases: 0 })
  expect(freed).toMatchObject({ top: 'B1', node: '失效，不可讀取', out: 7, releases: 1, nodes: [{ status: 'live' }, { status: 'freed', value: null, next: '不可存取' }] })
  expect(read.nodes[1].status).toBe('live')
  expect(run().operations[3].ids).toEqual(['B3', 'B1'])
})
it('separates zero data from empty status and leaves the output object unchanged on empty', () => {
  const result = run({ script: 'zeros' })
  const returns = result.frames.filter(f => f.phase === 'returned' && [1, 2].includes(f.opIndex!))
  expect(returns.map(f => [f.result, f.out])).toEqual([[1, 0], [0, -1]])
  expect(result.operations.filter(op => op.operation === null).map(op => op.success)).toEqual([true, false, true, true, false])
  expect(result).toMatchObject({ remaining: 0, releases: 3, exitCode: 0 })
})
it.each([false, true])('preserves prior nodes after failed push, stopOnFailure=%s', stopOnFailure => {
  const result = run({ failAt: 2, stopOnFailure })
  const failed = result.frames.find(f => f.phase === 'check-node' && f.node === 'NULL')!
  expect(failed).toMatchObject({ top: 'B1', size: 1, nodes: [{ id: 'B1', next: 'NULL', value: 4 }] })
  expect(result).toMatchObject({ exitCode: 1, remaining: 1, attempts: stopOnFailure ? 2 : 4, releases: stopOnFailure ? 1 : 3 })
  if (!stopOnFailure) expect(result.output).toContain('pop=4\npush=2 ok')
  else expect(result.output).toBe('push=4 ok\npush=7 failed\nremaining=1\n')
})
it('validates all supported configurations against an independent stack model', () => {
  for (const script of Object.keys(STACK_SCRIPTS) as LinkedStackConfig['script'][]) for (let operationCount = 0; operationCount <= 8; operationCount++) for (let failAt = 0; failAt <= 4; failAt++) for (const stopOnFailure of [false, true]) {
    const result = run({ script, operationCount, failAt, stopOnFailure }), stack: number[] = []
    let attempts = 0, allocations = 0, status = 0, output = '', index = 0
    for (const value of STACK_SCRIPTS[script].operations.slice(0, operationCount)) {
      let success: boolean, popped: number | null = null
      if (value === null) {
        success = stack.length > 0; popped = success ? stack.shift()! : null
        output += success ? `pop=${popped}\n` : 'pop=EMPTY\n'
      } else {
        success = ++attempts !== failAt
        if (success) { stack.unshift(value); allocations++ } else status = 1
        output += `push=${value} ${success ? 'ok' : 'failed'}\n`
      }
      expect(result.operations[index++]).toMatchObject({ operation: value, success, value: popped, stack: [...stack] })
      if (!success && value !== null && stopOnFailure) break
    }
    expect(result).toMatchObject({ remaining: stack.length, attempts, releases: allocations, exitCode: status, output: output + `remaining=${stack.length}\n` })
    expect(result.frames.at(-1)!.nodes.every(node => node.status === 'freed')).toBe(true)
    for (const frame of result.frames) {
      expect(frame.activeLine).toBeGreaterThan(0)
      expect(frame.activeLine).toBeLessThanOrEqual(result.source.lines.length)
      expect(frame.activePart).toBe(`line-${frame.activeLine}`)
    }
  }
})
it.each([{ script: 'bad' }, { script: { toString: null } }, { operationCount: -1 }, { operationCount: 9 }, { operationCount: 2.5 }, { failAt: 5 }, { failAt: NaN }, { stopOnFailure: 1 }])('blocks invalid configuration %j before allocation', bad => {
  const config = { ...DEFAULT_LINKED_STACK_CONFIG, ...bad } as LinkedStackConfig
  expect(validateLinkedStackConfig(config).length).toBeGreaterThan(0)
  expect(simulateLinkedStack(config)).toMatchObject({ status: 'blocked', attempts: 0, exitCode: null })
})
