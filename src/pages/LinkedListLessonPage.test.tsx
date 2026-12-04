import { StrictMode } from 'react'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ProgressProvider } from '../hooks/useLearningProgress'
import { getCourseProgress, isLinkedListSavedState, loadProgress, PROGRESS_STORAGE_KEY } from '../state'
import { LinkedListLessonPage } from './LinkedListLessonPage'
const renderLesson = () => render(<StrictMode><ProgressProvider><MemoryRouter><LinkedListLessonPage /></MemoryRouter></ProgressProvider></StrictMode>)
const checkpoint = () => fireEvent.click(screen.getByRole('button', { name: '前往下一個階段' }))
const phase = (name: string) => document.querySelector(`.allocation-execution[data-phase="${name}"]`) !== null
const slide = (name: string, value: number) => fireEvent.change(screen.getByRole('slider', { name }), { target: { value: String(value) } })
const failure = (value: number) => fireEvent.change(screen.getByRole('combobox', { name: '注入配置失敗' }), { target: { value: String(value) } })
function predict(value: string) {
  fireEvent.change(screen.getByRole('textbox', { name: '預測走訪筆數與總和' }), { target: { value } })
  fireEvent.click(screen.getByRole('button', { name: '提交預測' }))
}
function finishRun() {
  for (let i = 0; i < 28 && !phase('done'); i++) fireEvent.click(screen.queryByRole('button', { name: '前往下一個階段' }) ?? screen.getByRole('button', { name: '查看最後結果' }))
  expect(phase('done')).toBe(true)
}
beforeEach(() => window.localStorage.clear())

it('shows prepend links, follows next, and preserves head until cleanup', { timeout: 15000 }, () => {
  renderLesson(); predict('6 26')
  expect(screen.getByRole('alert')).toHaveTextContent('0～5')
  predict('5，26'); checkpoint()
  expect(screen.getByLabelText('head 指標')).toHaveTextContent('B1')
  expect(screen.getByLabelText('節點 B1 的 next')).toHaveTextContent('NULL')
  checkpoint()
  expect(screen.getByLabelText('head 指標')).toHaveTextContent('B2')
  expect(screen.getByLabelText('節點 B2 的 next')).toHaveTextContent('B1')
  for (let i = 0; i < 3; i++) checkpoint()
  checkpoint(); expect(phase('built')).toBe(true)
  expect(within(screen.getByRole('list', { name: '配置節點' })).getAllByRole('listitem')).toHaveLength(5)
  expect(screen.getByLabelText('head 指標')).toHaveTextContent('B5')
  checkpoint(); expect(phase('walked')).toBe(true)
  expect(screen.getByLabelText('cur 指標')).toHaveTextContent('B5')
  expect(screen.getByLabelText('走訪總和')).toHaveTextContent('9')
  expect(screen.queryByText(/預測正確/)).not.toBeInTheDocument()
  finishRun()
  expect(screen.getByLabelText('鏈結串列輸出').textContent).toBe('value=9\nvalue=2\nvalue=4\nvalue=7\nvalue=4\nvisited=5, sum=26\n')
  expect(screen.getByLabelText('已釋放節點數')).toHaveTextContent('5')
  expect(screen.getByText(/預測正確/)).toBeInTheDocument()
  expect(screen.getAllByText('不可存取')).toHaveLength(10)
  expect(loadProgress().lessons['linked-lists-traversal']?.guidedRunCompleted).toBe(true)
})

it('distinguishes uninitialized value and next before linking a new node', () => {
  renderLesson(); predict('5 26')
  const next = screen.getByRole('button', { name: /執行下一步/ })
  for (let i = 0; i < 10 && !phase('allocated'); i++) fireEvent.click(next)
  expect(phase('allocated')).toBe(true)
  expect(screen.getByLabelText('節點 B1 的 value')).toHaveTextContent('未初始化')
  expect(screen.getByLabelText('節點 B1 的 next')).toHaveTextContent('未初始化')
  fireEvent.click(next); fireEvent.click(next)
  expect(phase('set-value')).toBe(true)
  expect(screen.getByLabelText('節點 B1 的 value')).toHaveTextContent('4')
  expect(screen.getByLabelText('節點 B1 的 next')).toHaveTextContent('未初始化')
  fireEvent.click(next)
  expect(screen.getByLabelText('head 指標')).toHaveTextContent('NULL')
  expect(document.querySelector('.source-code-panel__line.is-active')).toHaveTextContent('node->next = head;')
})

