import { StrictMode } from 'react'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ProgressProvider } from '../hooks/useLearningProgress'
import { getCourseProgress, isRecordEraseSavedState, loadProgress, PROGRESS_STORAGE_KEY } from '../state'
import { RecordEraseProjectPage } from './RecordEraseProjectPage'
const renderLesson = () => render(<StrictMode><ProgressProvider><MemoryRouter><RecordEraseProjectPage /></MemoryRouter></ProgressProvider></StrictMode>)
const checkpoint = () => fireEvent.click(screen.getByRole('button', { name: '前往下一個階段' }))
const phase = (name: string) => document.querySelector(`.allocation-execution[data-phase="${name}"]`) !== null
const slide = (name: string, value: number) => fireEvent.change(screen.getByRole('slider', { name }), { target: { value: String(value) } })
const outcome = (value: string) => fireEvent.change(screen.getByRole('combobox', { name: '配置結果' }), { target: { value } })
function predict(value: string) {
  fireEvent.change(screen.getByRole('textbox', { name: '預測 used 與 capacity' }), { target: { value } })
  fireEvent.click(screen.getByRole('button', { name: '提交預測' }))
}
function finishRun() {
  for (let i = 0; i < 10 && !phase('done'); i++) {
    fireEvent.click(screen.queryByRole('button', { name: '前往下一個階段' }) ?? screen.getByRole('button', { name: '查看最後結果' }))
  }
  expect(phase('done')).toBe(true)
}
beforeEach(() => window.localStorage.clear())

it('tracks full-record shifts, stale tail values, capacity changes, and final cleanup', { timeout: 15000 }, () => {
  renderLesson(); predict('5')
  expect(screen.getByRole('alert')).toHaveTextContent('0 到 8')
  predict('5，5'); checkpoint()
  expect(phase('loaded')).toBe(true)
  const next = screen.getByRole('button', { name: /執行下一步/ })
  for (let i = 0; i < 4; i++) fireEvent.click(next)
  expect(phase('shift')).toBe(true)
  expect(screen.getByLabelText('目前索引')).toHaveTextContent('2')
  expect(screen.getByLabelText('搬移來源')).toHaveTextContent('3')
  expect(screen.getByLabelText('有效筆數')).toHaveTextContent('6')
  expect(document.querySelector('.source-code-panel__line.is-active')).toHaveTextContent('list->data[i] = list->data[i + 1];')
  checkpoint(); expect(phase('erased')).toBe(true)
  expect(screen.getByLabelText('有效筆數')).toHaveTextContent('5')
  expect(screen.getByLabelText('配置容量')).toHaveTextContent('8')
  expect(screen.getByText('舊值，不在有效範圍')).toBeInTheDocument()
  expect(screen.getAllByText('未初始化，不可讀取')).toHaveLength(2)
  checkpoint(); expect(phase('compacted')).toBe(true)
  expect(screen.getByLabelText('配置容量')).toHaveTextContent('5')
  const table = screen.getByRole('table', { name: '刪除紀錄資料表' })
  expect(within(table).getAllByRole('row').slice(1).map(row => within(row).getAllByRole('cell')[0].textContent)).toEqual(['101', '205', '444', '509', '610'])
  expect(screen.queryByText(/預測正確/)).not.toBeInTheDocument()
  checkpoint(); expect(screen.getByText(/預測正確/)).toBeInTheDocument()
  checkpoint(); expect(phase('reset')).toBe(true)
  expect(screen.getByLabelText('清單指標')).toHaveTextContent('NULL')
  expect(screen.getByLabelText('有效筆數')).toHaveTextContent('0')
  finishRun()
  expect(screen.getByLabelText('紀錄刪除輸出').textContent).toBe('removed=1, compacted=1\nused=5, capacity=5\n101,75\n205,90\n444,88\n509,100\n610,60\n')
  expect(screen.getByLabelText('釋放區塊數')).toHaveTextContent('1')
  expect(loadProgress().lessons['projects-record-erase']?.guidedRunCompleted).toBe(true)
})

