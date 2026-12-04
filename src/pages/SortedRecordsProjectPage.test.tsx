import { StrictMode } from 'react'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ProgressProvider } from '../hooks/useLearningProgress'
import { getCourseProgress, isSortedRecordsSavedState, loadProgress, PROGRESS_STORAGE_KEY } from '../state'
import { SortedRecordsProjectPage } from './SortedRecordsProjectPage'
const renderLesson = () => render(<StrictMode><ProgressProvider><MemoryRouter><SortedRecordsProjectPage /></MemoryRouter></ProgressProvider></StrictMode>)
const checkpoint = () => fireEvent.click(screen.getByRole('button', { name: '前往下一個階段' }))
const phase = (name: string) => document.querySelector(`.allocation-execution[data-phase="${name}"]`) !== null
const slide = (name: string, value: number) => fireEvent.change(screen.getByRole('slider', { name }), { target: { value: String(value) } })
const failure = (value: number) => fireEvent.change(screen.getByRole('combobox', { name: '注入配置失敗' }), { target: { value: String(value) } })
function predict(value: string) {
  fireEvent.change(screen.getByRole('textbox', { name: '預測 begin 與 end' }), { target: { value } })
  fireEvent.click(screen.getByRole('button', { name: '提交預測' }))
}
function finishRun() {
  for (let i = 0; i < 14 && !phase('done'); i++) fireEvent.click(screen.queryByRole('button', { name: '前往下一個階段' }) ?? screen.getByRole('button', { name: '查看最後結果' }))
  expect(phase('done')).toBe(true)
}
beforeEach(() => window.localStorage.clear())

it('keeps ties stable while growing capacity and downloads the complete matching range', { timeout: 15000 }, () => {
  renderLesson(); predict('5 2')
  expect(screen.getByRole('alert')).toHaveTextContent('begin 不超過 end')
  predict('2，5')
  for (let i = 0; i < 6; i++) checkpoint()
  expect(phase('inserted')).toBe(true)
  expect(screen.getByLabelText('有效筆數')).toHaveTextContent('6')
  expect(screen.getByLabelText('配置容量')).toHaveTextContent('8')
  expect(screen.getByLabelText('配置嘗試次數')).toHaveTextContent('3')
  const table = screen.getByRole('table', { name: '有序紀錄資料表' })
  expect(within(table).getAllByRole('row').slice(1, 7).map(row => within(row).getAllByRole('cell')[0].textContent)).toEqual(['16', '12', '11', '13', '15', '14'])
  expect(within(table).getAllByText('未初始化，不可讀取')).toHaveLength(2)
  expect(screen.queryByText(/預測正確/)).not.toBeInTheDocument()
  checkpoint(); expect(phase('ready')).toBe(true)
  checkpoint(); expect(phase('summary')).toBe(true)
  expect(screen.getByText(/預測正確/)).toBeInTheDocument()
  expect(screen.getByLabelText('查詢邊界')).toHaveTextContent('begin 2，end 5，筆數 3')
  finishRun()
  expect(screen.getByLabelText('有序清單輸出').textContent).toBe('used=6, capacity=8\nbegin=2, end=5, matches=3\n11,80\n13,80\n15,80\n')
  expect(screen.getByRole('link', { name: '下載本次區間結果' })).toHaveAttribute('href', 'data:text/plain;charset=utf-8,11%2C80%0A13%2C80%0A15%2C80%0A')
  expect(screen.getByLabelText('釋放區塊數')).toHaveTextContent('1')
  expect(loadProgress().lessons['projects-sorted-records']?.guidedRunCompleted).toBe(true)
})

