import { DEFAULT_SORTED_RECORDS_CONFIG, SORTED_RECORD_SAMPLES, validateSortedRecordsConfig, type SortedRecordsConfig } from './sortedRecordsConfig'
import type { ScoreRecordValue } from './recordFields'
export * from './sortedRecordsConfig'

export function buildSortedRecordsSource(config: SortedRecordsConfig = DEFAULT_SORTED_RECORDS_CONFIG) {
  const safe = validateSortedRecordsConfig(config).length ? DEFAULT_SORTED_RECORDS_CONFIG : config
  const statements = [
    ['stdio', '#include <stdio.h>'], ['stdlib', '#include <stdlib.h>'], ['stdint', '#include <stdint.h>'],
    ['record-type', 'typedef struct { int id; int score; } Record;'],
    ['list-type', 'typedef struct { Record *data; size_t used; size_t capacity; } RecordList;'],
    ['blank-bound', ''], ['bound', 'static size_t bound_score(const Record rows[], size_t count, int target, int after_equal) {'],
    ['bounds', '  size_t left = 0, right = count;'], ['condition', '  while (left < right) {'],
    ['mid', '    size_t mid = left + (right - left) / 2;'],
    ['compare', '    if (rows[mid].score < target || (after_equal && rows[mid].score == target)) {'],
    ['move-left', '      left = mid + 1;'], ['bound-else', '    } else {'], ['move-right', '      right = mid;'],
    ['end-bound-if', '    }'], ['end-bound-loop', '  }'], ['return-bound', '  return left;'], ['end-bound', '}'],
    ['blank-resize', ''], ['resize', 'static Record *resize_records(Record *data, size_t capacity) {'],
    ['attempt-static', '  static int attempt = 0;'], ['attempt', '  ++attempt;'],
    ['inject', `  if (attempt == ${safe.failAt}) return NULL; /* teaching: injected failure */`],
    ['realloc', '  return realloc(data, capacity * sizeof *data);'], ['end-resize', '}'],
    ['blank-insert', ''], ['insert', 'static int insert_sorted(RecordList *list, Record value) {'],
    ['full', '  if (list->used == list->capacity) {'], ['limit', '    size_t limit = SIZE_MAX / sizeof *list->data;'],
    ['next-declare', '    size_t next;'], ['first-capacity', '    if (list->capacity == 0) next = 2;'],
    ['double-guard', '    else if (list->capacity > limit / 2) return 0;'], ['double', '    else next = list->capacity * 2;'],
    ['byte-guard', '    if (next > limit) return 0;'], ['request', '    Record *temp = resize_records(list->data, next);'],
    ['check', '    if (temp == NULL) return 0;'], ['adopt', '    list->data = temp;'], ['capacity', '    list->capacity = next;'], ['scope', '  }'],
    ['position', '  size_t pos = bound_score(list->data, list->used, value.score, 1);'],
    ['shift-loop', '  for (size_t i = list->used; i > pos; --i) {'], ['shift', '    list->data[i] = list->data[i - 1];'], ['end-shift', '  }'],
    ['place', '  list->data[pos] = value;'], ['increment', '  ++list->used;'], ['return-insert', '  return 1;'], ['end-insert', '}'],
    ['blank-main', ''], ['main', 'int main(void) {'],
    ['input', `  const Record input[6] = {${SORTED_RECORD_SAMPLES[safe.sample].rows.map(row => `{${row.id}, ${row.score}}`).join(', ')}};`],
    ['count', `  const size_t count = ${safe.count};`], ['initialize', '  RecordList list = {NULL, 0, 0};'], ['status', '  int status = 0;'],
    ['input-loop', '  for (size_t i = 0; i < count; ++i) {'], ['call', '    if (!insert_sorted(&list, input[i])) {'],
    ['failure-output', '      printf("insert failed at index=%zu\\n", i);'], ['failure-status', '      status = 1;'], ['break', '      break;'],
    ['end-failure', '    }'], ['end-input', '  }'],
    ['lower', `  size_t begin = bound_score(list.data, list.used, ${safe.low}, 0);`],
    ['upper', `  size_t end = bound_score(list.data, list.used, ${safe.high}, 1);`],
    ['summary', '  printf("used=%zu, capacity=%zu\\nbegin=%zu, end=%zu, matches=%zu\\n", list.used, list.capacity, begin, end, end - begin);'],
    ['output-loop', '  for (size_t i = begin; i < end; ++i) {'], ['print', '    printf("%d,%d\\n", list.data[i].id, list.data[i].score);'], ['end-output', '  }'],
    ['free', '  free(list.data);'], ['clear', '  list.data = NULL;'], ['reset', '  list.used = list.capacity = 0;'], ['return', '  return status;'], ['end-main', '}'],
  ] as const
  type Location = typeof statements[number][0]
  const locations = Object.fromEntries(statements.map(([key], index) => [key, index + 1])) as Record<Location, number>
  const lines = statements.map(([, code], index) => ({ lineNumber: index + 1, code }))
  return { lines, locations, sourceText: lines.map(line => line.code).join('\n') }
}
type Location = keyof ReturnType<typeof buildSortedRecordsSource>['locations']
export type SortedRecordsPhase = 'prepare' | 'blocked' | 'initialize' | 'call' | 'full' | 'guard' | 'request' | 'attempt'
  | 'injected-failure' | 'resized' | 'check' | 'adopt' | 'capacity' | 'scope' | 'bound-call' | 'bounds' | 'condition'
  | 'mid' | 'compare' | 'move-left' | 'move-right' | 'return-bound' | 'receive-bound' | 'shift-condition' | 'shift' | 'decrement'
  | 'place' | 'increment' | 'inserted' | 'failed' | 'ready' | 'summary' | 'print' | 'free' | 'clear' | 'reset' | 'return' | 'done'
