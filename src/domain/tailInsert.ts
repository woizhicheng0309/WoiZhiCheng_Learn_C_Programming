import { DEFAULT_TAIL_INSERT_CONFIG, TAIL_INSERT_SAMPLES, validateTailInsertConfig, type TailInsertConfig } from './tailInsertConfig'
import type { LinkedListNode } from './linkedList'
export * from './tailInsertConfig'
export function buildTailInsertSource(config: TailInsertConfig = DEFAULT_TAIL_INSERT_CONFIG) {
  const safe = validateTailInsertConfig(config).length ? DEFAULT_TAIL_INSERT_CONFIG : config
  const statements = [
    ['stdio', '#include <stdio.h>'], ['stdlib', '#include <stdlib.h>'],
    ['node-type', 'typedef struct Node { int value; struct Node *next; } Node;'],
    ['blank-new', ''], ['new-node', 'static Node *new_node(void) {'], ['attempt-static', '  static int attempt = 0;'],
    ['attempt', '  ++attempt;'], ['inject', `  if (attempt == ${safe.failAt}) return NULL; /* teaching: injected failure */`],
    ['malloc', '  return malloc(sizeof(Node));'], ['end-new', '}'],
    ['blank-append', ''], ['append', 'static int append_node(Node **head, Node **tail, int value) {'],
    ['allocate', '  Node *node = new_node();'], ['check-node', '  if (node == NULL) return 0;'],
    ['set-value', '  node->value = value;'], ['set-next', '  node->next = NULL;'],
    ['declare-last', '  Node *last;'], ['strategy', `  if (${safe.strategy === 'tracked' ? 1 : 0}) {`],
    ['read-tail', '    last = *tail;'], ['scan-else', '  } else {'], ['scan-head', '    last = *head;'],
    ['scan-condition', '    while (last != NULL && last->next != NULL) {'], ['scan-advance', '      last = last->next;'],
    ['end-scan', '    }'], ['end-strategy', '  }'],
    ['check-last', '  if (last != NULL) {'], ['link', '    last->next = node;'], ['empty-else', '  } else {'],
    ['set-head', '    *head = node;'], ['end-link', '  }'], ['set-tail', '  *tail = node;'], ['return-append', '  return 1;'], ['end-append', '}'],
    ['blank-main', ''], ['main', 'int main(void) {'],
    ['input', `  const int input[5] = {${TAIL_INSERT_SAMPLES[safe.sample].values.join(', ')}};`], ['count', `  const size_t count = ${safe.count};`],
    ['initialize', '  Node *head = NULL, *tail = NULL;'], ['status', '  int status = 0;'], ['input-loop', '  for (size_t i = 0; i < count; ++i) {'],
    ['call', '    if (!append_node(&head, &tail, input[i])) {'], ['failure-output', '      printf("append failed at index=%zu\\n", i);'],
    ['failure-status', '      status = 1;'], ['break', '      break;'], ['end-failure', '    }'], ['end-input', '  }'],
    ['check-empty', '  if (head == NULL) {'], ['print-empty', '    puts("head=NULL, tail=NULL");'], ['nonempty-else', '  } else {'],
    ['print-endpoints', '    printf("head=%d, tail=%d\\n", head->value, tail->value);'], ['end-endpoints', '  }'],
    ['visited', '  size_t visited = 0;'], ['cursor', '  Node *cur = head;'], ['walk-condition', '  while (cur != NULL) {'],
    ['print', '    printf("value=%d\\n", cur->value);'], ['increment', '    ++visited;'], ['advance', '    cur = cur->next;'], ['end-walk', '  }'],
    ['summary', '  printf("visited=%zu\\n", visited);'], ['clear-cur', '  cur = NULL;'], ['clear-tail', '  tail = NULL;'],
    ['cleanup-condition', '  while (head != NULL) {'], ['save-next', '    Node *next = head->next;'], ['free', '    free(head);'],
    ['advance-head', '    head = next;'], ['end-cleanup', '  }'], ['return', '  return status;'], ['end-main', '}'],
  ] as const
  type Location = typeof statements[number][0]
  const locations = Object.fromEntries(statements.map(([key], index) => [key, index + 1])) as Record<Location, number>
  const lines = statements.map(([, code], index) => ({ lineNumber: index + 1, code }))
  return { lines, locations, sourceText: lines.map(line => line.code).join('\n') }
}
type Location = keyof ReturnType<typeof buildTailInsertSource>['locations']
export type TailInsertPhase = 'prepare' | 'blocked' | 'initialize' | 'call' | 'attempt' | 'allocated' | 'injected-failure'
  | 'check-node' | 'set-value' | 'set-next' | 'read-tail' | 'scan-head' | 'scan-condition' | 'scan-advance'
  | 'check-last' | 'link' | 'set-head' | 'set-tail' | 'appended' | 'failed' | 'built' | 'endpoints' | 'visited' | 'cursor'
  | 'walk-condition' | 'print' | 'walked' | 'advance' | 'summary' | 'clear-cur' | 'clear-tail' | 'cleanup-condition'
  | 'save-next' | 'free' | 'cleanup-advance' | 'cleanup-scope' | 'return' | 'done'