it('keeps deletion results and the original owner when shrinking fails', () => {
  renderLesson(); outcome('shrink-failure'); predict('5 8'); checkpoint(); checkpoint()
  const next = screen.getByRole('button', { name: /執行下一步/ })
  for (let i = 0; i < 12 && !phase('check-temp'); i++) fireEvent.click(next)
  expect(phase('check-temp')).toBe(true)
  expect(screen.getByLabelText('暫存指標')).toHaveTextContent('NULL')
  expect(screen.getByLabelText('清單指標')).toHaveTextContent('B1')
  expect(screen.getByLabelText('有效筆數')).toHaveTextContent('5')
  expect(screen.getByLabelText('配置容量')).toHaveTextContent('8')
  finishRun()
  expect(screen.getByLabelText('紀錄刪除輸出')).toHaveTextContent('removed=1, compacted=0')
  expect(screen.getByLabelText('程式回傳值')).toHaveTextContent('1')
  expect(screen.getByLabelText('釋放區塊數')).toHaveTextContent('1')
})

it.each([0, 1])('clears an empty list from %i initial records without a realloc call', count => {
  renderLesson(); slide('初始有效筆數', count); slide('刪除索引（從 0 開始）', 0); outcome('shrink-failure'); predict('0 0')
  finishRun()
  expect(screen.getByLabelText('紀錄刪除輸出')).toHaveTextContent('used=0, capacity=0')
  expect(screen.getByLabelText('縮小配置次數')).toHaveTextContent('0')
  expect(screen.getByLabelText('釋放區塊數')).toHaveTextContent('1')
  expect(screen.getByLabelText('程式回傳值')).toHaveTextContent('0')
})

it('rejects an out-of-range index and skips a shrink when capacity already equals used', () => {
  renderLesson(); slide('刪除索引（從 0 開始）', 6); outcome('shrink-failure')
  fireEvent.click(screen.getByText('選做：保留容量或收回空間'))
  fireEvent.change(screen.getByRole('combobox', { name: '初始容量' }), { target: { value: '6' } })
  predict('6 6'); finishRun()
  expect(screen.getByLabelText('紀錄刪除輸出')).toHaveTextContent('removed=0, compacted=1')
  expect(screen.getByLabelText('縮小配置次數')).toHaveTextContent('0')
  expect(screen.getByLabelText('紀錄刪除輸出')).toHaveTextContent('330,0')
})

it('reports initial allocation failure without fabricating a summary or reading records', () => {
  renderLesson(); outcome('initial-failure'); predict('0 0'); finishRun()
  expect(screen.getByLabelText('紀錄刪除輸出').textContent).toBe('initial allocation failed\n')
  expect(screen.getByText(/沒有建立可使用的清單，因此沒有/)).toBeInTheDocument()
  expect(within(screen.getByRole('table', { name: '刪除紀錄資料表' })).getAllByRole('row')).toHaveLength(1)
  expect(screen.getByLabelText('釋放區塊數')).toHaveTextContent('0')
  expect(screen.getByLabelText('程式回傳值')).toHaveTextContent('1')
})

it('resets playback on settings changes and restores every optional control on reload', () => {
  vi.useFakeTimers()
  try {
    const view = renderLesson(); predict('5 5')
    fireEvent.click(screen.getByRole('button', { name: '紀錄刪除執行：開始播放' }))
    act(() => vi.advanceTimersByTime(760))
    fireEvent.click(screen.getByText('選做：保留容量或收回空間'))
    fireEvent.click(screen.getByRole('checkbox', { name: '刪除後壓縮容量' }))
    act(() => vi.advanceTimersByTime(10000))
    expect(phase('prepare')).toBe(true)
    expect(screen.queryByRole('button', { name: /執行下一步/ })).not.toBeInTheDocument()
    expect(loadProgress().lessons['projects-record-erase']?.guidedRunCompleted).toBe(false)
    slide('初始有效筆數', 4); slide('刪除索引（從 0 開始）', 1); outcome('shrink-failure')
    fireEvent.change(screen.getByRole('combobox', { name: '初始容量' }), { target: { value: '6' } })
    view.unmount(); renderLesson()
    expect(screen.getByRole('slider', { name: '初始有效筆數' })).toHaveValue('4')
    expect(screen.getByRole('slider', { name: '刪除索引（從 0 開始）' })).toHaveValue('1')
    expect(screen.getByRole('combobox', { name: '配置結果' })).toHaveValue('shrink-failure')
    fireEvent.click(screen.getByText('選做：保留容量或收回空間'))
    expect(screen.getByRole('combobox', { name: '初始容量' })).toHaveValue('6')
    expect(screen.getByRole('checkbox', { name: '刪除後壓縮容量' })).not.toBeChecked()
    predict('3 6'); finishRun()
    expect(screen.getByLabelText('紀錄刪除輸出')).toHaveTextContent('removed=1, compacted=-1')
    expect(screen.getByLabelText('縮小配置次數')).toHaveTextContent('0')
  } finally { vi.useRealTimers() }
})