it('stops at a target but frees the whole list using next saved before free', () => {
  renderLesson()
  fireEvent.click(screen.getByText('選做：找到目標就停止走訪'))
  fireEvent.click(screen.getByRole('button', { name: '載入首次找到 4 的練習' }))
  predict('3 15')
  for (let i = 0; i < 10; i++) checkpoint()
  expect(phase('walk-done')).toBe(true)
  expect(screen.getByLabelText('head 指標')).toHaveTextContent('B5')
  expect(screen.getByLabelText('cur 指標')).toHaveTextContent('B3')
  expect(screen.getByLabelText('已釋放節點數')).toHaveTextContent('0')
  checkpoint(); expect(phase('summary')).toBe(true)
  const next = screen.getByRole('button', { name: /執行下一步/ })
  for (let i = 0; i < 3; i++) fireEvent.click(next)
  expect(phase('save-next')).toBe(true)
  expect(screen.getByLabelText('cur 指標')).toHaveTextContent('NULL')
  expect(screen.getByLabelText('清理暫存 next')).toHaveTextContent('B4')
  fireEvent.click(next)
  expect(screen.getByLabelText('head 指標')).toHaveTextContent('失效，待改寫')
  expect(screen.getByLabelText('節點 B5 的 next')).toHaveTextContent('不可存取')
  expect(document.querySelector('.source-code-panel__line.is-active')).toHaveTextContent('free(head);')
  fireEvent.click(next)
  expect(screen.getByLabelText('head 指標')).toHaveTextContent('B4')
  finishRun()
  expect(screen.getByLabelText('鏈結串列輸出').textContent).toBe('value=9\nvalue=2\nvalue=4\nvisited=3, sum=15\n')
  expect(screen.getByLabelText('已釋放節點數')).toHaveTextContent('5')
})

it('walks and cleans the partial chain after an allocation failure', () => {
  renderLesson(); failure(3); predict('2 11'); finishRun()
  expect(screen.getByLabelText('鏈結串列輸出').textContent).toBe('allocation failed at index=2\nvalue=7\nvalue=4\nvisited=2, sum=11\n')
  expect(screen.getByLabelText('配置嘗試次數')).toHaveTextContent('3')
  expect(screen.getByLabelText('已釋放節點數')).toHaveTextContent('2')
  expect(screen.getByLabelText('程式回傳值')).toHaveTextContent('1')
})

it.each([0, 1])('handles an empty chain with failure setting %i', failAt => {
  renderLesson()
  if (!failAt) slide('加入節點數', 0)
  failure(failAt); predict('0 0'); finishRun()
  expect(screen.getByLabelText('鏈結串列輸出')).toHaveTextContent('visited=0, sum=0')
  expect(screen.getByLabelText('已釋放節點數')).toHaveTextContent('0')
  expect(within(screen.getByRole('list', { name: '配置節點' })).queryAllByRole('listitem')).toHaveLength(0)
  expect(screen.getByLabelText('程式回傳值')).toHaveTextContent(String(failAt))
})

it('resets playback on changes and restores optional settings after reload', () => {
  vi.useFakeTimers()
  try {
    const view = renderLesson(); predict('5 26')
    fireEvent.click(screen.getByRole('button', { name: '鏈結串列執行：開始播放' }))
    act(() => vi.advanceTimersByTime(760)); slide('加入節點數', 4)
    act(() => vi.advanceTimersByTime(10000))
    expect(phase('prepare')).toBe(true)
    expect(screen.queryByRole('button', { name: /執行下一步/ })).not.toBeInTheDocument()
    expect(loadProgress().lessons['linked-lists-traversal']?.guidedRunCompleted).toBe(false)
    fireEvent.change(screen.getByRole('combobox', { name: '節點資料' }), { target: { value: 'ordered' } })
    failure(5)
    fireEvent.click(screen.getByText('選做：找到目標就停止走訪'))
    fireEvent.click(screen.getByRole('checkbox', { name: '找到目標後停止' })); slide('目標值', 3)
    view.unmount(); renderLesson()
    expect(screen.getByRole('combobox', { name: '節點資料' })).toHaveValue('ordered')
    expect(screen.getByRole('combobox', { name: '注入配置失敗' })).toHaveValue('5')
    expect(screen.getByRole('slider', { name: '加入節點數' })).toHaveValue('4')
    fireEvent.click(screen.getByText('選做：找到目標就停止走訪'))
    expect(screen.getByRole('checkbox', { name: '找到目標後停止' })).toBeChecked()
    expect(screen.getByRole('slider', { name: '目標值' })).toHaveValue('3')
    predict('2 7'); finishRun()
    expect(screen.getByLabelText('鏈結串列輸出')).toHaveTextContent('visited=2, sum=7')
    expect(screen.getByLabelText('已釋放節點數')).toHaveTextContent('4')
  } finally { vi.useRealTimers() }
})

