import { StrictMode } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ProgressProvider } from '../hooks/useLearningProgress'
import { getCourseProgress, isListReverseSavedState, loadProgress, PROGRESS_STORAGE_KEY } from '../state'
import { ListReverseLessonPage } from './ListReverseLessonPage'
const renderLesson = () => render(<StrictMode><ProgressProvider><MemoryRouter><ListReverseLessonPage /></MemoryRouter></ProgressProvider></StrictMode>)
const checkpoint = () => fireEvent.click(screen.getByRole('button', { name: '前往下一個階段' }))
const phase = (name: string) => document.querySelector(`.allocation-execution[data-phase="${name}"]`) !== null
const slide = (value: number) => fireEvent.change(screen.getByRole('slider', { name: '加入節點數' }), { target: { value: String(value) } })
const failure = (value: number) => fireEvent.change(screen.getByRole('combobox', { name: '建立時注入配置失敗' }), { target: { value: String(value) } })
function predict(value: string) {
  fireEvent.change(screen.getByRole('textbox', { name: '預測最後的 head 與 tail 值' }), { target: { value } })
  fireEvent.click(screen.getByRole('button', { name: '提交預測' }))
}
function advanceTo(target: string) {
  const next = screen.getByRole('button', { name: /執行下一步/ })
  for (let i = 0; i < 150 && !phase(target); i++) fireEvent.click(next)
  expect(phase(target)).toBe(true)
}
function finishRun() {
  const stage = screen.getByRole('button', { name: /^(前往下一個階段|查看最後結果)$/ })
  for (let i = 0; i < 36 && !phase('done'); i++) fireEvent.click(stage)
  expect(phase('done')).toBe(true)
}
beforeEach(() => window.localStorage.clear())

it('preserves both segments between assignments and updates endpoints only after the loop', { timeout: 15000 }, () => {
  renderLesson(); predict('10 4')
  expect(screen.getByRole('alert')).toHaveTextContent('0～9')
  predict('9，4')
  for (let i = 0; i < 6; i++) checkpoint()
  advanceTo('save-next')
  expect(screen.getByLabelText('old_head 指標')).toHaveTextContent('B1')
  expect(screen.getByLabelText('prev 指標')).toHaveTextContent('NULL')
  expect(screen.getByLabelText('cur 指標')).toHaveTextContent('B1')
  expect(screen.getByLabelText('暫存 next')).toHaveTextContent('B2')
  const next = screen.getByRole('button', { name: /執行下一步/ })
  fireEvent.click(next)
  expect(phase('reverse-link')).toBe(true)
  expect(screen.getByLabelText('節點 B1 的 next')).toHaveTextContent('NULL')
  expect(screen.getByLabelText('已反轉區段')).toHaveTextContent('B1(4) → NULL')
  expect(screen.getByLabelText('未處理區段')).toHaveTextContent('B2(7) → B3(4) → B4(2) → B5(9) → NULL')
  expect(screen.getByLabelText('prev 指標')).toHaveTextContent('NULL')
  expect(document.querySelector('.source-code-panel__line.is-active')).toHaveTextContent('cur->next = prev;')
  fireEvent.click(next)
  expect(screen.getByLabelText('prev 指標')).toHaveTextContent('B1')
  expect(screen.getByLabelText('cur 指標')).toHaveTextContent('B1')
  expect(screen.getByLabelText('未處理區段')).toHaveTextContent('B2(7)')
  fireEvent.click(next); fireEvent.click(next)
  expect(phase('iteration')).toBe(true)
  for (let i = 0; i < 4; i++) checkpoint()
  advanceTo('new-head')
  expect(screen.getByLabelText('head 指標')).toHaveTextContent('B5')
  expect(screen.getByLabelText('tail 指標')).toHaveTextContent('B5')
  fireEvent.click(next)
  expect(screen.getByLabelText('tail 指標')).toHaveTextContent('B1')
  expect(screen.getByLabelText('節點 B1 的 value')).toHaveTextContent('4')
  expect(screen.getByLabelText('節點 B5 的 value')).toHaveTextContent('9')
  expect(screen.queryByText(/預測正確/)).not.toBeInTheDocument()
  finishRun()
  expect(screen.getByLabelText('串列反轉輸出').textContent).toBe('pass=1\nhead=9, tail=4\nvalue=9\nvalue=2\nvalue=4\nvalue=7\nvalue=4\nvisited=5\n')
  expect(screen.getByLabelText('連結指定次數')).toHaveTextContent('5')
  expect(screen.getByLabelText('已釋放節點數')).toHaveTextContent('5')
  expect(screen.getByText(/預測正確/)).toBeInTheDocument()
  expect(loadProgress().lessons['linked-lists-reverse']?.guidedRunCompleted).toBe(true)
})