export interface SortedRecordsSearch {
  kind: 'insert' | 'lower' | 'upper'
  target: number
  left: number
  right: number
  mid: number | null
}
export interface SortedRecordsFrame {
  index: number
  phase: SortedRecordsPhase
  activeLine: number
  activePart: string
  explanation: string
  rows: readonly (Readonly<ScoreRecordValue> | null)[] | null
  used: number | null
  capacity: number | null
  data: string
  temp: string
  next: number | null
  inputIndex: number | null
  cursor: number | null
  pos: number | null
  hole: number | null
  pending: Readonly<ScoreRecordValue> | null
  search: Readonly<SortedRecordsSearch> | null
  begin: number | null
  end: number | null
  attempts: number
  releases: number
  exitCode: number | null
  output: string
  report: string
  revealed: boolean
}
export function simulateSortedRecords(config: SortedRecordsConfig = DEFAULT_SORTED_RECORDS_CONFIG) {
  const source = buildSortedRecordsSource(config)
  const issues = validateSortedRecordsConfig(config)
  const frames: SortedRecordsFrame[] = []
  const state: Omit<SortedRecordsFrame, 'index' | 'phase' | 'activeLine' | 'activePart' | 'explanation'> = {
    rows: null, used: null, capacity: null, data: '—', temp: '—', next: null, inputIndex: null, cursor: null,
    pos: null, hole: null, pending: null, search: null, begin: null, end: null, attempts: 0, releases: 0,
    exitCode: null, output: '', report: '', revealed: false,
  }
  let rows: (ScoreRecordValue | null)[] = []
  let used = 0, capacity = 0, generation = 0, status = 0
  let sorted: ScoreRecordValue[] = [], matches: ScoreRecordValue[] = []
  let queryBegin: number | null = null, queryEnd: number | null = null
  const add = (phase: SortedRecordsPhase, location: Location, explanation: string) => {
    const activeLine = source.locations[location]
    frames.push({ ...state, rows: state.rows ? rows.map(row => row ? { ...row } : null) : null,
      search: state.search ? { ...state.search } : null, pending: state.pending ? { ...state.pending } : null,
      index: frames.length, phase, activeLine, activePart: `line-${activeLine}`, explanation })
  }
  const result = (completed: boolean) => ({ source, frames, status: completed ? 'completed' as const : 'blocked' as const,
    message: issues.join(' '), sorted, matches, used, capacity, attempts: state.attempts, releases: state.releases,
    begin: queryBegin, end: queryEnd, output: state.output, report: state.report, exitCode: state.exitCode })
  function bound(kind: SortedRecordsSearch['kind'], target: number) {
    const call: Location = kind === 'insert' ? 'position' : kind === 'lower' ? 'lower' : 'upper'
    add('bound-call', call, kind === 'insert' ? '以「第一筆大於新分數」作為插入位置，保留同分先後順序。' : kind === 'lower' ? '查詢下界：第一筆分數至少達到 low。' : '查詢上界：第一筆分數超過 high。')
    let left = 0, right = used
    state.search = { kind, target, left, right, mid: null }
    add('bounds', 'bounds', `只搜尋有效範圍 [0, ${used})，不把容量當成筆數。`)
    while (true) {
      add('condition', 'condition', left < right ? '候選範圍非空，可以計算中點。' : '候選範圍為空，邊界已確定。')
      if (left >= right) break
      const mid = left + Math.floor((right - left) / 2)
      state.search = { kind, target, left, right, mid }
      add('mid', 'mid', `中點 ${mid} 小於 used，可以讀取已初始化紀錄。`)
      const moveLeft = rows[mid]!.score < target || (kind !== 'lower' && rows[mid]!.score === target)
      add('compare', 'compare', moveLeft ? '這筆位於邊界之前，將 left 移到 mid + 1。' : '這筆可能就是邊界，將 right 縮到 mid。')
      if (moveLeft) { left = mid + 1; state.search = { kind, target, left, right, mid }; add('move-left', 'move-left', `left 改為 ${left}。`) }
      else { right = mid; state.search = { kind, target, left, right, mid }; add('move-right', 'move-right', `right 改為 ${right}。`) }
      state.search = { kind, target, left, right, mid: null }
    }
    add('return-bound', 'return-bound', `回傳邊界 ${left}，可以等於 used。`)
    state.search = null
    if (kind === 'insert') state.pos = left
    else if (kind === 'lower') state.begin = left
    else state.end = left
    add('receive-bound', call, `${kind === 'insert' ? 'pos' : kind === 'lower' ? 'begin' : 'end'} 接到 ${left}。`)
    return left
  }
  add('prepare', 'main', '每次插入完成都維持分數遞增；最後用兩個邊界查詢成功接收的資料。')
  if (issues.length) { add('blocked', 'main', issues.join(' ')); return result(false) }
  state.used = 0; state.capacity = 0; state.data = 'NULL'
  add('initialize', 'initialize', '從尚未配置的空清單開始。')
  for (let inputIndex = 0; inputIndex < config.count; inputIndex++) {
    state.inputIndex = inputIndex; state.pending = { ...SORTED_RECORD_SAMPLES[config.sample].rows[inputIndex] }
    add('call', 'call', '把完整紀錄以值傳入 insert_sorted，移動資料時仍保留這份副本。')
    add('full', 'full', used === capacity ? '容量已滿，先擴充再搜尋與搬移。' : '已有可用空格，略過配置。')
    if (used === capacity) {
      const next = capacity === 0 ? 2 : capacity * 2
      state.next = next
      add('guard', 'byte-guard', `先檢查元素上限與加倍安全性，下一次容量為 ${next}。`)
      add('request', 'request', '以 temp 接收結果，失敗前不改寫原有指標。')
      state.attempts++; add('attempt', 'attempt', `第 ${state.attempts} 次配置嘗試。`)
      if (state.attempts === config.failAt) {
        state.temp = 'NULL'; add('injected-failure', 'inject', '教學輔助函式注入失敗，原區塊與紀錄不變。')
        add('check', 'check', 'temp 為 NULL，回傳失敗，不進行插入搜尋或右移。')
        state.temp = '—'; state.next = null; state.pending = null
        state.output += `insert failed at index=${inputIndex}\n`; status = 1
        add('failed', 'failure-output', '停止接收新紀錄，稍後仍會查詢已成功加入的有序資料。')
        break
      }
      generation++; rows = [...rows, ...Array.from({ length: next - capacity }, () => null)]; state.rows = rows
      state.temp = `B${generation}`; if (capacity) state.data = '失效，待接回'
      add('resized', 'realloc', '成功擴充，原有紀錄保留，新增空格尚未初始化。B 編號表示生命週期，與實際位址無關。')
      add('check', 'check', 'temp 有效；不讀取或比較成功 realloc 後的舊指標。')
      state.data = state.temp; add('adopt', 'adopt', '先接回新的有效指標。')
      capacity = next; state.capacity = next; add('capacity', 'capacity', '再更新容量。')
      state.temp = '—'; state.next = null; add('scope', 'scope', 'temp 與 next 離開擴充分支的作用域。')
    }
    const pos = bound('insert', state.pending!.score)
    state.cursor = used; state.hole = used
    while (true) {
      add('shift-condition', 'shift-loop', state.cursor > pos ? '仍未到插入位置，右移一筆。' : '已到插入位置，停止右移。')
      if (state.cursor <= pos) break
      rows[state.cursor] = { ...rows[state.cursor - 1]! }; state.hole = state.cursor - 1
      add('shift', 'shift', `索引 ${state.cursor - 1} 的完整紀錄複製到 ${state.cursor}。目的格小於 capacity，來源格小於 used。`)
      state.cursor--; add('decrement', 'shift-loop', 'i 減一，繼續向左檢查。')
    }
    state.cursor = null; rows[pos] = { ...state.pending! }; state.hole = null
    add('place', 'place', '把保留的完整紀錄放入 pos，同分紀錄維持原始先後。')
    used++; state.used = used; add('increment', 'increment', '寫入完成後才增加 used。有效範圍重新成為完整的有序清單。')
    state.pending = null; state.pos = null; add('inserted', 'return-insert', '插入成功；下一筆也會從有序清單開始。')
  }
  state.inputIndex = null; sorted = rows.slice(0, used).map(row => ({ ...row! }))
  add('ready', 'end-input', '接收結束；接下來只查詢成功加入的有效紀錄。')
  const begin = bound('lower', config.low), end = bound('upper', config.high)
  queryBegin = begin; queryEnd = end
  matches = sorted.slice(begin, end)
  state.revealed = true
  state.output += `used=${used}, capacity=${capacity}\nbegin=${begin}, end=${end}, matches=${end - begin}\n`
  add('summary', 'summary', '分數包含上下界，結果索引使用 [begin, end)。')
  matches.forEach((row, index) => {
    state.cursor = begin + index
    const line = `${row.id},${row.score}\n`; state.output += line; state.report += line
    add('print', 'print', '只輸出符合範圍且已初始化的紀錄。')
  })
  state.cursor = null; state.rows = null
  if (capacity) { state.releases++; state.data = '失效，待清空' }
  add('free', 'free', capacity ? '釋放目前仍持有的區塊一次。' : 'data 為 NULL，free(NULL) 不做任何事。')
  state.data = 'NULL'; add('clear', 'clear', '直接把指標改寫為 NULL。')
  state.used = 0; state.capacity = 0; add('reset', 'reset', '清理後筆數與容量歸零。')
  state.exitCode = status; add('return', 'return', `回傳狀態 ${status}。配置失敗後的部分查詢與清理也已完成。`)
  state.used = null; state.capacity = null; state.data = '—'; state.begin = null; state.end = null
  add('done', 'end-main', 'main 結束，區域變數離開作用域，主控台保留本次結果。')
  return result(true)
}
