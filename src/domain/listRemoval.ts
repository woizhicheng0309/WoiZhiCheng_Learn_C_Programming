import { DEFAULT_LIST_REMOVAL_CONFIG, LIST_REMOVAL_SAMPLES, validateListRemovalConfig, type ListRemovalConfig } from './listRemovalConfig'
import type { LinkedListNode } from './linkedList'
export * from './listRemovalConfig'
export function buildListRemovalSource(config: ListRemovalConfig = DEFAULT_LIST_REMOVAL_CONFIG) {
  const safe = validateListRemovalConfig(config).length ? DEFAULT_LIST_REMOVAL_CONFIG : config
  const statements = [
    ['stdio', '#include <stdio.h>'], ['stdlib', '#include <stdlib.h>'], ['node-type', 'typedef struct Node { int value; struct Node *next; } Node;'],
    ['blank-new', ''], ['new-node', 'static Node *new_node(void) {'], ['attempt-static', '  static int attempt = 0;'], ['attempt', '  ++attempt;'],
    ['inject', `  if (attempt == ${safe.failAt}) return NULL; /* teaching: injected failure */`], ['malloc', '  return malloc(sizeof(Node));'], ['end-new', '}'],
    ['blank-append', ''], ['append', 'static int append_node(Node **head, Node **tail, int value) {'],
    ['allocate', '  Node *node = new_node();'], ['check-node', '  if (node == NULL) return 0;'],
    ['set-value', '  node->value = value;'], ['set-next', '  node->next = NULL;'],
    ['link-tail', '  if (*tail != NULL) (*tail)->next = node;'], ['set-head', '  else *head = node;'],
    ['set-tail', '  *tail = node;'], ['return-append', '  return 1;'], ['end-append', '}'],
    ['blank-remove', ''], ['remove', 'static size_t remove_value(Node **head, Node **tail, int target, int remove_all) {'],
    ['init-removed', '  size_t removed = 0;'], ['init-prev', '  Node *prev = NULL;'], ['init-cur', '  Node *cur = *head;'],
    ['remove-condition', '  while (cur != NULL) {'], ['match', '    if (cur->value == target) {'],
    ['save-next', '      Node *next = cur->next;'], ['check-prev', '      if (prev == NULL) *head = next;'],
    ['relink-prev', '      else prev->next = next;'], ['check-tail', '      if (cur == *tail) *tail = prev;'],
    ['free-remove', '      free(cur);'], ['advance-delete', '      cur = next;'], ['increment-removed', '      ++removed;'],
    ['stop-first', '      if (!remove_all) break;'], ['else-match', '    } else {'],
    ['advance-prev', '      prev = cur;'], ['advance-cur', '      cur = cur->next;'], ['end-match', '    }'], ['end-remove-loop', '  }'],
    ['return-removed', '  return removed;'], ['end-remove', '}'],
    ['blank-main', ''], ['main', 'int main(void) {'],
    ['input', `  const int input[5] = {${LIST_REMOVAL_SAMPLES[safe.sample].values.join(', ')}};`], ['count', `  const size_t count = ${safe.count};`],
    ['initialize', '  Node *head = NULL, *tail = NULL;'], ['status', '  int status = 0;'], ['input-loop', '  for (size_t i = 0; i < count; ++i) {'],
    ['call-append', '    if (!append_node(&head, &tail, input[i])) {'], ['failure-output', '      printf("append failed at index=%zu\\n", i);'],
    ['failure-status', '      status = 1;'], ['break', '      break;'], ['end-failure', '    }'], ['end-input', '  }'],
    ['call-remove', `  size_t removed = remove_value(&head, &tail, ${safe.target}, ${safe.removeAll ? 1 : 0});`],
    ['print-removed', '  printf("removed=%zu\\n", removed);'], ['check-empty', '  if (head == NULL) {'],
    ['print-empty', '    puts("head=NULL, tail=NULL");'], ['else-empty', '  } else {'],
    ['print-endpoints', '    printf("head=%d, tail=%d\\n", head->value, tail->value);'], ['end-endpoints', '  }'],
    ['init-remaining', '  size_t remaining = 0;'], ['walk-cur', '  Node *cur = head;'], ['walk-condition', '  while (cur != NULL) {'],
    ['print', '    printf("value=%d\\n", cur->value);'], ['increment-remaining', '    ++remaining;'], ['walk-advance', '    cur = cur->next;'], ['end-walk', '  }'],
    ['summary', '  printf("remaining=%zu\\n", remaining);'], ['clear-cur', '  cur = NULL;'], ['clear-tail', '  tail = NULL;'],
    ['cleanup-condition', '  while (head != NULL) {'], ['cleanup-next', '    Node *next = head->next;'], ['free-cleanup', '    free(head);'],
    ['cleanup-advance', '    head = next;'], ['end-cleanup', '  }'], ['return', '  return status;'], ['end-main', '}'],
  ] as const
  type Location = typeof statements[number][0]
  const locations = Object.fromEntries(statements.map(([key], index) => [key, index + 1])) as Record<Location, number>
  const lines = statements.map(([, code], index) => ({ lineNumber: index + 1, code }))
  return { lines, locations, sourceText: lines.map(line => line.code).join('\n') }
}
type Location = keyof ReturnType<typeof buildListRemovalSource>['locations']
export type ListRemovalPhase = 'prepare' | 'blocked' | 'initialize' | 'appended' | 'build-failed' | 'built' | 'call-remove'
  | 'init-removed' | 'init-prev' | 'init-cur' | 'remove-condition' | 'match' | 'save-next' | 'set-head' | 'relink-prev'
  | 'check-tail' | 'free-remove' | 'advance-delete' | 'increment-removed' | 'stop-first' | 'deleted' | 'advance-prev' | 'advance-cur'
  | 'returned' | 'print-removed' | 'endpoints' | 'init-remaining' | 'walk-cur' | 'walk-condition' | 'print' | 'walked'
  | 'walk-advance' | 'summary' | 'clear-cur' | 'clear-tail' | 'cleanup-condition' | 'cleanup-next' | 'free-cleanup'
  | 'cleanup-advance' | 'cleanup-scope' | 'return' | 'done'
