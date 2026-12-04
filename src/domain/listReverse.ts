import { DEFAULT_LIST_REVERSE_CONFIG, LIST_REVERSE_SAMPLES, validateListReverseConfig, type ListReverseConfig } from './listReverseConfig'
import type { LinkedListNode } from './linkedList'
export * from './listReverseConfig'
export function buildListReverseSource(config: ListReverseConfig = DEFAULT_LIST_REVERSE_CONFIG) {
  const safe = validateListReverseConfig(config).length ? DEFAULT_LIST_REVERSE_CONFIG : config
  const statements = [
    ['stdio', '#include <stdio.h>'], ['stdlib', '#include <stdlib.h>'], ['node-type', 'typedef struct Node { int value; struct Node *next; } Node;'],
    ['blank-new', ''], ['new-node', 'static Node *new_node(void) {'], ['attempt-static', '  static int attempt = 0;'], ['attempt', '  ++attempt;'],
    ['inject', `  if (attempt == ${safe.failAt}) return NULL; /* teaching: injected failure */`], ['malloc', '  return malloc(sizeof(Node));'], ['end-new', '}'],
    ['blank-append', ''], ['append', 'static int append_node(Node **head, Node **tail, int value) {'],
    ['allocate', '  Node *node = new_node();'], ['check-node', '  if (node == NULL) return 0;'],
    ['set-value', '  node->value = value;'], ['set-next', '  node->next = NULL;'],
    ['link-tail', '  if (*tail != NULL) (*tail)->next = node;'], ['set-head', '  else *head = node;'],
    ['set-tail', '  *tail = node;'], ['return-append', '  return 1;'], ['end-append', '}'],
    ['blank-reverse', ''], ['reverse', 'static void reverse_list(Node **head, Node **tail) {'],
    ['save-head', '  Node *old_head = *head;'], ['init-prev', '  Node *prev = NULL;'], ['init-cur', '  Node *cur = *head;'],
    ['condition', '  while (cur != NULL) {'], ['save-next', '    Node *next = cur->next;'],
    ['reverse-link', '    cur->next = prev;'], ['advance-prev', '    prev = cur;'], ['advance-cur', '    cur = next;'], ['end-iteration', '  }'],
    ['new-head', '  *head = prev;'], ['new-tail', '  *tail = old_head;'], ['end-reverse', '}'],
    ['blank-main', ''], ['main', 'int main(void) {'],
    ['input', `  const int input[5] = {${LIST_REVERSE_SAMPLES[safe.sample].values.join(', ')}};`], ['count', `  const size_t count = ${safe.count};`],
    ['initialize', '  Node *head = NULL, *tail = NULL;'], ['status', '  int status = 0;'], ['input-loop', '  for (size_t i = 0; i < count; ++i) {'],
    ['call-append', '    if (!append_node(&head, &tail, input[i])) {'], ['failure-output', '      printf("append failed at index=%zu\\n", i);'],
    ['failure-status', '      status = 1;'], ['break', '      break;'], ['end-failure', '    }'], ['end-input', '  }'],
    ['passes', `  const int passes = ${safe.reverseTwice ? 2 : 1};`], ['pass-loop', '  for (int pass = 1; pass <= passes; ++pass) {'],
    ['call-reverse', '    reverse_list(&head, &tail);'], ['print-pass', '    printf("pass=%d\\n", pass);'],
    ['check-empty', '    if (head == NULL) {'], ['print-empty', '      puts("head=NULL, tail=NULL");'], ['else-empty', '    } else {'],
    ['print-endpoints', '      printf("head=%d, tail=%d\\n", head->value, tail->value);'], ['end-endpoints', '    }'],
    ['init-visited', '    size_t visited = 0;'], ['walk-cur', '    Node *cur = head;'], ['walk-condition', '    while (cur != NULL) {'],
    ['print', '      printf("value=%d\\n", cur->value);'], ['increment-visited', '      ++visited;'], ['walk-advance', '      cur = cur->next;'], ['end-walk', '    }'],
    ['pass-summary', '    printf("visited=%zu\\n", visited);'], ['end-pass', '  }'],
    ['clear-tail', '  tail = NULL;'], ['cleanup-condition', '  while (head != NULL) {'], ['cleanup-next', '    Node *next = head->next;'],
    ['free-cleanup', '    free(head);'], ['cleanup-advance', '    head = next;'], ['end-cleanup', '  }'], ['return', '  return status;'], ['end-main', '}'],
  ] as const
  type Location = typeof statements[number][0]
  const locations = Object.fromEntries(statements.map(([key], index) => [key, index + 1])) as Record<Location, number>
  const lines = statements.map(([, code], index) => ({ lineNumber: index + 1, code }))
  return { lines, locations, sourceText: lines.map(line => line.code).join('\n') }
}
type Location = keyof ReturnType<typeof buildListReverseSource>['locations']
export type ListReversePhase = 'prepare' | 'blocked' | 'initialize' | 'appended' | 'build-failed' | 'built' | 'call-reverse'
  | 'save-head' | 'init-prev' | 'init-cur' | 'condition' | 'save-next' | 'reverse-link' | 'advance-prev' | 'advance-cur'
  | 'iteration' | 'new-head' | 'new-tail' | 'returned' | 'print-pass' | 'endpoints' | 'init-visited' | 'walk-cur'
  | 'walk-condition' | 'print' | 'walked' | 'walk-advance' | 'pass-summary' | 'pass-scope' | 'clear-tail'
  | 'cleanup-condition' | 'cleanup-next' | 'free-cleanup' | 'cleanup-advance' | 'cleanup-scope' | 'return' | 'done'
