import { DEFAULT_LINKED_LIST_CONFIG, LINKED_LIST_SAMPLES, validateLinkedListConfig, type LinkedListConfig } from './linkedListConfig'
export * from './linkedListConfig'
export function buildLinkedListSource(config: LinkedListConfig = DEFAULT_LINKED_LIST_CONFIG) {
  const safe = validateLinkedListConfig(config).length ? DEFAULT_LINKED_LIST_CONFIG : config
  const statements = [
    ['stdio', '#include <stdio.h>'], ['stdlib', '#include <stdlib.h>'],
    ['node-type', 'typedef struct Node { int value; struct Node *next; } Node;'],
    ['blank-allocate', ''], ['new-node', 'static Node *new_node(void) {'], ['attempt-static', '  static int attempt = 0;'],
    ['attempt', '  ++attempt;'], ['inject', `  if (attempt == ${safe.failAt}) return NULL; /* teaching: injected failure */`],
    ['malloc', '  return malloc(sizeof(Node));'], ['end-new', '}'],
    ['blank-main', ''], ['main', 'int main(void) {'],
    ['input', `  const int input[5] = {${LINKED_LIST_SAMPLES[safe.sample].values.join(', ')}};`],
    ['count', `  const size_t count = ${safe.count};`], ['initialize', '  Node *head = NULL;'], ['status', '  int status = 0;'],
    ['build-loop', '  for (size_t i = 0; i < count; ++i) {'], ['allocate', '    Node *node = new_node();'],
    ['check-node', '    if (node == NULL) {'], ['failure-output', '      printf("allocation failed at index=%zu\\n", i);'],
    ['failure-status', '      status = 1;'], ['break', '      break;'], ['end-failure', '    }'],
    ['set-value', '    node->value = input[i];'], ['set-next', '    node->next = head;'], ['set-head', '    head = node;'], ['end-build', '  }'],
    ['visited', '  size_t visited = 0;'], ['sum', '  int sum = 0;'], ['cursor', '  Node *cur = head;'],
    ['walk-condition', '  while (cur != NULL) {'], ['print', '    printf("value=%d\\n", cur->value);'],
    ['increment', '    ++visited;'], ['add', '    sum += cur->value;'],
    ['stop', `    if (${safe.stopAtTarget ? 1 : 0} && cur->value == ${safe.target}) break;`],
    ['advance', '    cur = cur->next;'], ['end-walk', '  }'],
    ['summary', '  printf("visited=%zu, sum=%d\\n", visited, sum);'], ['clear-cur', '  cur = NULL;'],
    ['cleanup-condition', '  while (head != NULL) {'], ['save-next', '    Node *next = head->next;'],
    ['free', '    free(head);'], ['advance-head', '    head = next;'], ['end-cleanup', '  }'],
    ['return', '  return status;'], ['end-main', '}'],
  ] as const
  type Location = typeof statements[number][0]
  const locations = Object.fromEntries(statements.map(([key], index) => [key, index + 1])) as Record<Location, number>
  const lines = statements.map(([, code], index) => ({ lineNumber: index + 1, code }))
  return { lines, locations, sourceText: lines.map(line => line.code).join('\n') }
}
type Location = keyof ReturnType<typeof buildLinkedListSource>['locations']
export type LinkedListPhase = 'prepare' | 'blocked' | 'initialize' | 'allocate' | 'attempt' | 'allocated' | 'injected-failure'
  | 'check-node' | 'failed' | 'set-value' | 'set-next' | 'linked' | 'node-scope' | 'built' | 'visited' | 'sum' | 'cursor'
  | 'walk-condition' | 'print' | 'increment' | 'walked' | 'stop' | 'advance' | 'walk-done' | 'summary' | 'clear-cur'
  | 'cleanup-condition' | 'save-next' | 'free' | 'cleanup-advance' | 'cleanup-scope' | 'return' | 'done'