it('reverses twice using the same nodes and reveals the prediction only after the second summary', { timeout: 15000 }, () => {
  renderLesson(); fireEvent.click(screen.getByText('選做：反轉兩次會恢復什麼？'))
  fireEvent.click(screen.getByRole('button', { name: '載入反轉兩次練習' }))
  predict('4 9')
  for (let i = 0; i < 13; i++) checkpoint()
  expect(phase('pass-summary')).toBe(true)
  expect(screen.getByLabelText('head 指標')).toHaveTextContent('B5')
  expect(screen.getByLabelText('已釋放節點數')).toHaveTextContent('0')
  expect(screen.queryByText(/預測正確/)).not.toBeInTheDocument()
  for (let i = 0; i < 6; i++) checkpoint()
  expect(phase('returned')).toBe(true)
  expect(screen.getByLabelText('head 指標')).toHaveTextContent('B1')
  expect(screen.getByLabelText('tail 指標')).toHaveTextContent('B5')
  expect(screen.getByLabelText('節點 B1 的 next')).toHaveTextContent('B2')
  expect(screen.getByLabelText('節點 B5 的 next')).toHaveTextContent('NULL')
  expect(screen.getByLabelText('配置嘗試次數')).toHaveTextContent('5')
  finishRun()
  expect(screen.getByLabelText('串列反轉輸出')).toHaveTextContent('pass=2')
  expect(screen.getByLabelText('串列反轉輸出').textContent).toContain('pass=2\nhead=4, tail=9\nvalue=4\nvalue=7\nvalue=4\nvalue=2\nvalue=9\nvisited=5\n')
  expect(screen.getByLabelText('連結指定次數')).toHaveTextContent('10')
  expect(screen.getByText(/預測正確/)).toBeInTheDocument()
})

it('shows changed node identities even when all values are zero', () => {
  renderLesson(); fireEvent.click(screen.getByText('選做：反轉兩次會恢復什麼？'))
  fireEvent.click(screen.getByRole('button', { name: '載入相同值節點練習' }))
  predict('0 0')
  for (let i = 0; i < 12; i++) checkpoint()
  expect(phase('returned')).toBe(true)
  expect(screen.getByLabelText('head 指標')).toHaveTextContent('B5')
  expect(screen.getByLabelText('tail 指標')).toHaveTextContent('B1')
  expect(screen.getByLabelText('節點 B1 的 value')).toHaveTextContent('0')
  expect(screen.getByLabelText('節點 B5 的 value')).toHaveTextContent('0')
  finishRun()
  expect(screen.getByText(/預測正確/)).toBeInTheDocument()
})

it('reverses only the successful prefix after allocation failure', () => {
  renderLesson(); failure(3); predict('7 4'); finishRun()
  expect(screen.getByLabelText('串列反轉輸出').textContent).toBe('append failed at index=2\npass=1\nhead=7, tail=4\nvalue=7\nvalue=4\nvisited=2\n')
  expect(screen.getByLabelText('連結指定次數')).toHaveTextContent('2')
  expect(screen.getByLabelText('已釋放節點數')).toHaveTextContent('2')
  expect(screen.getByLabelText('程式回傳值')).toHaveTextContent('1')
})

it.each([0, 1])('handles an empty list with failure setting %i', failAt => {
  renderLesson()
  if (!failAt) slide(0)
  failure(failAt); predict('null NULL'); finishRun()
  expect(screen.getByLabelText('串列反轉輸出')).toHaveTextContent('head=NULL, tail=NULL')
  expect(screen.getByLabelText('連結指定次數')).toHaveTextContent('0')
  expect(screen.getByLabelText('已釋放節點數')).toHaveTextContent('0')
  expect(screen.getByText(/預測正確/)).toBeInTheDocument()
})

it('keeps a sole node as both endpoints with a NULL next', () => {
  renderLesson(); slide(1); predict('4 4'); checkpoint(); checkpoint(); checkpoint(); checkpoint()
  expect(phase('returned')).toBe(true)
  expect(screen.getByLabelText('head 指標')).toHaveTextContent('B1')
  expect(screen.getByLabelText('tail 指標')).toHaveTextContent('B1')
  expect(screen.getByLabelText('節點 B1 的 next')).toHaveTextContent('NULL')
  finishRun()
  expect(screen.getByLabelText('連結指定次數')).toHaveTextContent('1')
})