it('stores independent core challenges and supports keyboard tab navigation', () => {
  renderLesson()
  function solve(answer: string) {
    fireEvent.change(screen.getByRole('textbox', { name: /你的答案/ }), { target: { value: answer } })
    fireEvent.click(screen.getByRole('button', { name: '檢查答案' }))
  }
  solve('4 7 2'); expect(loadProgress().lessons['linked-lists-traversal']?.completedChallengeIds ?? []).toEqual([])
  solve('2 7 4')
  fireEvent.keyDown(screen.getByRole('tab', { name: /前端串接的走訪順序/ }), { key: 'ArrowRight' }); solve('3 15')
  fireEvent.keyDown(screen.getByRole('tab', { name: /找到目標後停止/ }), { key: 'End' }); solve('1 2 3')
  expect(screen.getByLabelText('本單元學習進度')).toHaveTextContent('單元完成')
  expect(getCourseProgress(loadProgress())).toMatchObject({ totalLessons: 41, totalChallenges: 123, completedChallenges: 3 })
})

it('synchronizes changed controls and clears playback and answers across tabs', () => {
  renderLesson()
  fireEvent.change(screen.getByRole('textbox', { name: /你的答案/ }), { target: { value: '2 7 4' } })
  fireEvent.click(screen.getByRole('button', { name: '檢查答案' }))
  window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify({ version: 2, lastVisitedLessonId: 'linked-lists-traversal', lessons: {
    'linked-lists-traversal': { guidedRunCompleted: true, completedChallengeIds: [], savedState: { sample: 'zeros', count: 0, failAt: 1, stopAtTarget: true, target: 0 } },
  } }))
  act(() => window.dispatchEvent(new StorageEvent('storage', { key: PROGRESS_STORAGE_KEY })))
  expect(screen.getByRole('combobox', { name: '節點資料' })).toHaveValue('zeros')
  expect(screen.getByRole('button', { name: /執行下一步/ })).toBeEnabled()
  act(() => { window.localStorage.removeItem(PROGRESS_STORAGE_KEY); window.dispatchEvent(new StorageEvent('storage', { key: PROGRESS_STORAGE_KEY })) })
  expect(window.localStorage.getItem(PROGRESS_STORAGE_KEY)).toBeNull()
  expect(screen.queryByRole('button', { name: /執行下一步/ })).not.toBeInTheDocument()
  expect(screen.getByRole('textbox', { name: /你的答案/ })).toHaveValue('')
  expect(screen.queryByText(/答對了/)).not.toBeInTheDocument()
  predict('5 26'); finishRun()
  expect(loadProgress().lessons['linked-lists-traversal']?.guidedRunCompleted).toBe(true)
})

it('rejects malformed settings while preserving earlier sorted-list progress', () => {
  const previous = { guidedRunCompleted: true, completedChallengeIds: ['sorted-records-used-boundary'], savedState: { sample: 'mixed', count: 6, failAt: 0, low: 80, high: 80 } }
  window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify({ version: 2, lastVisitedLessonId: 'linked-lists-traversal', lessons: {
    'projects-sorted-records': previous,
    'linked-lists-traversal': { guidedRunCompleted: true, completedChallengeIds: [], savedState: { sample: 'mixed', count: 5, failAt: 0, stopAtTarget: 'true', target: 4 } },
  } }))
  expect(loadProgress().lessons['projects-sorted-records']).toEqual(previous)
  expect(loadProgress().lessons['linked-lists-traversal']).toMatchObject({ guidedRunCompleted: false, savedState: { sample: 'mixed', count: 5, failAt: 0, stopAtTarget: false, target: 4 } })
  for (const value of [null, [], { sample: { toString: null }, count: 5, failAt: 0, stopAtTarget: false, target: 4 }, { sample: 'mixed', count: '5', failAt: 0, stopAtTarget: false, target: 4 }]) expect(isLinkedListSavedState(value)).toBe(false)
})
