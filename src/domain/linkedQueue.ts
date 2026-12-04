import { DEFAULT_LINKED_QUEUE_CONFIG, QUEUE_SCRIPTS, validateLinkedQueueConfig, type LinkedQueueConfig } from './linkedQueueConfig'
import type { LinkedListNode } from './linkedList'
export * from './linkedQueueConfig'
export function buildLinkedQueueSource(config: LinkedQueueConfig = DEFAULT_LINKED_QUEUE_CONFIG) {
  const safe = validateLinkedQueueConfig(config).length ? DEFAULT_LINKED_QUEUE_CONFIG : config
  const statements = [
    ['stdio', '#include <stdio.h>'], ['stdlib', '#include <stdlib.h>'],
    ['type', 'typedef struct Node { int value; struct Node *next; } Node;'],
    ['queue-type', 'typedef struct { Node *front; Node *rear; } Queue;'],
    ['op-type', 'typedef struct { int enqueue; int value; } Operation;'],
    ['allocator', 'static Node *new_node(void) {'], ['attempt-static', '  static int attempt = 0;'], ['attempt', '  ++attempt;'],
    ['inject', `  if (attempt == ${safe.failAt}) return NULL; /* teaching: injected failure */`],
    ['malloc', '  return malloc(sizeof(Node));'], ['allocator-end', '}'],
    ['enqueue', 'static int enqueue(Queue *q, int value) {'], ['allocate', '  Node *node = new_node();'],
    ['check-node', '  if (node == NULL) return 0;'], ['set-value', '  node->value = value;'],
    ['set-next', '  node->next = NULL;'], ['check-rear', '  if (q->rear != NULL) q->rear->next = node;'], ['set-front', '  else q->front = node;'], ['set-rear', '  q->rear = node;'], ['enqueue-return', '  return 1;'], ['enqueue-end', '}'],
    ['dequeue', 'static int dequeue(Queue *q, int *out) {'], ['empty', '  if (q->front == NULL) return 0;'],
    ['save-node', '  Node *node = q->front;'], ['read-value', '  *out = node->value;'],
    ['advance-front', '  q->front = node->next;'], ['clear-rear', '  if (q->front == NULL) q->rear = NULL;'], ['free', '  free(node);'], ['dequeue-return', '  return 1;'], ['dequeue-end', '}'],
    ['main', 'int main(void) {'], ['operations', `  const Operation ops[8] = {${QUEUE_SCRIPTS[safe.script].operations.map(value => value === null ? '{0, 0}' : `{1, ${value}}`).join(', ')}};`],
    ['count', `  const size_t count = ${safe.operationCount};`], ['initialize', '  Queue queue = {NULL, NULL};'],
    ['size', '  size_t size = 0;'], ['status', '  int status = 0;'],
    ['loop', '  for (size_t i = 0; i < count; ++i) {'], ['out-init', '    int value = -1;'],
    ['which', '    if (ops[i].enqueue) {'], ['call-enqueue', '      if (enqueue(&queue, ops[i].value)) {'],
    ['enqueue-size', '        ++size;'], ['enqueue-output', '        printf("enqueue=%d ok\\n", ops[i].value);'],
    ['enqueue-else', '      } else {'], ['enqueue-failed', '        printf("enqueue=%d failed\\n", ops[i].value);'],
    ['failed-status', '        status = 1;'], ['failure-policy', `        if (${safe.stopOnFailure ? 1 : 0}) break; /* stop after failed enqueue? */`],
    ['enqueue-branch-end', '      }'], ['dequeue-else', '    } else {'], ['call-dequeue', '      if (dequeue(&queue, &value)) {'],
    ['dequeue-size', '        --size;'], ['dequeue-output', '        printf("dequeue=%d\\n", value);'], ['empty-else', '      } else {'],
    ['empty-output', '        puts("dequeue=EMPTY");'], ['dequeue-branch-end', '      }'], ['which-end', '    }'], ['scope-end', '  }'],
    ['summary', '  printf("remaining=%zu\\n", size);'], ['cleanup-scope', '  {'], ['discarded', '    int discarded = -1;'],
    ['cleanup', '    while (dequeue(&queue, &discarded)) {'], ['cleanup-size', '      --size;'], ['cleanup-loop-end', '    }'],
    ['cleanup-end', '  }'], ['return', '  return status;'], ['main-end', '}'],
  ] as const
  type Location = typeof statements[number][0]
  const locations = Object.fromEntries(statements.map(([key], index) => [key, index + 1])) as Record<Location, number>
  const lines = statements.map(([, code], index) => ({ lineNumber: index + 1, code }))
  return { locations, lines, sourceText: lines.map(line => line.code).join('\n') }
}
type Location = keyof ReturnType<typeof buildLinkedQueueSource>['locations']
export interface LinkedQueueFrame {
  index: number; phase: Location | 'prepare' | 'blocked' | 'returned' | 'operation' | 'done'
  activeLine: number; activePart: string; explanation: string
  nodes: readonly Readonly<LinkedListNode>[]
  context: 'main' | 'enqueue' | 'dequeue' | 'cleanup'
  front: string; rear: string; queueRef: string; node: string; outRef: string
  argument: number | null; out: number | null; result: number | null
  opIndex: number | null; size: number | null; attempts: number; releases: number
  output: string; revealed: boolean; exitCode: number | null
}
export interface QueueOperationResult { operation: number | null; success: boolean; value: number | null; queue: number[]; ids: string[] }
export function simulateLinkedQueue(config: LinkedQueueConfig = DEFAULT_LINKED_QUEUE_CONFIG) {
  const source = buildLinkedQueueSource(config), issues = validateLinkedQueueConfig(config)
  const frames: LinkedQueueFrame[] = [], nodes: LinkedListNode[] = [], operations: QueueOperationResult[] = []
  const state: Omit<LinkedQueueFrame, 'index' | 'phase' | 'activeLine' | 'activePart' | 'explanation'> = {
    nodes, context: 'main', front: '—', rear: '—', queueRef: '—', node: '—', outRef: '—', argument: null, out: null, result: null,
    opIndex: null, size: null, attempts: 0, releases: 0, output: '', revealed: false, exitCode: null,
  }
  let status = 0, remaining = 0
  const add = (phase: LinkedQueueFrame['phase'], location: Location, explanation: string) => {
    const activeLine = source.locations[location]
    frames.push({ ...state, nodes: nodes.map(node => ({ ...node })), index: frames.length,
      phase, activeLine, activePart: `line-${activeLine}`, explanation })
  }
  const getNode = (id: string) => nodes.find(node => node.id === id)!
  const chain = () => {
    const ids: string[] = []
    for (let id = state.front; id !== 'NULL'; id = getNode(id).next) ids.push(id)
    return ids
  }
  const result = (completed: boolean) => ({ source, frames, operations, remaining, attempts: state.attempts, releases: state.releases,
    output: state.output, exitCode: state.exitCode, status: completed ? 'completed' as const : 'blocked' as const, message: issues.join(' ') })
  add('prepare', 'main', '佇列從 rear 加入、front 取出，先進先出。dequeue 的回傳狀態與取出的整數分開。')
  if (issues.length) { add('blocked', 'main', issues.join(' ')); return result(false) }
  state.front = 'NULL'; state.rear = 'NULL'; add('initialize', 'initialize', '初始化 queue，front 與 rear 都是 NULL。')
  state.size = 0; add('size', 'size', '接著宣告 size 並初始化為 0。')
  for (const [i, operation] of QUEUE_SCRIPTS[config.script].operations.slice(0, config.operationCount).entries()) {
    state.opIndex = i; state.out = -1; state.result = null
    add('out-init', 'out-init', '這次操作的 main.value 先設為 -1；dequeue 失敗時不會改寫它。')
    let success: boolean
    if (operation !== null) {
      state.context = 'enqueue'; state.queueRef = '&main.queue'; state.argument = operation
      add('call-enqueue', 'call-enqueue', `enqueue(&queue, ${operation}) 傳入 Queue 物件的位址。`)
      state.attempts++; success = state.attempts !== config.failAt
      if (!success) state.node = 'NULL'
      else {
        state.node = `B${nodes.length + 1}`
        nodes.push({ id: state.node, value: null, next: '未初始化', status: 'live' })
      }
      add('allocate', 'allocate', success ? '取得新節點，成員尚未初始化；原 front 保持不變。' : '配置失敗得到 NULL，原 front、rear 與連結保持不變。')
      add('check-node', 'check-node', success ? 'node 不是 NULL，可以初始化。' : 'node 是 NULL，直接回傳 0，不解參照。')
      if (success) {
        getNode(state.node).value = operation; add('set-value', 'set-value', '初始化新節點的 value。')
        getNode(state.node).next = 'NULL'; add('set-next', 'set-next', '新節點將成為尾端，先把 next 設為 NULL。')
        if (state.rear !== 'NULL') {
          getNode(state.rear).next = state.node; add('check-rear', 'check-rear', '非空佇列：把原 rear 的 next 接到新節點。')
        } else {
          add('check-rear', 'check-rear', '空佇列：rear 是 NULL，改走設定 front 的分支。')
          state.front = state.node; add('set-front', 'set-front', '第一個節點也成為 front；rear 尚待下一步指定。')
        }
        state.rear = state.node; add('set-rear', 'set-rear', '更新 rear 為新節點；front 與 rear 的連結關係恢復完整。')
        state.result = 1; add('enqueue-return', 'enqueue-return', '成功回傳 1，函式區域變數即將離開作用域。')
      } else state.result = 0
    } else {
      state.context = 'dequeue'; state.queueRef = '&main.queue'; state.outRef = '&main.value'
      add('call-dequeue', 'call-dequeue', 'dequeue 接收 Queue 物件與輸出整數的位址。')
      success = state.front !== 'NULL'
      add('empty', 'empty', success ? '佇列非空，才可存取前端節點。' : '空佇列直接回傳 0，main.value 保持 -1。')
      if (success) {
        state.node = state.front; add('save-node', 'save-node', 'node 保存原前端，稍後負責釋放。')
        state.out = getNode(state.node).value; add('read-value', 'read-value', '透過 *out 複製資料；即使資料是 0，也能成功取出。')
        state.front = getNode(state.node).next; add('advance-front', 'advance-front', '先把 queue.front 接到下一節點，原節點仍有效。')
        if (state.front === 'NULL') state.rear = 'NULL'
        add('clear-rear', 'clear-rear', state.front === 'NULL' ? '取出最後一個節點，釋放前先把 rear 也設為 NULL。' : 'front 仍非空，rear 保持指向尾端。')
        const removed = getNode(state.node); removed.status = 'freed'; removed.value = null; removed.next = '不可存取'
        state.releases++; state.node = '失效，不可讀取'; add('free', 'free', '釋放原節點；node 的值已失效，後續不再讀取它。')
        state.result = 1; add('dequeue-return', 'dequeue-return', '回傳成功狀態 1；資料已安全複製到 main.value。')
      } else state.result = 0
    }
    state.context = 'main'; state.queueRef = '—'; state.outRef = '—'; state.node = '—'; state.argument = null
    add('returned', operation === null ? 'call-dequeue' : 'call-enqueue', `回到 main，依函式回傳的 ${state.result} 選擇分支。`)
    if (operation !== null) {
      if (success) {
        state.size++; add('enqueue-size', 'enqueue-size', '只有 enqueue 成功才增加 size。')
        state.output += `enqueue=${operation} ok\n`; add('enqueue-output', 'enqueue-output', '輸出成功加入的資料。')
      } else {
        state.output += `enqueue=${operation} failed\n`; add('enqueue-failed', 'enqueue-failed', '配置失敗與空佇列是不同情況。')
        status = 1; add('failed-status', 'failed-status', '記錄配置失敗，程式最後回傳 1。')
        add('failure-policy', 'failure-policy', config.stopOnFailure ? '選做：停止後續操作，再清理仍存在的節點。' : '繼續後續操作，仍可取出先前成功加入的資料。')
      }
    } else if (success) {
      state.size--; add('dequeue-size', 'dequeue-size', '只有 dequeue 成功才減少 size。')
      state.output += `dequeue=${state.out}\n`; add('dequeue-output', 'dequeue-output', '依成功狀態輸出資料，不拿資料值判斷是否為空。')
    } else { state.output += 'dequeue=EMPTY\n'; add('empty-output', 'empty-output', '回傳 0 表示空佇列，size 不變，程式仍可繼續。') }
    const ids = chain()
    operations.push({ operation, success, value: operation === null && success ? state.out : null, ids, queue: ids.map(id => getNode(id).value!) })
    state.out = null; state.result = null; state.opIndex = null
    add('operation', 'scope-end', '這次迴圈結束，區域 value 離開作用域；觀察 front 所串起的佇列。')
    if (!success && operation !== null && config.stopOnFailure) break
  }
  remaining = state.size; state.output += `remaining=${remaining}\n`; state.revealed = true
  add('summary', 'summary', '輸出操作結束時的剩餘筆數，之後統一清理。')
  state.context = 'cleanup'; state.out = -1; add('discarded', 'discarded', '清理用 discarded 先設為 -1；重用已展開的 dequeue 函式。')
  while (state.front !== 'NULL') {
    const node = getNode(state.front); state.out = node.value; state.front = node.next
    if (state.front === 'NULL') state.rear = 'NULL'
    node.status = 'freed'; node.value = null; node.next = '不可存取'; state.releases++
    add('cleanup', 'cleanup', '清理時一次 dequeue 呼叫視為一步：複製資料、更新 front 與必要的 rear、釋放節點，回傳 1。')
    state.size--; add('cleanup-size', 'cleanup-size', '清理成功後減少 size。')
  }
  add('cleanup', 'cleanup', '最後一次 dequeue 遇到空佇列，回傳 0，discarded 不變；結束清理迴圈。')
  state.out = null; state.context = 'main'; add('cleanup-end', 'cleanup-end', '清理區塊結束，discarded 離開作用域，front 與 rear 都為 NULL。')
  state.exitCode = status; add('return', 'return', '程式回傳配置結果；空佇列取出不視為配置錯誤。')
  add('done', 'main-end', '所有成功配置的節點均已釋放。')
  return result(true)
}