it('traces an insertion bound within used and preserves the pending value during a right shift', () => {
  renderLesson(); predict('2 5'); checkpoint()
  const next = screen.getByRole('button', { name: /執行下一步/ })
  for (let i = 0; i < 20 && !phase('mid'); i++) fireEvent.click(next)
  expect(phase('mid')).toBe(true)
  expect(screen.getByLabelText('搜尋種類')).toHaveTextContent('插入上界')
  expect(screen.getByLabelText('搜尋候選範圍')).toHaveTextContent('[0, 1)')
  expect(screen.getByLabelText('搜尋 mid')).toHaveTextContent('0')
  for (let i = 0; i < 20 && !phase('shift'); i++) fireEvent.click(next)
  expect(phase('shift')).toBe(true)
  expect(screen.getByLabelText('待加入紀錄')).toHaveTextContent('12,60')
  expect(screen.getByLabelText('目前索引')).toHaveTextContent('1')
  expect(screen.getByLabelText('有效筆數')).toHaveTextContent('1')
  expect(document.querySelector('.source-code-panel__line.is-active')).toHaveTextContent('list->data[i] = list->data[i - 1];')
  expect(screen.getByText('待填位置（追蹤標記）')).toBeInTheDocument()
  checkpoint()
  expect(screen.getByLabelText('有效筆數')).toHaveTextContent('2')
})

it('queries and downloads only accepted records after a later allocation failure', () => {
  renderLesson()
  fireEvent.click(screen.getByText('選做：失敗後仍能查詢什麼？'))
  fireEvent.click(screen.getByRole('button', { name: '載入部分查詢練習' }))
  predict('1 3'); finishRun()
  expect(screen.getByLabelText('有序清單輸出').textContent).toBe('insert failed at index=4\nused=4, capacity=4\nbegin=1, end=3, matches=2\n11,80\n13,80\n')
  expect(screen.getByText(/本次接收因配置失敗而提早停止/)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: '下載本次區間結果' })).toHaveAttribute('href', 'data:text/plain;charset=utf-8,11%2C80%0A13%2C80%0A')
  expect(screen.getByLabelText('程式回傳值')).toHaveTextContent('1')
})

it('does not search the spare capacity of an all-equal list', () => {
  renderLesson()
  fireEvent.click(screen.getByText('選做：失敗後仍能查詢什麼？'))
  fireEvent.click(screen.getByRole('button', { name: '載入同分空結果練習' }))
  predict('6 6'); finishRun()
  expect(screen.getByLabelText('有序清單輸出')).toHaveTextContent('begin=6, end=6, matches=0')
  expect(screen.getByRole('link', { name: '下載本次區間結果' })).toHaveAttribute('href', 'data:text/plain;charset=utf-8,')
})

it.each([0, 1])('runs empty queries safely after count/failure selection %i', failAt => {
  renderLesson()
  if (!failAt) slide('加入筆數', 0)
  failure(failAt); predict('0 0'); finishRun()
  expect(screen.getByLabelText('有序清單輸出')).toHaveTextContent('used=0, capacity=0')
  expect(screen.getByLabelText('釋放區塊數')).toHaveTextContent('0')
  expect(screen.getByLabelText('程式回傳值')).toHaveTextContent(String(failAt))
})

it('resets playback after changing settings and restores all controls after reload', () => {
  vi.useFakeTimers()
  try {
    const view = renderLesson(); predict('2 5')
    fireEvent.click(screen.getByRole('button', { name: '有序清單執行：開始播放' }))
    act(() => vi.advanceTimersByTime(760))
    slide('加入筆數', 4)
    act(() => vi.advanceTimersByTime(10000))
    expect(phase('prepare')).toBe(true)
    expect(screen.queryByRole('button', { name: /執行下一步/ })).not.toBeInTheDocument()
    expect(loadProgress().lessons['projects-sorted-records']?.guidedRunCompleted).toBe(false)
    fireEvent.change(screen.getByRole('combobox', { name: '紀錄資料' }), { target: { value: 'ordered' } })
    failure(2); slide('分數下界（包含）', 50); slide('分數上界（包含）', 100)
    view.unmount(); renderLesson()
    expect(screen.getByRole('combobox', { name: '紀錄資料' })).toHaveValue('ordered')
    expect(screen.getByRole('combobox', { name: '注入配置失敗' })).toHaveValue('2')
    expect(screen.getByRole('slider', { name: '加入筆數' })).toHaveValue('4')
    expect(screen.getByRole('slider', { name: '分數下界（包含）' })).toHaveValue('50')
    expect(screen.getByRole('slider', { name: '分數上界（包含）' })).toHaveValue('100')
  } finally { vi.useRealTimers() }
})