it('resets playback after changes and restores the two-pass option after reload', () => {
  vi.useFakeTimers()
  try {
    const view = renderLesson(); predict('9 4')
    fireEvent.click(screen.getByRole('button', { name: '串列反轉執行：開始播放' }))
    act(() => vi.advanceTimersByTime(760)); slide(4); act(() => vi.advanceTimersByTime(10000))
    expect(phase('prepare')).toBe(true)
    expect(screen.queryByRole('button', { name: /執行下一步/ })).not.toBeInTheDocument()
    expect(loadProgress().lessons['linked-lists-reverse']?.guidedRunCompleted).toBe(false)
    fireEvent.change(screen.getByRole('combobox', { name: '節點資料' }), { target: { value: 'ordered' } })
    failure(5); fireEvent.click(screen.getByText('選做：反轉兩次會恢復什麼？'))
    fireEvent.click(screen.getByRole('checkbox', { name: '反轉兩次' }))
    view.unmount(); renderLesson()
    expect(screen.getByRole('combobox', { name: '節點資料' })).toHaveValue('ordered')
    expect(screen.getByRole('slider', { name: '加入節點數' })).toHaveValue('4')
    expect(screen.getByRole('combobox', { name: '建立時注入配置失敗' })).toHaveValue('5')
    fireEvent.click(screen.getByText('選做：反轉兩次會恢復什麼？'))
    expect(screen.getByRole('checkbox', { name: '反轉兩次' })).toBeChecked()
  } finally { vi.useRealTimers() }
})

it('stores independent core challenges with keyboard navigation', () => {
  renderLesson()
  function solve(answer: string) {
    fireEvent.change(screen.getByRole('textbox', { name: /你的答案/ }), { target: { value: answer } })
    fireEvent.click(screen.getByRole('button', { name: '檢查答案' }))
  }
  solve('2 1 3 4'); expect(loadProgress().lessons['linked-lists-reverse']?.completedChallengeIds ?? []).toEqual([])
  solve('1 2 3 4')
  fireEvent.keyDown(screen.getByRole('tab', { name: /先保存原 next/ }), { key: 'ArrowRight' }); solve('1 2 0')
  fireEvent.keyDown(screen.getByRole('tab', { name: /第一個節點處理完畢/ }), { key: 'End' }); solve('3 1 0')
  expect(screen.getByLabelText('本單元學習進度')).toHaveTextContent('單元完成')
  expect(getCourseProgress(loadProgress())).toMatchObject({ totalLessons: 45, totalChallenges: 135, completedChallenges: 3 })
})

it('synchronizes cross-tab controls and clears answers and playback without recreating storage', () => {
  renderLesson()
  fireEvent.change(screen.getByRole('textbox', { name: /你的答案/ }), { target: { value: '1 2 3 4' } })
  fireEvent.click(screen.getByRole('button', { name: '檢查答案' }))
  window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify({ version: 2, lastVisitedLessonId: 'linked-lists-reverse', lessons: {
    'linked-lists-reverse': { guidedRunCompleted: true, completedChallengeIds: [], savedState: { sample: 'zeros', count: 0, failAt: 1, reverseTwice: true } },
  } }))
  act(() => window.dispatchEvent(new StorageEvent('storage', { key: PROGRESS_STORAGE_KEY })))
  expect(screen.getByRole('combobox', { name: '節點資料' })).toHaveValue('zeros')
  expect(screen.getByRole('button', { name: /執行下一步/ })).toBeEnabled()
  act(() => { window.localStorage.removeItem(PROGRESS_STORAGE_KEY); window.dispatchEvent(new StorageEvent('storage', { key: PROGRESS_STORAGE_KEY })) })
  expect(window.localStorage.getItem(PROGRESS_STORAGE_KEY)).toBeNull()
  expect(screen.queryByRole('button', { name: /執行下一步/ })).not.toBeInTheDocument()
  expect(screen.getByRole('textbox', { name: /你的答案/ })).toHaveValue('')
  expect(screen.queryByText(/答對了/)).not.toBeInTheDocument()
  predict('9 4'); finishRun()
  expect(loadProgress().lessons['linked-lists-reverse']?.guidedRunCompleted).toBe(true)
})

it('recovers invalid settings while preserving earlier removal progress', () => {
  const previous = { guidedRunCompleted: true, completedChallengeIds: ['list-removal-update-head'], savedState: { sample: 'mixed', count: 5, failAt: 0, target: 4, removeAll: false } }
  window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify({ version: 2, lastVisitedLessonId: 'linked-lists-reverse', lessons: {
    'linked-lists-removal': previous,
    'linked-lists-reverse': { guidedRunCompleted: true, completedChallengeIds: [], savedState: { sample: 'mixed', count: 5, failAt: 0, reverseTwice: 'true' } },
  } }))
  expect(loadProgress().lessons['linked-lists-removal']).toEqual(previous)
  expect(loadProgress().lessons['linked-lists-reverse']).toMatchObject({ guidedRunCompleted: false, savedState: { sample: 'mixed', count: 5, failAt: 0, reverseTwice: false } })
  for (const value of [null, [], { sample: { toString: null }, count: 5, failAt: 0, reverseTwice: false }, { sample: 'mixed', count: 5, failAt: 0, reverseTwice: 1 }]) expect(isListReverseSavedState(value)).toBe(false)
})