it('stores independent challenges and supports keyboard selection', () => {
  renderLesson()
  function solve(answer: string) {
    fireEvent.change(screen.getByRole('textbox', { name: /你的答案/ }), { target: { value: answer } })
    fireEvent.click(screen.getByRole('button', { name: '檢查答案' }))
  }
  solve('101 205 330'); expect(loadProgress().lessons['projects-record-erase']?.completedChallengeIds ?? []).toEqual([])
  solve('101 330 444')
  fireEvent.keyDown(screen.getByRole('tab', { name: /整筆向左搬移/ }), { key: 'ArrowRight' }); solve('5 8 1')
  fireEvent.keyDown(screen.getByRole('tab', { name: /刪除成功/ }), { key: 'End' }); solve('0 0 0')
  expect(screen.getByLabelText('本單元學習進度')).toHaveTextContent('單元完成')
  expect(getCourseProgress(loadProgress())).toMatchObject({ totalLessons: 44, totalChallenges: 132, completedChallenges: 3 })
})

it('synchronizes cross-tab settings and clears playback and answers without rewriting storage', () => {
  renderLesson()
  fireEvent.change(screen.getByRole('textbox', { name: /你的答案/ }), { target: { value: '101 330 444' } })
  fireEvent.click(screen.getByRole('button', { name: '檢查答案' }))
  window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify({ version: 2, lastVisitedLessonId: 'projects-record-erase', lessons: {
    'projects-record-erase': { guidedRunCompleted: true, completedChallengeIds: [], savedState: { count: 0, eraseIndex: 0, capacity: 6, compact: false, outcome: 'success' } },
  } }))
  act(() => window.dispatchEvent(new StorageEvent('storage', { key: PROGRESS_STORAGE_KEY })))
  expect(screen.getByRole('slider', { name: '初始有效筆數' })).toHaveValue('0')
  expect(screen.getByRole('button', { name: /執行下一步/ })).toBeEnabled()
  act(() => { window.localStorage.removeItem(PROGRESS_STORAGE_KEY); window.dispatchEvent(new StorageEvent('storage', { key: PROGRESS_STORAGE_KEY })) })
  expect(window.localStorage.getItem(PROGRESS_STORAGE_KEY)).toBeNull()
  expect(screen.queryByRole('button', { name: /執行下一步/ })).not.toBeInTheDocument()
  expect(screen.getByRole('textbox', { name: /你的答案/ })).toHaveValue('')
  expect(screen.queryByText(/答對了/)).not.toBeInTheDocument()
  predict('5 5'); finishRun()
  expect(loadProgress().lessons['projects-record-erase']?.guidedRunCompleted).toBe(true)
})

it('recovers malformed settings while preserving earlier dynamic list progress', () => {
  const previous = { guidedRunCompleted: true, completedChallengeIds: ['dynamic-records-growth-count'], savedState: { sample: 'mixed', count: 6, growth: 'double', failAt: 0 } }
  window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify({ version: 2, lastVisitedLessonId: 'projects-record-erase', lessons: {
    'projects-dynamic-records': previous,
    'projects-record-erase': { guidedRunCompleted: true, completedChallengeIds: [], savedState: { count: 6, eraseIndex: 2, capacity: 8, compact: 'true', outcome: 'success' } },
  } }))
  expect(loadProgress().lessons['projects-dynamic-records']).toEqual(previous)
  expect(loadProgress().lessons['projects-record-erase']).toMatchObject({ guidedRunCompleted: false, savedState: { count: 6, eraseIndex: 2, capacity: 8, compact: true, outcome: 'success' } })
  for (const value of [null, [], { count: 6, eraseIndex: 0, capacity: 8, compact: true, outcome: { toString: null } }, { count: '6', eraseIndex: 0, capacity: 8, compact: true, outcome: 'success' }]) expect(isRecordEraseSavedState(value)).toBe(false)
})
