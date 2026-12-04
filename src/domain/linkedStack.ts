import { DEFAULT_LINKED_STACK_CONFIG, STACK_SCRIPTS, validateLinkedStackConfig, type LinkedStackConfig } from './linkedStackConfig'
import type { LinkedListNode } from './linkedList'
export * from './linkedStackConfig'
export function buildLinkedStackSource(config: LinkedStackConfig = DEFAULT_LINKED_STACK_CONFIG) {
  const safe = validateLinkedStackConfig(config).length ? DEFAULT_LINKED_STACK_CONFIG : config
  const statements = [
    ['stdio', '#include <stdio.h>'], ['stdlib', '#include <stdlib.h>'],
    ['type', 'typedef struct Node { int value; struct Node *next; } Node;'],
    ['op-type', 'typedef struct { int push; int value; } Operation;'],
    ['allocator', 'static Node *new_node(void) {'], ['attempt-static', '  static int attempt = 0;'], ['attempt', '  ++attempt;'],
    ['inject', `  if (attempt == ${safe.failAt}) return NULL; /* teaching: injected failure */`],
    ['malloc', '  return malloc(sizeof(Node));'], ['allocator-end', '}'],
    ['push', 'static int push(Node **top, int value) {'], ['allocate', '  Node *node = new_node();'],
    ['check-node', '  if (node == NULL) return 0;'], ['set-value', '  node->value = value;'],
    ['set-next', '  node->next = *top;'], ['set-top', '  *top = node;'], ['push-return', '  return 1;'], ['push-end', '}'],
    ['pop', 'static int pop(Node **top, int *out) {'], ['empty', '  if (*top == NULL) return 0;'],
    ['save-node', '  Node *node = *top;'], ['read-value', '  *out = node->value;'],
    ['advance-top', '  *top = node->next;'], ['free', '  free(node);'], ['pop-return', '  return 1;'], ['pop-end', '}'],
    ['main', 'int main(void) {'], ['operations', `  const Operation ops[8] = {${STACK_SCRIPTS[safe.script].operations.map(value => value === null ? '{0, 0}' : `{1, ${value}}`).join(', ')}};`],
    ['count', `  const size_t count = ${safe.operationCount};`], ['initialize', '  Node *top = NULL;'],
    ['size', '  size_t size = 0;'], ['status', '  int status = 0;'],
    ['loop', '  for (size_t i = 0; i < count; ++i) {'], ['out-init', '    int value = -1;'],
    ['which', '    if (ops[i].push) {'], ['call-push', '      if (push(&top, ops[i].value)) {'],
    ['push-size', '        ++size;'], ['push-output', '        printf("push=%d ok\\n", ops[i].value);'],
    ['push-else', '      } else {'], ['push-failed', '        printf("push=%d failed\\n", ops[i].value);'],
    ['failed-status', '        status = 1;'], ['failure-policy', `        if (${safe.stopOnFailure ? 1 : 0}) break; /* stop after failed push? */`],
    ['push-branch-end', '      }'], ['pop-else', '    } else {'], ['call-pop', '      if (pop(&top, &value)) {'],
    ['pop-size', '        --size;'], ['pop-output', '        printf("pop=%d\\n", value);'], ['empty-else', '      } else {'],
    ['empty-output', '        puts("pop=EMPTY");'], ['pop-branch-end', '      }'], ['which-end', '    }'], ['scope-end', '  }'],
    ['summary', '  printf("remaining=%zu\\n", size);'], ['cleanup-scope', '  {'], ['discarded', '    int discarded = -1;'],
    ['cleanup', '    while (pop(&top, &discarded)) {'], ['cleanup-size', '      --size;'], ['cleanup-loop-end', '    }'],
    ['cleanup-end', '  }'], ['return', '  return status;'], ['main-end', '}'],
  ] as const
  type Location = typeof statements[number][0]
  const locations = Object.fromEntries(statements.map(([key], index) => [key, index + 1])) as Record<Location, number>
  const lines = statements.map(([, code], index) => ({ lineNumber: index + 1, code }))
  return { locations, lines, sourceText: lines.map(line => line.code).join('\n') }
}
type Location = keyof ReturnType<typeof buildLinkedStackSource>['locations']
export interface LinkedStackFrame {
  index: number; phase: Location | 'prepare' | 'blocked' | 'returned' | 'operation' | 'done'
  activeLine: number; activePart: string; explanation: string
  nodes: readonly Readonly<LinkedListNode>[]
  context: 'main' | 'push' | 'pop' | 'cleanup'
  top: string; topRef: string; node: string; outRef: string
  argument: number | null; out: number | null; result: number | null
  opIndex: number | null; size: number | null; attempts: number; releases: number
  output: string; revealed: boolean; exitCode: number | null
}
export interface StackOperationResult { operation: number | null; success: boolean; value: number | null; stack: number[]; ids: string[] }
export function simulateLinkedStack(config: LinkedStackConfig = DEFAULT_LINKED_STACK_CONFIG) {
  const source = buildLinkedStackSource(config), issues = validateLinkedStackConfig(config)
  const frames: LinkedStackFrame[] = [], nodes: LinkedListNode[] = [], operations: StackOperationResult[] = []
  const state: Omit<LinkedStackFrame, 'index' | 'phase' | 'activeLine' | 'activePart' | 'explanation'> = {
    nodes, context: 'main', top: '—', topRef: '—', node: '—', outRef: '—', argument: null, out: null, result: null,
    opIndex: null, size: null, attempts: 0, releases: 0, output: '', revealed: false, exitCode: null,
  }
  let status = 0, remaining = 0
  const add = (phase: LinkedStackFrame['phase'], location: Location, explanation: string) => {
    const activeLine = source.locations[location]
    frames.push({ ...state, nodes: nodes.map(node => ({ ...node })), index: frames.length,
      phase, activeLine, activePart: `line-${activeLine}`, explanation })
  }
  const getNode = (id: string) => nodes.find(node => node.id === id)!
  const chain = () => {
    const ids: string[] = []
    for (let id = state.top; id !== 'NULL'; id = getNode(id).next) ids.push(id)
    return ids
  }
  const result = (completed: boolean) => ({ source, frames, operations, remaining, attempts: state.attempts, releases: state.releases,
    output: state.output, exitCode: state.exitCode, status: completed ? 'completed' as const : 'blocked' as const, message: issues.join(' ') })
  add('prepare', 'main', '堆疊從 top 加入與取出，後進先出。pop 的回傳狀態與取出的整數分開。')
  if (issues.length) { add('blocked', 'main', issues.join(' ')); return result(false) }
  state.top = 'NULL'; add('initialize', 'initialize', '先將空堆疊的 top 初始化為 NULL。')
  state.size = 0; add('size', 'size', '接著宣告 size 並初始化為 0。')
  for (const [i, operation] of STACK_SCRIPTS[config.script].operations.slice(0, config.operationCount).entries()) {
    state.opIndex = i; state.out = -1; state.result = null
    add('out-init', 'out-init', '這次操作的 main.value 先設為 -1；pop 失敗時不會改寫它。')
    let success: boolean
    if (operation !== null) {
      state.context = 'push'; state.topRef = '&main.top'; state.argument = operation
      add('call-push', 'call-push', `push(&top, ${operation}) 傳入 top 變數的位址。`)
      state.attempts++; success = state.attempts !== config.failAt
      if (!success) state.node = 'NULL'
      else {
        state.node = `B${nodes.length + 1}`
        nodes.push({ id: state.node, value: null, next: '未初始化', status: 'live' })
      }
      add('allocate', 'allocate', success ? '取得新節點，成員尚未初始化；原 top 保持不變。' : '配置失敗得到 NULL，原 top 與連結保持不變。')
      add('check-node', 'check-node', success ? 'node 不是 NULL，可以初始化。' : 'node 是 NULL，直接回傳 0，不解參照。')
      if (success) {
        getNode(state.node).value = operation; add('set-value', 'set-value', '初始化新節點的 value。')
        getNode(state.node).next = state.top; add('set-next', 'set-next', '新節點先接到原 top，保留舊堆疊。')
        state.top = state.node; add('set-top', 'set-top', '透過 *top 改寫 main.top，新節點成為頂端。')
        state.result = 1; add('push-return', 'push-return', '成功回傳 1，函式區域變數即將離開作用域。')
      } else state.result = 0
    } else {
      state.context = 'pop'; state.topRef = '&main.top'; state.outRef = '&main.value'
      add('call-pop', 'call-pop', 'pop 分別接收頂端指標與輸出整數的位址。')
      success = state.top !== 'NULL'
      add('empty', 'empty', success ? '堆疊非空，才可存取頂端節點。' : '空堆疊直接回傳 0，main.value 保持 -1。')
      if (success) {
        state.node = state.top; add('save-node', 'save-node', 'node 保存原頂端，稍後負責釋放。')
        state.out = getNode(state.node).value; add('read-value', 'read-value', '透過 *out 複製資料；即使資料是 0，也能成功取出。')
        state.top = getNode(state.node).next; add('advance-top', 'advance-top', '先把 main.top 接到下一節點，再釋放原頂端。')
        const removed = getNode(state.node); removed.status = 'freed'; removed.value = null; removed.next = '不可存取'
        state.releases++; state.node = '失效，不可讀取'; add('free', 'free', '釋放原節點；node 的值已失效，後續不再讀取它。')
        state.result = 1; add('pop-return', 'pop-return', '回傳成功狀態 1；資料已安全複製到 main.value。')
      } else state.result = 0
    }
    state.context = 'main'; state.topRef = '—'; state.outRef = '—'; state.node = '—'; state.argument = null
    add('returned', operation === null ? 'call-pop' : 'call-push', `回到 main，依函式回傳的 ${state.result} 選擇分支。`)
    if (operation !== null) {
      if (success) {
        state.size++; add('push-size', 'push-size', '只有 push 成功才增加 size。')
        state.output += `push=${operation} ok\n`; add('push-output', 'push-output', '輸出成功加入的資料。')
      } else {
        state.output += `push=${operation} failed\n`; add('push-failed', 'push-failed', '配置失敗與空堆疊是不同情況。')
        status = 1; add('failed-status', 'failed-status', '記錄配置失敗，程式最後回傳 1。')
        add('failure-policy', 'failure-policy', config.stopOnFailure ? '選做：停止後續操作，再清理仍存在的節點。' : '繼續後續操作，仍可取出先前成功加入的資料。')
      }
    } else if (success) {
      state.size--; add('pop-size', 'pop-size', '只有 pop 成功才減少 size。')
      state.output += `pop=${state.out}\n`; add('pop-output', 'pop-output', '依成功狀態輸出資料，不拿資料值判斷是否為空。')
    } else { state.output += 'pop=EMPTY\n'; add('empty-output', 'empty-output', '回傳 0 表示空堆疊，size 不變，程式仍可繼續。') }
    const ids = chain()
    operations.push({ operation, success, value: operation === null && success ? state.out : null, ids, stack: ids.map(id => getNode(id).value!) })
    state.out = null; state.result = null; state.opIndex = null
    add('operation', 'scope-end', '這次迴圈結束，區域 value 離開作用域；觀察 top 所串起的堆疊。')
    if (!success && operation !== null && config.stopOnFailure) break
  }
  remaining = state.size; state.output += `remaining=${remaining}\n`; state.revealed = true
  add('summary', 'summary', '輸出操作結束時的剩餘筆數，之後統一清理。')
  state.context = 'cleanup'; state.out = -1; add('discarded', 'discarded', '清理用 discarded 先設為 -1；重用已展開的 pop 函式。')
  while (state.top !== 'NULL') {
    const node = getNode(state.top); state.out = node.value; state.top = node.next
    node.status = 'freed'; node.value = null; node.next = '不可存取'; state.releases++
    add('cleanup', 'cleanup', '清理時一次 pop 呼叫視為一步：複製資料、更新 top、釋放節點，回傳 1。')
    state.size--; add('cleanup-size', 'cleanup-size', '清理成功後減少 size。')
  }
  add('cleanup', 'cleanup', '最後一次 pop 遇到空堆疊，回傳 0，discarded 不變；結束清理迴圈。')
  state.out = null; state.context = 'main'; add('cleanup-end', 'cleanup-end', '清理區塊結束，discarded 離開作用域，top 為 NULL。')
  state.exitCode = status; add('return', 'return', '程式回傳配置結果；空堆疊取出不視為配置錯誤。')
  add('done', 'main-end', '所有成功配置的節點均已釋放。')
  return result(true)
}