export interface LinkedListNode {
  id: string
  value: number | null
  next: string
  status: 'live' | 'freed'
}
export interface LinkedListFrame {
  index: number
  phase: LinkedListPhase
  activeLine: number
  activePart: string
  explanation: string
  nodes: readonly Readonly<LinkedListNode>[]
  head: string
  node: string
  cur: string
  next: string
  inputIndex: number | null
  visited: number | null
  sum: number | null
  attempts: number
  releases: number
  output: string
  revealed: boolean
  exitCode: number | null
}
export function simulateLinkedList(config: LinkedListConfig = DEFAULT_LINKED_LIST_CONFIG) {
  const source = buildLinkedListSource(config)
  const issues = validateLinkedListConfig(config)
  const frames: LinkedListFrame[] = [], nodes: LinkedListNode[] = []
  const state: Omit<LinkedListFrame, 'index' | 'phase' | 'activeLine' | 'activePart' | 'explanation'> = {
    nodes, head: '—', node: '—', cur: '—', next: '—', inputIndex: null, visited: null, sum: null,
    attempts: 0, releases: 0, output: '', revealed: false, exitCode: null,
  }
  let status = 0, visited = 0, sum = 0
  const builtValues: number[] = [], traversed: number[] = []
  const add = (phase: LinkedListPhase, location: Location, explanation: string) => {
    const activeLine = source.locations[location]
    frames.push({ ...state, nodes: nodes.map(node => ({ ...node })), index: frames.length,
      phase, activeLine, activePart: `line-${activeLine}`, explanation })
  }
  const getNode = (id: string) => nodes.find(node => node.id === id)!
  const result = (completed: boolean) => ({ source, frames, status: completed ? 'completed' as const : 'blocked' as const,
    message: issues.join(' '), builtValues, traversed, visited, sum, attempts: state.attempts,
    releases: state.releases, output: state.output, exitCode: state.exitCode })
  add('prepare', 'main', '每個節點分別配置，先接到原本的 head，再讓 head 指向新節點。走訪時沿著 next 前進。')
  if (issues.length) { add('blocked', 'main', issues.join(' ')); return result(false) }
  state.head = 'NULL'; add('initialize', 'initialize', '空串列的 head 是 NULL。')
  for (let i = 0; i < config.count; i++) {
    state.inputIndex = i
    add('allocate', 'allocate', '取得一個新節點，尚未改動原串列。')
    state.attempts++; add('attempt', 'attempt', `第 ${state.attempts} 次配置嘗試。`)
    if (state.attempts === config.failAt) {
      state.node = 'NULL'; add('injected-failure', 'inject', '教學注入配置失敗，原串列不變。')
      add('check-node', 'check-node', 'node 為 NULL，不可解參照或串接。')
      state.output += `allocation failed at index=${i}\n`; status = 1
      add('failed', 'failure-output', '停止建立，仍會走訪及清理先前成功建立的串列。')
      state.node = '—'
      break
    }
    const node: LinkedListNode = { id: `B${nodes.length + 1}`, value: null, next: '未初始化', status: 'live' }
    nodes.push(node); state.node = node.id
    add('allocated', 'malloc', '配置成功。value 與 next 都尚未初始化，不能讀取它們的內容。')
    add('check-node', 'check-node', 'node 有效，接下來逐一初始化成員。')
    node.value = LINKED_LIST_SAMPLES[config.sample].values[i]
    add('set-value', 'set-value', `寫入 value = ${node.value}；next 仍未初始化。`)
    node.next = state.head; add('set-next', 'set-next', `先讓新節點的 next 指向原 head：${state.head}。`)
    state.head = node.id; builtValues.unshift(node.value)
    add('linked', 'set-head', '再把 head 改為新節點，舊串列仍能透過 next 找到。')
    state.node = '—'; add('node-scope', 'end-build', '本輪區域指標 node 離開作用域，節點仍由 head 串接持有。')
  }
  state.inputIndex = null; add('built', 'end-build', '建立結束；前端串接使走訪順序與成功加入順序相反。')
  state.visited = 0; add('visited', 'visited', '先將走訪計數初始化為 0。')
  state.sum = 0; add('sum', 'sum', '再將累加總和初始化為 0。')
  state.cur = state.head; add('cursor', 'cursor', '複製 head 到 cur，走訪不改動 head。')
  while (true) {
    add('walk-condition', 'walk-condition', state.cur === 'NULL' ? 'cur 為 NULL，結束走訪，不再解參照。' : 'cur 非 NULL，可以讀取目前節點。')
    if (state.cur === 'NULL') break
    const node = getNode(state.cur), value = node.value!
    state.output += `value=${value}\n`; traversed.push(value)
    add('print', 'print', `輸出 ${state.cur} 的 value = ${value}。`)
    visited++; state.visited = visited; add('increment', 'increment', 'visited 增加一筆。')
    sum += value; state.sum = sum; add('walked', 'add', `累加目前節點，sum = ${sum}。head 仍保持不變。`)
    const stop = config.stopAtTarget && value === config.target
    add('stop', 'stop', stop ? '找到目標，直接離開走訪迴圈；cur 仍指向這個節點。' : '沒有提早停止，下一步沿 next 前進。')
    if (stop) break
    state.cur = node.next; add('advance', 'advance', `cur 改為 next：${state.cur}。這一步不釋放節點。`)
  }
  add('walk-done', 'end-walk', '走訪結束。head 仍持有整條串列，尚未釋放任何節點。')
  state.output += `visited=${visited}, sum=${sum}\n`; state.revealed = true
  add('summary', 'summary', '輸出實際走訪筆數與總和。即使提早停止，清理仍須涵蓋整條串列。')
  state.cur = 'NULL'; add('clear-cur', 'clear-cur', '先清空借用的 cur，之後不再透過它存取節點。')
  while (true) {
    add('cleanup-condition', 'cleanup-condition', state.head === 'NULL' ? 'head 為 NULL，所有節點都已處理完畢。' : 'head 非 NULL，準備釋放目前首節點。')
    if (state.head === 'NULL') break
    const node = getNode(state.head)
    state.next = node.next; add('save-next', 'save-next', '釋放之前先保存 head->next，避免之後讀取已釋放的節點。')
    node.status = 'freed'; node.value = null; node.next = '—'; state.releases++; state.head = '失效，待改寫'
    add('free', 'free', '釋放目前首節點。原 head 已失效，但事先保存的 next 仍有效。')
    state.head = state.next; add('cleanup-advance', 'advance-head', '把 head 直接改寫為保存的 next，不讀取原本的失效指標。')
    state.next = '—'; add('cleanup-scope', 'end-cleanup', '本輪 next 離開作用域，準備檢查新的 head。')
  }
  state.exitCode = status; add('return', 'return', `回傳狀態 ${status}；成功建立的 ${nodes.length} 個節點都已釋放。`)
  state.head = '—'; state.cur = '—'; state.visited = null; state.sum = null
  add('done', 'end-main', 'main 結束，區域變數離開作用域，保留本次輸出與節點釋放紀錄。')
  return result(true)
}