it('saves each core challenge independently using keyboard tabs', () => {
  renderLesson()
  function solve(answer: string) {
    fireEvent.change(screen.getByRole('textbox', { name: /你的答案/ }), { target: { value: answer } })
    fireEvent.click(screen.getByRole('button', { name: '檢查答案' }))
  }
  solve('2 2 5'); expect(loadProgress().lessons['projects-sorted-records']?.completedChallengeIds ?? []).toEqual([])
  solve('3 1 5')
  fireEvent.keyDown(screen.getByRole('tab', { name: /同分紀錄插在哪裡/ }), { key: 'ArrowRight' }); solve('1 3 2')
  fireEvent.keyDown(screen.getByRole('tab', { name: /擴充失敗後/ }), { key: 'End' }); solve('6 6 0')
  expect(screen.getByLabelText('本單元學習進度')).toHaveTextContent('單元完成')
  expect(getCourseProgress(loadProgress())).toMatchObject({ totalLessons: 42, totalChallenges: 126, completedChallenges: 3 })
})

it('synchronizes settings across tabs and clears answers and playback without recreating storage', () => {
  renderLesson()
  fireEvent.change(screen.getByRole('textbox', { name: /你的答案/ }), { target: { value: '3 1 5' } })
  fireEvent.click(screen.getByRole('button', { name: '檢查答案' }))
  window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify({ version: 2, lastVisitedLessonId: 'projects-sorted-records', lessons: {
    'projects-sorted-records': { guidedRunCompleted: true, completedChallengeIds: [], savedState: { sample: 'equal', count: 0, failAt: 1, low: 75, high: 75 } },
  } }))
  act(() => window.dispatchEvent(new StorageEvent('storage', { key: PROGRESS_STORAGE_KEY })))
  expect(screen.getByRole('combobox', { name: '紀錄資料' })).toHaveValue('equal')
  expect(screen.getByRole('button', { name: /執行下一步/ })).toBeEnabled()
  act(() => { window.localStorage.removeItem(PROGRESS_STORAGE_KEY); window.dispatchEvent(new StorageEvent('storage', { key: PROGRESS_STORAGE_KEY })) })
  expect(window.localStorage.getItem(PROGRESS_STORAGE_KEY)).toBeNull()
  expect(screen.queryByRole('button', { name: /執行下一步/ })).not.toBeInTheDocument()
  expect(screen.getByRole('textbox', { name: /你的答案/ })).toHaveValue('')
  expect(screen.queryByText(/答對了/)).not.toBeInTheDocument()
  predict('2 5'); finishRun()
  expect(loadProgress().lessons['projects-sorted-records']?.guidedRunCompleted).toBe(true)
})

it('rejects damaged settings while retaining previous erasure progress', () => {
  const previous = { guidedRunCompleted: true, completedChallengeIds: ['record-erase-empty-cleanup'], savedState: { count: 1, eraseIndex: 0, capacity: 8, compact: true, outcome: 'success' } }
  window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify({ version: 2, lastVisitedLessonId: 'projects-sorted-records', lessons: {
    'projects-record-erase': previous,
    'projects-sorted-records': { guidedRunCompleted: true, completedChallengeIds: [], savedState: { sample: 'mixed', count: 6, failAt: 0, low: 90, high: 80 } },
  } }))
  expect(loadProgress().lessons['projects-record-erase']).toEqual(previous)
  expect(loadProgress().lessons['projects-sorted-records']).toMatchObject({ guidedRunCompleted: false, savedState: { sample: 'mixed', count: 6, failAt: 0, low: 80, high: 80 } })
  for (const value of [null, [], { sample: { toString: null }, count: 6, failAt: 0, low: 0, high: 100 }, { sample: 'mixed', count: 6, failAt: '0', low: 0, high: 100 }]) expect(isSortedRecordsSavedState(value)).toBe(false)
})