export interface ListReverseFrame {
  index: number
  phase: ListReversePhase
  activeLine: number
  activePart: string
  explanation: string
  nodes: readonly Readonly<LinkedListNode>[]
  context: 'main' | 'reverse' | 'walk' | 'cleanup'
  head: string
  tail: string
  headRef: string
  tailRef: string
  oldHead: string
  prev: string
  cur: string
  next: string
  processed: string
  unprocessed: string
  inputIndex: number | null
  pass: number | null
  visited: number | null
  rewrites: number
  attempts: number
  releases: number
  output: string
  revealed: boolean
  exitCode: number | null
}
export function simulateListReverse(config: ListReverseConfig = DEFAULT_LIST_REVERSE_CONFIG) {
  const source = buildListReverseSource(config), issues = validateListReverseConfig(config)
  const frames: ListReverseFrame[] = [], nodes: LinkedListNode[] = [], accepted: number[] = [], passValues: number[][] = [], passIds: string[][] = []
  const state: Omit<ListReverseFrame, 'index' | 'phase' | 'activeLine' | 'activePart' | 'explanation'> = {
    nodes, context: 'main', head: '—', tail: '—', headRef: '—', tailRef: '—', oldHead: '—', prev: '—', cur: '—', next: '—', processed: '—', unprocessed: '—',
    inputIndex: null, pass: null, visited: null, rewrites: 0, attempts: 0, releases: 0, output: '', revealed: false, exitCode: null,
  }
  let status = 0
  const add = (phase: ListReversePhase, location: Location, explanation: string) => {
    const activeLine = source.locations[location]
    frames.push({ ...state, nodes: nodes.map(node => ({ ...node })), index: frames.length,
      phase, activeLine, activePart: `line-${activeLine}`, explanation })
  }
  const getNode = (id: string) => nodes.find(node => node.id === id)!
  const result = (completed: boolean) => ({ source, frames, status: completed ? 'completed' as const : 'blocked' as const,
    message: issues.join(' '), accepted, passValues, passIds, attempts: state.attempts, releases: state.releases,
    rewrites: state.rewrites, output: state.output, exitCode: state.exitCode })
  add('prepare', 'main', '原地反轉只改寫 next，節點的身分與 value 保持不變。每輪結束後更新 head 與 tail。')
  if (issues.length) { add('blocked', 'main', issues.join(' ')); return result(false) }
  state.head = 'NULL'; state.tail = 'NULL'; add('initialize', 'initialize', '先建立空串列，head 與 tail 都是 NULL。')
  for (let i = 0; i < config.count; i++) {
    state.inputIndex = i; state.attempts++
    if (state.attempts === config.failAt) {
      status = 1; state.output += `append failed at index=${i}\n`
      add('build-failed', 'failure-output', '建構配置失敗，保留先前成功建立的串列，仍進行反轉與清理。')
      break
    }
    const node: LinkedListNode = { id: `B${nodes.length + 1}`, value: LIST_REVERSE_SAMPLES[config.sample].values[i], next: 'NULL', status: 'live' }
    if (state.tail === 'NULL') state.head = node.id
    else getNode(state.tail).next = node.id
    state.tail = node.id; nodes.push(node); accepted.push(node.value!)
    add('appended', 'call-append', '沿用上一課的尾端插入，完整呼叫視為一步。')
  }
  state.inputIndex = null; add('built', 'end-input', '建立完成，接下來逐行展開原地反轉。')
  const passes = config.reverseTwice ? 2 : 1
  for (let pass = 1; pass <= passes; pass++) {
    state.pass = pass; state.context = 'reverse'; state.headRef = '&main.head'; state.tailRef = '&main.tail'
    add('call-reverse', 'call-reverse', `第 ${pass} 輪反轉開始，傳入 head 與 tail 變數的位址。`)
    state.oldHead = state.head; add('save-head', 'save-head', '先保存原首節點，反轉完成後它會成為新尾端。')
    state.prev = 'NULL'; state.processed = 'NULL'; add('init-prev', 'init-prev', '已反轉區段先為空，prev 設為 NULL。')
    state.cur = state.head; state.unprocessed = state.cur; add('init-cur', 'init-cur', 'cur 指向尚未處理的區段起點。')
    while (true) {
      add('condition', 'condition', state.cur === 'NULL' ? 'cur 為 NULL，所有節點的 next 都已處理。' : 'cur 非 NULL，準備反轉目前節點的連結。')
      if (state.cur === 'NULL') break
      const node = getNode(state.cur)
      state.next = node.next; add('save-next', 'save-next', '先保存原本的 next，確保尚未處理的區段仍能找回。')
      node.next = state.prev; state.rewrites++; state.processed = state.cur; state.unprocessed = state.next
      add('reverse-link', 'reverse-link', 'cur 的 next 改指向 prev。此刻兩段的起點是 cur 與保存的 next，指標變數尚待前進。')
      state.prev = state.cur; add('advance-prev', 'advance-prev', 'prev 前進到剛處理好的節點，成為已反轉區段起點。')
      state.cur = state.next; state.unprocessed = state.cur; add('advance-cur', 'advance-cur', 'cur 直接改為保存的 next，接續尚未處理的區段。')
      state.next = '—'; add('iteration', 'end-iteration', '本輪暫存 next 離開作用域。已反轉與未處理區段合起來仍包含全部原節點。')
    }
    state.head = state.prev; add('new-head', 'new-head', '迴圈完成後才把 main.head 改為最後的 prev。')
    state.tail = state.oldHead; add('new-tail', 'new-tail', '把 main.tail 改為原首節點；它的 next 已在本輪第一次指定為 NULL。')
    state.context = 'main'; state.headRef = '—'; state.tailRef = '—'; state.oldHead = '—'; state.prev = '—'; state.cur = '—'; state.processed = '—'; state.unprocessed = '—'
    add('returned', 'call-reverse', '反轉函式結束，區域指標離開作用域；未配置或釋放任何節點，也沒有修改 value。')
    state.output += `pass=${pass}\n`; add('print-pass', 'print-pass', '輸出目前輪次。')
    state.output += state.head === 'NULL' ? 'head=NULL, tail=NULL\n' : `head=${getNode(state.head).value}, tail=${getNode(state.tail).value}\n`
    add('endpoints', state.head === 'NULL' ? 'print-empty' : 'print-endpoints', '輸出本輪反轉後的首尾值；空串列不解參照 NULL。')
    state.context = 'walk'; state.visited = 0; add('init-visited', 'init-visited', '本輪走訪計數從 0 開始。')
    state.cur = state.head; add('walk-cur', 'walk-cur', '依更新後的 next 連結走訪。')
    const values: number[] = [], ids: string[] = []
    while (true) {
      add('walk-condition', 'walk-condition', state.cur === 'NULL' ? '本輪走訪結束。' : '目前節點仍有效，可以輸出。')
      if (state.cur === 'NULL') break
      const node = getNode(state.cur)
      values.push(node.value!); ids.push(node.id); state.output += `value=${node.value}\n`; add('print', 'print', '節點身分與 value 不變，改變的是沿 next 走訪的順序。')
      state.visited++; add('walked', 'increment-visited', '走訪計數增加一筆。')
      state.cur = node.next; add('walk-advance', 'walk-advance', '沿反轉後的 next 前進。')
    }
    passValues.push(values); passIds.push(ids); state.output += `visited=${state.visited}\n`; state.revealed = pass === passes
    add('pass-summary', 'pass-summary', pass === passes ? '最後一輪輸出完成，揭曉預測，稍後清理全部節點。' : '第一輪完成；選做模式還會用相同節點再反轉一次。')
    state.context = 'main'; state.cur = '—'; state.visited = null; add('pass-scope', 'end-pass', '本輪 main 的 cur 與 visited 離開作用域。')
  }
  state.pass = null; state.context = 'cleanup'; state.tail = 'NULL'; add('clear-tail', 'clear-tail', '進入清理階段，先清空不再使用的 tail。')
  while (true) {
    add('cleanup-condition', 'cleanup-condition', state.head === 'NULL' ? '所有成功配置的節點均已釋放。' : '仍有節點需要釋放。')
    if (state.head === 'NULL') break
    const node = getNode(state.head)
    state.next = node.next; add('cleanup-next', 'cleanup-next', '先保存下一個節點。')
    node.status = 'freed'; node.value = null; node.next = '—'; state.releases++; state.head = '失效，待改寫'
    add('free-cleanup', 'free-cleanup', '釋放目前首節點，不再讀取其成員或原 head 值。')
    state.head = state.next; add('cleanup-advance', 'cleanup-advance', 'head 直接改寫為保存的 next。')
    state.next = '—'; add('cleanup-scope', 'end-cleanup', '本輪 next 離開作用域。')
  }
  state.exitCode = status; add('return', 'return', `回傳 ${status}，反轉後的 ${nodes.length} 個節點都已釋放。`)
  state.context = 'main'; state.head = '—'; state.tail = '—'; add('done', 'end-main', 'main 結束，保留各輪輸出及節點生命週期紀錄。')
  return result(true)
}
