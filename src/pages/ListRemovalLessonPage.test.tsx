import { StrictMode } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ProgressProvider } from '../hooks/useLearningProgress'
import { getCourseProgress, isListRemovalSavedState, loadProgress, PROGRESS_STORAGE_KEY } from '../state'
import { ListRemovalLessonPage } from './ListRemovalLessonPage'
const renderLesson = () => render(<StrictMode><ProgressProvider><MemoryRouter><ListRemovalLessonPage /></MemoryRouter></ProgressProvider></StrictMode>)
const checkpoint = () => fireEvent.click(screen.getByRole('button', { name: '前往下一個階段' }))
const phase = (name: string) => document.querySelector(`.allocation-execution[data-phase="${name}"]`) !== null
const slide = (name: string, value: number) => fireEvent.change(screen.getByRole('slider', { name }), { target: { value: String(value) } })
const failure = (value: number) => fireEvent.change(screen.getByRole('combobox', { name: '建立時注入配置失敗' }), { target: { value: String(value) } })
function predict(value: string) {
  fireEvent.change(screen.getByRole('textbox', { name: '預測刪除筆數與剩餘筆數' }), { target: { value } })
  fireEvent.click(screen.getByRole('button', { name: '提交預測' }))
}
function advanceTo(target: string) {
  const next = screen.getByRole('button', { name: /執行下一步/ })
  for (let i = 0; i < 150 && !phase(target); i++) fireEvent.click(next)
  expect(phase(target)).toBe(true)
}
function finishRun() {
  const stage = screen.getByRole('button', { name: /^(前往下一個階段|查看最後結果)$/ })
  for (let i = 0; i < 28 && !phase('done'); i++) fireEvent.click(stage)
  expect(phase('done')).toBe(true)
}
beforeEach(() => window.localStorage.clear())

it('saves next, updates head, and frees only after relinking the first match', { timeout: 15000 }, () => {
  renderLesson(); predict('6 0')
  expect(screen.getByRole('alert')).toHaveTextContent('0 到 5')
  predict('1，4')
  for (let i = 0; i < 6; i++) checkpoint()
  expect(phase('built')).toBe(true)
  advanceTo('save-next')
  expect(screen.getByLabelText('prev 指標')).toHaveTextContent('NULL')
  expect(screen.getByLabelText('cur 指標')).toHaveTextContent('B1')
  expect(screen.getByLabelText('暫存 next')).toHaveTextContent('B2')
  const next = screen.getByRole('button', { name: /執行下一步/ })
  fireEvent.click(next)
  expect(phase('set-head')).toBe(true)
  expect(screen.getByLabelText('head 指標')).toHaveTextContent('B2')
  expect(screen.getByLabelText('節點 B1 的 value')).toHaveTextContent('4')
  fireEvent.click(next); fireEvent.click(next)
  expect(phase('free-remove')).toBe(true)
  expect(screen.getByLabelText('cur 指標')).toHaveTextContent('失效，待改寫')
  expect(screen.getByLabelText('節點 B1 的 value')).toHaveTextContent('不可存取')
  expect(document.querySelector('.source-code-panel__line.is-active')).toHaveTextContent('free(cur);')
  fireEvent.click(next)
  expect(screen.getByLabelText('cur 指標')).toHaveTextContent('B2')
  expect(screen.queryByText(/預測正確/)).not.toBeInTheDocument()
  finishRun()
  expect(screen.getByLabelText('節點刪除輸出').textContent).toBe('removed=1\nhead=7, tail=9\nvalue=7\nvalue=4\nvalue=2\nvalue=9\nremaining=4\n')
  expect(screen.getByLabelText('刪除釋放節點數')).toHaveTextContent('1')
  expect(screen.getByLabelText('清理釋放節點數')).toHaveTextContent('4')
  expect(screen.getByText(/預測正確/)).toBeInTheDocument()
  expect(loadProgress().lessons['linked-lists-removal']?.guidedRunCompleted).toBe(true)
})

it('updates tail to prev before freeing the old tail', () => {
  renderLesson(); slide('刪除目標值', 9); predict('1 4')
  for (let i = 0; i < 6; i++) checkpoint()
  advanceTo('check-tail')
  expect(screen.getByLabelText('prev 指標')).toHaveTextContent('B4')
  expect(screen.getByLabelText('cur 指標')).toHaveTextContent('B5')
  expect(screen.getByLabelText('tail 指標')).toHaveTextContent('B4')
  expect(screen.getByLabelText('節點 B4 的 next')).toHaveTextContent('NULL')
  expect(screen.getByLabelText('節點 B5 的 value')).toHaveTextContent('9')
  finishRun()
  expect(screen.getByLabelText('節點刪除輸出')).toHaveTextContent('head=4, tail=2')
})