export interface ListRemovalFrame {
  index: number
  phase: ListRemovalPhase
  activeLine: number
  activePart: string
  explanation: string
  nodes: readonly Readonly<LinkedListNode>[]
  context: 'main' | 'remove' | 'walk' | 'cleanup'
  head: string
  tail: string
  headRef: string
  tailRef: string
  prev: string
  cur: string
  next: string
  inputIndex: number | null
  removed: number | null
  remaining: number | null
  attempts: number
  deleteReleases: number
  cleanupReleases: number
  output: string
  revealed: boolean
  exitCode: number | null
}
export function simulateListRemoval(config: ListRemovalConfig = DEFAULT_LIST_REMOVAL_CONFIG) {
  const source = buildListRemovalSource(config), issues = validateListRemovalConfig(config)
  const frames: ListRemovalFrame[] = [], nodes: LinkedListNode[] = [], accepted: number[] = [], values: number[] = []
  const state: Omit<ListRemovalFrame, 'index' | 'phase' | 'activeLine' | 'activePart' | 'explanation'> = {
    nodes, context: 'main', head: '—', tail: '—', headRef: '—', tailRef: '—', prev: '—', cur: '—', next: '—',
    inputIndex: null, removed: null, remaining: null, attempts: 0, deleteReleases: 0, cleanupReleases: 0,
    output: '', revealed: false, exitCode: null,
  }
  let status = 0, removed = 0, remaining = 0
  const add = (phase: ListRemovalPhase, location: Location, explanation: string) => {
    const activeLine = source.locations[location]
    frames.push({ ...state, nodes: nodes.map(node => ({ ...node })), index: frames.length,
      phase, activeLine, activePart: `line-${activeLine}`, explanation })
  }
  const getNode = (id: string) => nodes.find(node => node.id === id)!
  const result = (completed: boolean) => ({ source, frames, status: completed ? 'completed' as const : 'blocked' as const,
    message: issues.join(' '), accepted, values, removed, remaining, attempts: state.attempts,
    deleteReleases: state.deleteReleases, cleanupReleases: state.cleanupReleases, output: state.output, exitCode: state.exitCode })
  add('prepare', 'main', '沿用尾端插入建立串列，再展開目標刪除、頭尾更新與完整清理。')
  if (issues.length) { add('blocked', 'main', issues.join(' ')); return result(false) }
  state.head = 'NULL'; state.tail = 'NULL'; add('initialize', 'initialize', '空串列的 head 與 tail 都為 NULL。')
  for (let i = 0; i < config.count; i++) {
    state.inputIndex = i; state.attempts++
    if (state.attempts === config.failAt) {
      state.output += `append failed at index=${i}\n`; status = 1
      add('build-failed', 'failure-output', '尾端插入配置失敗，停止建立，保留已成功建立的串列供刪除與清理。')
      break
    }
    const node: LinkedListNode = { id: `B${nodes.length + 1}`, value: LIST_REMOVAL_SAMPLES[config.sample].values[i], next: 'NULL', status: 'live' }
    if (state.tail === 'NULL') state.head = node.id
    else getNode(state.tail).next = node.id
    state.tail = node.id; nodes.push(node); accepted.push(node.value!)
    add('appended', 'call-append', '將上一課的完整尾端插入呼叫視為一步，保留成功加入的順序。')
  }
  state.inputIndex = null; add('built', 'end-input', '建立結束，接下來逐步展開刪除函式。')
  state.context = 'remove'; state.headRef = '&main.head'; state.tailRef = '&main.tail'
  add('call-remove', 'call-remove', '傳入呼叫端的指標位址，讓函式能改寫 main.head 與 main.tail。')
  state.removed = 0; add('init-removed', 'init-removed', '刪除計數初始化為 0。')
  state.prev = 'NULL'; add('init-prev', 'init-prev', 'prev 從 NULL 開始，表示 cur 前面沒有節點。')
  state.cur = state.head; add('init-cur', 'init-cur', 'cur 從目前首節點開始。')
  while (true) {
    add('remove-condition', 'remove-condition', state.cur === 'NULL' ? 'cur 為 NULL，結束刪除搜尋。' : 'cur 非 NULL，可以檢查目前節點。')
    if (state.cur === 'NULL') break
    const node = getNode(state.cur)
    const matched = node.value === config.target
    add('match', 'match', matched ? '目前 value 符合目標，進入刪除分支。' : '目前 value 不符合，保留這個節點。')
    if (matched) {
      state.next = node.next; add('save-next', 'save-next', '先保存 cur->next，釋放後不再讀取原節點。')
      if (state.prev === 'NULL') {
        state.head = state.next; add('set-head', 'check-prev', '刪除首節點，透過 *head 改寫 main.head。')
      } else {
        getNode(state.prev).next = state.next; add('relink-prev', 'relink-prev', '讓前一個保留節點直接接到 next，略過目前節點。')
      }
      const wasTail = state.cur === state.tail
      if (wasTail) state.tail = state.prev
      add('check-tail', 'check-tail', wasTail ? '目前節點是尾端，先把 tail 改為 prev；唯一節點時 prev 是 NULL。' : '目前節點不是尾端，tail 保持不變。')
      node.status = 'freed'; node.value = null; node.next = '—'; state.deleteReleases++; state.cur = '失效，待改寫'
      add('free-remove', 'free-remove', '連結與頭尾更新完成，釋放 cur；之後不再讀取這個失效指標或節點。')
      state.cur = state.next; add('advance-delete', 'advance-delete', '直接把 cur 改寫為保存的 next。prev 保持原位置，仍是前一個保留節點。')
      removed++; state.removed = removed; add('increment-removed', 'increment-removed', '本次刪除完成，removed 增加一筆。')
      add('stop-first', 'stop-first', config.removeAll ? '選做模式繼續檢查新的 cur；prev 不前進，避免跳過連續命中。' : '核心模式只刪第一筆，離開搜尋迴圈。')
      state.next = '—'; add('deleted', config.removeAll ? 'end-match' : 'stop-first', '本輪暫存 next 離開作用域，已刪除節點的紀錄保留在圖中。')
      if (!config.removeAll) break
    } else {
      state.prev = state.cur; add('advance-prev', 'advance-prev', '保留目前節點，prev 前進到這個仍有效的節點。')
      state.cur = node.next; add('advance-cur', 'advance-cur', 'cur 沿 next 前進。')
    }
  }
  state.context = 'main'; state.headRef = '—'; state.tailRef = '—'; state.prev = '—'; state.cur = '—'; state.next = '—'
  add('returned', 'call-remove', '函式回傳刪除筆數，區域指標離開作用域；head 與 tail 的修改保留在 main。')
  state.output += `removed=${removed}\n`; add('print-removed', 'print-removed', '先輸出實際刪除筆數。找不到目標時為 0。')
  state.output += state.head === 'NULL' ? 'head=NULL, tail=NULL\n' : `head=${getNode(state.head).value}, tail=${getNode(state.tail).value}\n`
  add('endpoints', state.head === 'NULL' ? 'print-empty' : 'print-endpoints', '輸出刪除後的頭尾；空串列不解參照 NULL。')
  state.context = 'walk'; state.remaining = 0; add('init-remaining', 'init-remaining', '重新走訪保留的串列，計數初始化為 0。')
  state.cur = state.head; add('walk-cur', 'walk-cur', 'main 的走訪 cur 從新的 head 開始。')
  while (true) {
    add('walk-condition', 'walk-condition', state.cur === 'NULL' ? '已到串列結尾。' : '目前節點仍有效，可以輸出。')
    if (state.cur === 'NULL') break
    const node = getNode(state.cur)
    values.push(node.value!); state.output += `value=${node.value}\n`; add('print', 'print', '只輸出仍在串列中的保留節點。')
    remaining++; state.remaining = remaining; add('walked', 'increment-remaining', '保留節點計數增加一筆。')
    state.cur = node.next; add('walk-advance', 'walk-advance', '沿新的 next 連結前進。')
  }
  state.output += `remaining=${remaining}\n`; state.revealed = true; add('summary', 'summary', '輸出剩餘筆數，再清理所有保留節點。')
  state.context = 'cleanup'; state.cur = 'NULL'; add('clear-cur', 'clear-cur', '清空不再使用的 cur。')
  state.tail = 'NULL'; add('clear-tail', 'clear-tail', '開始清理前清空 tail，避免保留失效別名。')
  while (true) {
    add('cleanup-condition', 'cleanup-condition', state.head === 'NULL' ? '串列已清空，所有成功配置的節點都已釋放。' : '仍有保留節點需要釋放。')
    if (state.head === 'NULL') break
    const node = getNode(state.head)
    state.next = node.next; add('cleanup-next', 'cleanup-next', '保存保留串列的下一個節點。')
    node.status = 'freed'; node.value = null; node.next = '—'; state.cleanupReleases++; state.head = '失效，待改寫'
    add('free-cleanup', 'free-cleanup', '只釋放目前仍在串列中的節點；先前刪除的節點不會再次釋放。')
    state.head = state.next; add('cleanup-advance', 'cleanup-advance', 'head 直接改寫為保存的 next。')
    state.next = '—'; add('cleanup-scope', 'end-cleanup', '本輪 next 離開作用域。')
  }
  state.exitCode = status; add('return', 'return', `回傳 ${status}。刪除時釋放 ${state.deleteReleases} 個，清理時釋放 ${state.cleanupReleases} 個。`)
  state.context = 'main'; state.head = '—'; state.tail = '—'; state.cur = '—'; state.removed = null; state.remaining = null
  add('done', 'end-main', 'main 結束，區域變數離開作用域，保留本次輸出與節點生命週期紀錄。')
  return result(true)
}
