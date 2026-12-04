import { DEFAULT_RECORD_ERASE_CONFIG, RECORD_ERASE_ROWS, validateRecordEraseConfig, type RecordEraseConfig } from './recordEraseConfig'
import type { ScoreRecordValue } from './recordFields'
export * from './recordEraseConfig'

export function buildRecordEraseSource(config: RecordEraseConfig = DEFAULT_RECORD_ERASE_CONFIG) {
  const safe = validateRecordEraseConfig(config).length ? DEFAULT_RECORD_ERASE_CONFIG : config
  const statements = [
    ['stdio', '#include <stdio.h>'], ['stdlib', '#include <stdlib.h>'], ['stdint', '#include <stdint.h>'],
    ['record-type', 'typedef struct { int id; int score; } Record;'],
    ['list-type', 'typedef struct { Record *data; size_t used; size_t capacity; } RecordList;'],
    ['blank-erase', ''], ['erase', 'static int erase_at(RecordList *list, size_t index) {'],
    ['check-index', '  if (index >= list->used) return 0;'],
    ['shift-loop', '  for (size_t i = index; i + 1 < list->used; ++i) {'],
    ['shift', '    list->data[i] = list->data[i + 1];'], ['end-shift', '  }'],
    ['decrement', '  --list->used;'], ['return-erase', '  return 1;'], ['end-erase', '}'],
    ['blank-resize', ''], ['resize', 'static Record *resize_records(Record *data, size_t count) {'],
    ['inject-shrink', `  if (${safe.outcome === 'shrink-failure' ? 1 : 0}) return NULL; /* teaching: injected failure */`],
    ['realloc', '  return realloc(data, count * sizeof *data);'], ['end-resize', '}'],
    ['blank-compact', ''], ['compact', 'static int shrink_to_fit(RecordList *list) {'],
    ['check-empty', '  if (list->used == 0) {'], ['free-empty', '    free(list->data);'],
    ['clear-empty', '    list->data = NULL;'], ['reset-empty', '    list->capacity = 0;'],
    ['return-empty', '    return 1;'], ['end-empty', '  }'],
    ['check-size', '  if (list->used == list->capacity) return 1;'],
    ['request', '  Record *temp = resize_records(list->data, list->used);'],
    ['check-temp', '  if (temp == NULL) return 0;'], ['adopt', '  list->data = temp;'],
    ['capacity', '  list->capacity = list->used;'], ['return-compact', '  return 1;'], ['end-compact', '}'],
    ['blank-main', ''], ['main', 'int main(void) {'],
    ['input', `  const Record input[6] = {${RECORD_ERASE_ROWS.map(row => `{${row.id}, ${row.score}}`).join(', ')}};`],
    ['count', `  const size_t count = ${safe.count};`],
    ['initialize', `  RecordList list = {NULL, 0, ${safe.capacity}};`],
    ['byte-guard', '  if (list.capacity > SIZE_MAX / sizeof *list.data) return 2;'],
    ['allocate', `  list.data = ${safe.outcome === 'initial-failure' ? 'NULL; /* teaching: injected failure */' : 'malloc(list.capacity * sizeof *list.data);'}`],
    ['check-allocation', '  if (list.data == NULL) {'], ['initial-error', '    puts("initial allocation failed");'],
    ['return-error', '    return 1;'], ['end-allocation', '  }'],
    ['load-loop', '  for (size_t i = 0; i < count; ++i) {'], ['load', '    list.data[list.used] = input[i];'],
    ['load-increment', '    ++list.used;'], ['end-load', '  }'],
    ['call-erase', `  int removed = erase_at(&list, ${safe.eraseIndex});`], ['compact-result', '  int compacted = -1; /* -1: skipped */'],
    ['compact-option', `  if (${safe.compact ? 1 : 0}) {`], ['call-compact', '    compacted = shrink_to_fit(&list);'], ['end-option', '  }'],
    ['summary', '  printf("removed=%d, compacted=%d\\nused=%zu, capacity=%zu\\n", removed, compacted, list.used, list.capacity);'],
    ['output-loop', '  for (size_t i = 0; i < list.used; ++i) {'],
    ['print', '    printf("%d,%d\\n", list.data[i].id, list.data[i].score);'], ['end-output', '  }'],
    ['free', '  free(list.data);'], ['clear', '  list.data = NULL;'], ['reset', '  list.used = list.capacity = 0;'],
    ['return', '  return compacted == 0 ? 1 : 0;'], ['end-main', '}'],
  ] as const
  type Location = typeof statements[number][0]
  const locations = Object.fromEntries(statements.map(([key], index) => [key, index + 1])) as Record<Location, number>
  const lines = statements.map(([, code], index) => ({ lineNumber: index + 1, code }))
  return { lines, locations, sourceText: lines.map(line => line.code).join('\n') }
}
type Location = keyof ReturnType<typeof buildRecordEraseSource>['locations']
export type RecordErasePhase = 'prepare' | 'blocked' | 'initialize' | 'allocate' | 'check-allocation' | 'initial-error'
  | 'load' | 'load-increment' | 'loaded' | 'call-erase' | 'check-index' | 'shift-condition' | 'shift' | 'decrement' | 'erased'
  | 'call-compact' | 'check-empty' | 'free-empty' | 'clear-empty' | 'reset-empty' | 'check-size' | 'request'
  | 'resize-failure' | 'resized' | 'check-temp' | 'adopt' | 'capacity' | 'compacted' | 'skipped' | 'summary'
  | 'print' | 'free' | 'clear' | 'reset' | 'return' | 'done'