it('sets both endpoints to NULL when deleting the sole node', () => {
  renderLesson(); slide('加入節點數', 1); predict('1 0'); checkpoint(); checkpoint()
  advanceTo('check-tail')
  expect(screen.getByLabelText('head 指標')).toHaveTextContent('NULL')
  expect(screen.getByLabelText('tail 指標')).toHaveTextContent('NULL')
  expect(screen.getByLabelText('刪除釋放節點數')).toHaveTextContent('0')
  finishRun()
  expect(screen.getByLabelText('節點刪除輸出').textContent).toBe('removed=1\nhead=NULL, tail=NULL\nremaining=0\n')
  expect(screen.getByLabelText('刪除釋放節點數')).toHaveTextContent('1')
  expect(screen.getByLabelText('清理釋放節點數')).toHaveTextContent('0')
})

it('keeps prev unchanged across consecutive removals at the head and tail', () => {
  renderLesson()
  fireEvent.click(screen.getByText('選做：刪除所有相同值'))
  fireEvent.click(screen.getByRole('button', { name: '載入連續命中練習' }))
  predict('4 1')
  for (let i = 0; i < 6; i++) checkpoint()
  checkpoint(); expect(screen.getByLabelText('prev 指標')).toHaveTextContent('NULL')
  expect(screen.getByLabelText('cur 指標')).toHaveTextContent('B2')
  checkpoint(); expect(screen.getByLabelText('prev 指標')).toHaveTextContent('NULL')
  expect(screen.getByLabelText('cur 指標')).toHaveTextContent('B3')
  checkpoint(); expect(screen.getByLabelText('prev 指標')).toHaveTextContent('B3')
  expect(screen.getByLabelText('cur 指標')).toHaveTextContent('B5')
  checkpoint(); expect(screen.getByLabelText('head 指標')).toHaveTextContent('B3')
  expect(screen.getByLabelText('tail 指標')).toHaveTextContent('B3')
  finishRun()
  expect(screen.getByLabelText('節點刪除輸出').textContent).toBe('removed=4\nhead=7, tail=7\nvalue=7\nremaining=1\n')
  expect(screen.getByLabelText('清理釋放節點數')).toHaveTextContent('1')
})

it('removes every zero-valued node and never frees them again during cleanup', () => {
  renderLesson(); fireEvent.click(screen.getByText('選做：刪除所有相同值'))
  fireEvent.click(screen.getByRole('button', { name: '載入全部刪除練習' }))
  predict('5 0'); finishRun()
  expect(screen.getByLabelText('節點刪除輸出')).toHaveTextContent('head=NULL, tail=NULL')
  expect(screen.getByLabelText('刪除釋放節點數')).toHaveTextContent('5')
  expect(screen.getByLabelText('清理釋放節點數')).toHaveTextContent('0')
})

it('preserves all nodes when the target does not exist', () => {
  renderLesson(); slide('刪除目標值', 8); predict('0 5'); finishRun()
  expect(screen.getByLabelText('節點刪除輸出')).toHaveTextContent('removed=0')
  expect(screen.getByLabelText('節點刪除輸出')).toHaveTextContent('head=4, tail=9')
  expect(screen.getByLabelText('刪除釋放節點數')).toHaveTextContent('0')
  expect(screen.getByLabelText('清理釋放節點數')).toHaveTextContent('5')
})

it('deletes and cleans only the partial list accepted before allocation failure', () => {
  renderLesson(); failure(3); predict('1 1'); finishRun()
  expect(screen.getByLabelText('節點刪除輸出').textContent).toBe('append failed at index=2\nremoved=1\nhead=7, tail=7\nvalue=7\nremaining=1\n')
  expect(screen.getByLabelText('程式回傳值')).toHaveTextContent('1')
  expect(screen.getByLabelText('刪除釋放節點數')).toHaveTextContent('1')
  expect(screen.getByLabelText('清理釋放節點數')).toHaveTextContent('1')
})

it.each([0, 1])('handles an empty list with failure setting %i', failAt => {
  renderLesson()
  if (!failAt) slide('加入節點數', 0)
  failure(failAt); predict('0 0'); finishRun()
  expect(screen.getByLabelText('節點刪除輸出')).toHaveTextContent('removed=0')
  expect(screen.getByLabelText('節點刪除輸出')).toHaveTextContent('head=NULL, tail=NULL')
  expect(screen.getByLabelText('刪除釋放節點數')).toHaveTextContent('0')
  expect(screen.getByLabelText('清理釋放節點數')).toHaveTextContent('0')
})