export interface TailInsertFrame {
  index: number
  phase: TailInsertPhase
  activeLine: number
  activePart: string
  explanation: string
  nodes: readonly Readonly<LinkedListNode>[]
  head: string
  tail: string
  headRef: string
  tailRef: string
  node: string
  last: string
  cur: string
  next: string
  inputIndex: number | null
  pending: number | null
  visited: number | null
  attempts: number
  releases: number
  scanReads: number
  output: string
  revealed: boolean
  exitCode: number | null
}
export function simulateTailInsert(config: TailInsertConfig = DEFAULT_TAIL_INSERT_CONFIG) {
  const source = buildTailInsertSource(config), issues = validateTailInsertConfig(config)
  const frames: TailInsertFrame[] = [], nodes: LinkedListNode[] = [], values: number[] = []
  const state: Omit<TailInsertFrame, 'index' | 'phase' | 'activeLine' | 'activePart' | 'explanation'> = {
    nodes, head: '—', tail: '—', headRef: '—', tailRef: '—', node: '—', last: '—', cur: '—', next: '—',
    inputIndex: null, pending: null, visited: null, attempts: 0, releases: 0, scanReads: 0, output: '', revealed: false, exitCode: null,
  }
  let status = 0, visited = 0
  const add = (phase: TailInsertPhase, location: Location, explanation: string) => {
    const activeLine = source.locations[location]
    frames.push({ ...state, nodes: nodes.map(node => ({ ...node })), index: frames.length,
      phase, activeLine, activePart: `line-${activeLine}`, explanation })
  }
  const getNode = (id: string) => nodes.find(node => node.id === id)!
  function leaveAppend() { state.headRef = '—'; state.tailRef = '—'; state.node = '—'; state.last = '—'; state.pending = null }
  const result = (completed: boolean) => ({ source, frames, status: completed ? 'completed' as const : 'blocked' as const,
    message: issues.join(' '), values, first: values[0] ?? null, last: values.at(-1) ?? null, visited,
    attempts: state.attempts, releases: state.releases, scanReads: state.scanReads, output: state.output, exitCode: state.exitCode })
  add('prepare', 'main', '尾端插入保留加入順序。函式透過 Node ** 參數改寫呼叫端的 head 與 tail。')
  if (issues.length) { add('blocked', 'main', issues.join(' ')); return result(false) }
  state.head = 'NULL'; state.tail = 'NULL'; add('initialize', 'initialize', '空串列的 head 與 tail 都是 NULL。')
  for (let i = 0; i < config.count; i++) {
    state.inputIndex = i; state.pending = TAIL_INSERT_SAMPLES[config.sample].values[i]
    state.headRef = '&main.head'; state.tailRef = '&main.tail'
    add('call', 'call', '傳入 &head 與 &tail。參數保存指標變數的位址，*head 與 *tail 對應呼叫端的指標值。')
    state.attempts++; add('attempt', 'attempt', `第 ${state.attempts} 次配置嘗試；尚未修改任何連結。`)
    if (state.attempts === config.failAt) {
      state.node = 'NULL'; add('injected-failure', 'inject', '教學注入配置失敗，head、tail 與既有 next 連結都不變。')
      add('check-node', 'check-node', 'node 為 NULL，立即回傳 0，不進行尋尾或串接。')
      leaveAppend(); state.output += `append failed at index=${i}\n`; status = 1
      add('failed', 'failure-output', '呼叫端停止加入；先前成功插入的串列仍可走訪與清理。')
      break
    }
    const node: LinkedListNode = { id: `B${nodes.length + 1}`, value: null, next: '未初始化', status: 'live' }
    nodes.push(node); state.node = node.id; add('allocated', 'malloc', '取得新節點；value 與 next 尚未初始化。')
    add('check-node', 'check-node', '配置成功後才初始化與串接。')
    node.value = state.pending; add('set-value', 'set-value', `將 value 初始化為 ${node.value}。`)
    node.next = 'NULL'; add('set-next', 'set-next', '新節點將成為尾端，先把 next 設為 NULL。')
    if (config.strategy === 'tracked') {
      state.last = state.tail; add('read-tail', 'read-tail', '讀取 *tail，直接取得原尾節點；空串列時為 NULL。')
    } else {
      state.last = state.head; add('scan-head', 'scan-head', '選做策略從 *head 開始，沿 next 尋找最後節點。')
      while (true) {
        if (state.last !== 'NULL') state.scanReads++
        const advance = state.last !== 'NULL' && getNode(state.last).next !== 'NULL'
        add('scan-condition', 'scan-condition', state.last === 'NULL' ? 'last 為 NULL，短路判斷不讀取成員。' : advance ? '讀取 next 後發現還有後繼節點。' : '讀取 next 為 NULL，已找到原尾節點。')
        if (!advance) break
        state.scanReads++; state.last = getNode(state.last).next
        add('scan-advance', 'scan-advance', '再次讀取 next，將 last 移到下一個節點。')
      }
    }
    add('check-last', 'check-last', state.last === 'NULL' ? '空串列沒有原尾節點，需要更新 *head。' : '已有原尾節點，需要將它的 next 接到新節點。')
    if (state.last === 'NULL') {
      state.head = node.id; add('set-head', 'set-head', '透過 *head 改寫 main.head。接著仍須設定 main.tail。')
    } else {
      getNode(state.last).next = node.id; add('link', 'link', '原尾節點的 next 接到新節點，head 保持不變。')
    }
    state.tail = node.id; add('set-tail', 'set-tail', '透過 *tail 改寫 main.tail，讓它指向 next 為 NULL 的新尾節點。')
    values.push(node.value!); leaveAppend(); add('appended', 'return-append', '回傳成功；區域參數與指標離開作用域，head 和 tail 的改寫仍保留。')
  }
  state.inputIndex = null; add('built', 'end-input', '插入結束，串列順序與成功加入順序相同。')
  state.output += values.length ? `head=${values[0]}, tail=${values.at(-1)}\n` : 'head=NULL, tail=NULL\n'
  state.revealed = true; add('endpoints', values.length ? 'print-endpoints' : 'print-empty', '輸出首尾節點的值；空串列不解參照 head 或 tail。')
  state.visited = 0; add('visited', 'visited', '將走訪計數初始化為 0。')
  state.cur = state.head; add('cursor', 'cursor', 'cur 從 head 開始，走訪不改寫 head 與 tail。')
  while (true) {
    add('walk-condition', 'walk-condition', state.cur === 'NULL' ? 'cur 為 NULL，結束走訪。' : 'cur 非 NULL，可以讀取目前節點。')
    if (state.cur === 'NULL') break
    const node = getNode(state.cur)
    state.output += `value=${node.value}\n`; add('print', 'print', `輸出 ${state.cur} 的 value。`)
    visited++; state.visited = visited; add('walked', 'increment', '走訪筆數增加一筆。')
    state.cur = node.next; add('advance', 'advance', `cur 沿 next 改為 ${state.cur}。`)
  }
  state.output += `visited=${visited}\n`; add('summary', 'summary', '輸出走訪筆數，接著開始完整清理。')
  state.cur = 'NULL'; add('clear-cur', 'clear-cur', '先清空不再使用的走訪別名 cur。')
  state.tail = 'NULL'; add('clear-tail', 'clear-tail', '進入清理階段，先清空不再使用的 tail，避免留下失效別名。')
  while (true) {
    add('cleanup-condition', 'cleanup-condition', state.head === 'NULL' ? '所有節點都已釋放，head 與 tail 均為 NULL。' : '仍有首節點需要釋放。')
    if (state.head === 'NULL') break
    const node = getNode(state.head)
    state.next = node.next; add('save-next', 'save-next', '釋放前先保存下一個節點。')
    node.status = 'freed'; node.value = null; node.next = '—'; state.releases++; state.head = '失效，待改寫'
    add('free', 'free', '釋放目前首節點；不再讀取原節點或原 head 值。')
    state.head = state.next; add('cleanup-advance', 'advance-head', '將 head 直接改寫為保存的 next。')
    state.next = '—'; add('cleanup-scope', 'end-cleanup', '本輪 next 離開作用域，準備檢查新 head。')
  }
  state.exitCode = status; add('return', 'return', `回傳 ${status}；所有成功配置的節點都已釋放。`)
  state.head = '—'; state.tail = '—'; state.cur = '—'; state.visited = null
  add('done', 'end-main', 'main 結束，區域變數離開作用域，保留輸出與節點釋放紀錄。')
  return result(true)
}