export interface RecordEraseFrame {
  index: number
  phase: RecordErasePhase
  activeLine: number
  activePart: string
  explanation: string
  used: number | null
  capacity: number | null
  rows: readonly (Readonly<ScoreRecordValue> | null)[] | null
  data: string
  temp: string
  cursor: number | null
  from: number | null
  removed: number | null
  compacted: number | null
  releases: number
  resizeCalls: number
  output: string
  exitCode: number | null
  revealed: boolean
}
export function simulateRecordErase(config: RecordEraseConfig = DEFAULT_RECORD_ERASE_CONFIG) {
  const source = buildRecordEraseSource(config)
  const issues = validateRecordEraseConfig(config)
  const frames: RecordEraseFrame[] = []
  const state: Omit<RecordEraseFrame, 'index' | 'phase' | 'activeLine' | 'activePart' | 'explanation'> = {
    used: null, capacity: null, rows: null, data: '—', temp: '—', cursor: null, from: null, removed: null,
    compacted: null, releases: 0, resizeCalls: 0, output: '', exitCode: null, revealed: false,
  }
  let rows: (ScoreRecordValue | null)[] = []
  let used = 0, capacity: number = config.capacity
  let remaining: ScoreRecordValue[] = []
  let finalUsed: number | null = null, finalCapacity: number | null = null
  function add(phase: RecordErasePhase, location: Location, explanation: string) {
    const activeLine = source.locations[location]
    frames.push({ ...state, rows: state.rows ? rows.map(row => row ? { ...row } : null) : null,
      index: frames.length, phase, activeLine, activePart: `line-${activeLine}`, explanation })
  }
  const result = (status: 'completed' | 'blocked') => ({ source, frames, status, message: issues.join(' '), remaining,
    finalUsed, finalCapacity, removed: state.removed, compacted: state.compacted, releases: state.releases,
    resizeCalls: state.resizeCalls, output: state.output, exitCode: state.exitCode })
  add('prepare', 'main', '先建立清單，再依索引刪除一筆，最後依設定收回多餘容量。')
  if (issues.length) { add('blocked', 'main', issues.join(' ')); return result('blocked') }
  state.used = 0; state.capacity = capacity; state.data = 'NULL'
  add('initialize', 'initialize', '先建立空清單欄位，尚未取得配置區塊。')
  if (config.outcome === 'initial-failure') {
    add('allocate', 'allocate', '教學注入初始配置失敗，data 為 NULL。')
    add('check-allocation', 'check-allocation', '沒有區塊可使用，略過載入、刪除與壓縮。')
    state.output = 'initial allocation failed\n'; state.revealed = true
    add('initial-error', 'initial-error', '輸出錯誤；尚未建立可使用的清單。')
    state.exitCode = 1
    add('return', 'return-error', '回傳 1；沒有配置區塊需要釋放。')
  } else {
    rows = Array.from({ length: capacity }, () => null); state.rows = rows; state.data = 'B1'
    add('allocate', 'allocate', '先檢查位元組數上限，再配置初始空間。所有格子尚未初始化。')
    add('check-allocation', 'check-allocation', '配置成功，接著只初始化指定筆數的完整紀錄。')
    for (let i = 0; i < config.count; i++) {
      state.cursor = i; rows[used] = { ...RECORD_ERASE_ROWS[i] }
      add('load', 'load', `將輸入 ${i} 的完整 Record 寫入索引 ${used}。`)
      used++; state.used = used
      add('load-increment', 'load-increment', '寫入完成後才增加有效筆數。')
    }
    state.cursor = null
    add('loaded', 'end-load', '載入結束；初始有效範圍是 [0, used)。')
    add('call-erase', 'call-erase', `嘗試刪除索引 ${config.eraseIndex}。`)
    const validIndex = config.eraseIndex < used
    add('check-index', 'check-index', validIndex ? '索引在有效範圍，才允許搬移與減少 used。' : '索引不在有效範圍，直接回傳 0，不讀寫任何元素。')
    if (validIndex) {
      state.cursor = config.eraseIndex
      while (true) {
        add('shift-condition', 'shift-loop', state.cursor + 1 < used ? '右側仍有有效紀錄，可整筆向左搬一格。' : '右側已無有效紀錄，停止搬移。')
        if (state.cursor + 1 >= used) break
        state.from = state.cursor + 1
        rows[state.cursor] = { ...rows[state.from]! }
        add('shift', 'shift', `把索引 ${state.from} 的完整紀錄搬到 ${state.cursor}；id 與 score 一起移動。`)
        state.cursor++; state.from = null
      }
      state.cursor = null; used--; state.used = used
      add('decrement', 'decrement', '搬移完成才減少 used。尾端可能保留舊值，但已不屬於有效紀錄。')
    }
    state.removed = validIndex ? 1 : 0
    add('erased', validIndex ? 'return-erase' : 'check-index', validIndex ? '刪除完成，其他紀錄的相對順序保持不變。' : '本次沒有刪除；清單內容與筆數都不變。')
    state.compacted = -1
    if (config.compact) {
      add('call-compact', 'call-compact', '獨立呼叫壓縮函式；壓縮失敗不會撤銷已完成的刪除。')
      add('check-empty', 'check-empty', used === 0 ? '有效筆數為 0，直接釋放，不呼叫 realloc(p, 0)。' : '仍有有效紀錄，繼續比較筆數與容量。')
      if (used === 0) {
        state.rows = null; state.data = '失效，待清空'; state.releases++
        add('free-empty', 'free-empty', '釋放原區塊，之後不再讀取這個失效指標。')
        state.data = 'NULL'; add('clear-empty', 'clear-empty', '把指標直接改寫為 NULL。')
        capacity = 0; state.capacity = 0; add('reset-empty', 'reset-empty', '容量歸零，清單回到空狀態。')
      } else {
        add('check-size', 'check-size', used === capacity ? '容量已等於有效筆數，不需要重新配置。' : '有多餘容量，嘗試收回空間。')
        if (used < capacity) {
          state.resizeCalls++
          add('request', 'request', `以 temp 接回縮小至 ${used} 格的結果，尚未改寫原指標與容量。`)
          if (config.outcome === 'shrink-failure') {
            state.temp = 'NULL'
            add('resize-failure', 'inject-shrink', '教學輔助函式回傳 NULL，原區塊繼續有效。')
            add('check-temp', 'check-temp', '回傳壓縮失敗，保留已刪除後的有效紀錄及原容量。')
          } else {
            rows = rows.slice(0, used); state.rows = rows; state.temp = 'B2'; state.data = '失效，待接回'
            add('resized', 'realloc', '成功縮小，保留前 used 筆資料。舊指標已失效，即使位址相同也不讀取。')
            add('check-temp', 'check-temp', 'temp 有效，可以接回新的區塊生命週期。')
            state.data = state.temp; add('adopt', 'adopt', '先接回有效指標。')
            capacity = used; state.capacity = used; add('capacity', 'capacity', '再把容量更新為有效筆數。')
          }
        }
      }
      state.compacted = state.temp === 'NULL' ? 0 : 1; state.temp = '—'
      add('compacted', 'call-compact', state.compacted ? '壓縮函式回傳成功；暫存指標離開作用域。' : '壓縮函式回傳失敗；刪除仍然有效，原區塊稍後仍需釋放。')
    } else {
      add('skipped', 'compact-option', '略過壓縮，compacted 保留 -1；刪除不會自行改變容量。')
    }
    finalUsed = used; finalCapacity = capacity; remaining = rows.slice(0, used).map(row => ({ ...row! }))
    state.revealed = true
    state.output = `removed=${state.removed}, compacted=${state.compacted}\nused=${used}, capacity=${capacity}\n`
    add('summary', 'summary', '分開輸出刪除與壓縮結果，以及目前有效筆數和容量。')
    remaining.forEach((row, i) => { state.cursor = i; state.output += `${row.id},${row.score}\n`; add('print', 'print', `只輸出有效索引 ${i}，不讀取尾端舊值或未初始化空格。`) })
    state.cursor = null
    if (capacity > 0) { state.releases++; state.data = '失效，待清空' }
    state.rows = null
    add('free', 'free', capacity > 0 ? '釋放目前仍持有的區塊一次。' : '空清單的指標為 NULL，free(NULL) 不做任何事。')
    state.data = 'NULL'; add('clear', 'clear', '直接把指標改寫為 NULL，不讀取原指標值。')
    state.used = 0; state.capacity = 0; add('reset', 'reset', '清理後筆數與容量歸零。')
    state.exitCode = state.compacted === 0 ? 1 : 0
    add('return', 'return', `回傳狀態 ${state.exitCode}；無論壓縮成功或失敗，清理都已完成。`)
  }
  state.used = null; state.capacity = null; state.data = '—'
  add('done', 'end-main', 'main 結束，清單離開作用域，保留本次主控台輸出。')
  return result('completed')
}