it('resets playback on changes and restores all controls on reload', () => {
  vi.useFakeTimers()
  try {
    const view = renderLesson(); predict('1 4')
    fireEvent.click(screen.getByRole('button', { name: '節點刪除執行：開始播放' }))
    act(() => vi.advanceTimersByTime(760)); slide('加入節點數', 4); act(() => vi.advanceTimersByTime(10000))
    expect(phase('prepare')).toBe(true)
    expect(screen.queryByRole('button', { name: /執行下一步/ })).not.toBeInTheDocument()
    expect(loadProgress().lessons['linked-lists-removal']?.guidedRunCompleted).toBe(false)
    fireEvent.change(screen.getByRole('combobox', { name: '節點資料' }), { target: { value: 'runs' } })
    slide('刪除目標值', 7); failure(5)
    fireEvent.click(screen.getByText('選做：刪除所有相同值'))
    fireEvent.click(screen.getByRole('checkbox', { name: '刪除全部相同值' }))
    view.unmount(); renderLesson()
    expect(screen.getByRole('combobox', { name: '節點資料' })).toHaveValue('runs')
    expect(screen.getByRole('slider', { name: '加入節點數' })).toHaveValue('4')
    expect(screen.getByRole('slider', { name: '刪除目標值' })).toHaveValue('7')
    expect(screen.getByRole('combobox', { name: '建立時注入配置失敗' })).toHaveValue('5')
    fireEvent.click(screen.getByText('選做：刪除所有相同值'))
    expect(screen.getByRole('checkbox', { name: '刪除全部相同值' })).toBeChecked()
  } finally { vi.useRealTimers() }
})

it('stores each core challenge independently with keyboard tab selection', () => {
  renderLesson()
  function solve(answer: string) {
    fireEvent.change(screen.getByRole('textbox', { name: /你的答案/ }), { target: { value: answer } })
    fireEvent.click(screen.getByRole('button', { name: '檢查答案' }))
  }
  solve('1 3'); expect(loadProgress().lessons['linked-lists-removal']?.completedChallengeIds ?? []).toEqual([])
  solve('2 3')
  fireEvent.keyDown(screen.getByRole('tab', { name: /刪除首節點/ }), { key: 'ArrowRight' }); solve('2 0')
  fireEvent.keyDown(screen.getByRole('tab', { name: /刪除尾節點/ }), { key: 'End' }); solve('1 2 3 4')
  expect(screen.getByLabelText('本單元學習進度')).toHaveTextContent('單元完成')
  expect(getCourseProgress(loadProgress())).toMatchObject({ totalLessons: 44, totalChallenges: 132, completedChallenges: 3 })
})

it('synchronizes cross-tab settings and clears playback and answers without rewriting storage', () => {
  renderLesson()
  fireEvent.change(screen.getByRole('textbox', { name: /你的答案/ }), { target: { value: '2 3' } })
  fireEvent.click(screen.getByRole('button', { name: '檢查答案' }))
  window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify({ version: 2, lastVisitedLessonId: 'linked-lists-removal', lessons: {
    'linked-lists-removal': { guidedRunCompleted: true, completedChallengeIds: [], savedState: { sample: 'zeros', count: 0, failAt: 1, target: 0, removeAll: true } },
  } }))
  act(() => window.dispatchEvent(new StorageEvent('storage', { key: PROGRESS_STORAGE_KEY })))
  expect(screen.getByRole('combobox', { name: '節點資料' })).toHaveValue('zeros')
  expect(screen.getByRole('button', { name: /執行下一步/ })).toBeEnabled()
  act(() => { window.localStorage.removeItem(PROGRESS_STORAGE_KEY); window.dispatchEvent(new StorageEvent('storage', { key: PROGRESS_STORAGE_KEY })) })
  expect(window.localStorage.getItem(PROGRESS_STORAGE_KEY)).toBeNull()
  expect(screen.queryByRole('button', { name: /執行下一步/ })).not.toBeInTheDocument()
  expect(screen.getByRole('textbox', { name: /你的答案/ })).toHaveValue('')
  expect(screen.queryByText(/答對了/)).not.toBeInTheDocument()
  predict('1 4'); finishRun()
  expect(loadProgress().lessons['linked-lists-removal']?.guidedRunCompleted).toBe(true)
})

it('recovers malformed settings while preserving earlier tail-insertion progress', () => {
  const previous = { guidedRunCompleted: true, completedChallengeIds: ['tail-insert-pointer-addresses'], savedState: { sample: 'mixed', count: 5, failAt: 0, strategy: 'tracked' } }
  window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify({ version: 2, lastVisitedLessonId: 'linked-lists-removal', lessons: {
    'linked-lists-tail-insert': previous,
    'linked-lists-removal': { guidedRunCompleted: true, completedChallengeIds: [], savedState: { sample: 'mixed', count: 5, failAt: 0, target: 4, removeAll: 'true' } },
  } }))
  expect(loadProgress().lessons['linked-lists-tail-insert']).toEqual(previous)
  expect(loadProgress().lessons['linked-lists-removal']).toMatchObject({ guidedRunCompleted: false, savedState: { sample: 'mixed', count: 5, failAt: 0, target: 4, removeAll: false } })
  for (const value of [null, [], { sample: { toString: null }, count: 5, failAt: 0, target: 4, removeAll: false }, { sample: 'mixed', count: 5, failAt: 0, target: '4', removeAll: false }]) expect(isListRemovalSavedState(value)).toBe(false)
})
