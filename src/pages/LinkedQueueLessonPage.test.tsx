import { StrictMode } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ProgressProvider } from '../hooks/useLearningProgress'
import { DEFAULT_LINKED_QUEUE_CONFIG } from '../domain/linkedQueueConfig'
import { getCourseProgress, isLinkedQueueSavedState, loadProgress, PROGRESS_STORAGE_KEY } from '../state'
import { LinkedQueueLessonPage } from './LinkedQueueLessonPage'
const renderLesson = () => render(<StrictMode><ProgressProvider><MemoryRouter><LinkedQueueLessonPage /></MemoryRouter></ProgressProvider></StrictMode>)
const phase = (name: string) => document.querySelector(`.allocation-execution[data-phase="${name}"]`) !== null
function predict(value: string) {
  fireEvent.change(screen.getByRole('textbox', { name: '預測剩餘筆數' }), { target: { value } })
  fireEvent.click(screen.getByRole('button', { name: '提交預測' }))
}
function advanceTo(target: string) {
  const next = screen.getByRole('button', { name: /執行下一步/ })
  for (let i = 0; i < 150 && !phase(target); i++) fireEvent.click(next)
  expect(phase(target)).toBe(true)
}
function finishRun() {
  const stage = screen.getByRole('button', { name: /^(前往下一個階段|查看最後結果)$/ })
  for (let i = 0; i < 30 && !phase('done'); i++) fireEvent.click(stage)
  expect(phase('done')).toBe(true)
}
const script = (value: string) => fireEvent.change(screen.getByRole('combobox', { name: '操作序列' }), { target: { value } })
const failure = (value: number) => fireEvent.change(screen.getByRole('combobox', { name: '注入配置失敗' }), { target: { value: String(value) } })
const slide = (value: number) => fireEvent.change(screen.getByRole('slider', { name: '執行操作數' }), { target: { value: String(value) } })
beforeEach(() => window.localStorage.clear())

it('copies the dequeued value and advances front before free, then completes a guided run', { timeout: 15000 }, () => {
  renderLesson(); predict('1x')
  expect(screen.getByRole('alert')).toHaveTextContent('0～8')
  predict('1'); advanceTo('read-value')
  expect(screen.getByLabelText('front 指標')).toHaveTextContent('B1')
  expect(screen.getByLabelText('輸出整數')).toHaveTextContent('4')
  const next = screen.getByRole('button', { name: /執行下一步/ })
  fireEvent.click(next)
  expect(screen.getByLabelText('front 指標')).toHaveTextContent('B2')
  expect(screen.getByLabelText('節點 B1 的 value')).toHaveTextContent('4')
  fireEvent.click(next)
  expect(phase('clear-rear')).toBe(true)
  expect(screen.getByLabelText('rear 指標')).toHaveTextContent('B2')
  fireEvent.click(next)
  expect(phase('free')).toBe(true)
  expect(screen.getByLabelText('node 指標')).toHaveTextContent('失效，不可讀取')
  expect(screen.getByLabelText('節點 B1 的 value')).toHaveTextContent('不可存取')
  expect(document.querySelector('.source-code-panel__line.is-active')).toHaveTextContent('free(node);')
  expect(screen.queryByText(/預測正確/)).not.toBeInTheDocument()
  finishRun()
  expect(screen.getByLabelText('佇列輸出').textContent).toBe('enqueue=4 ok\nenqueue=7 ok\ndequeue=4\nenqueue=2 ok\ndequeue=7\ndequeue=2\ndequeue=EMPTY\nenqueue=9 ok\nremaining=1\n')
  expect(screen.getByLabelText('已釋放節點數')).toHaveTextContent('4')
  expect(screen.getByLabelText('佇列筆數')).toHaveTextContent('0')
  expect(screen.getByText(/預測正確/)).toBeInTheDocument()
  expect(loadProgress().lessons['queues-linked']?.guidedRunCompleted).toBe(true)
})
it('shows successful zero data and unchanged sentinel on the next empty dequeue', () => {
  renderLesson(); script('zeros'); slide(3); predict('0')
  advanceTo('read-value')
  expect(screen.getByLabelText('輸出整數')).toHaveTextContent('0')
  advanceTo('dequeue-return')
  expect(screen.getByLabelText('函式回傳狀態')).toHaveTextContent('1')
  advanceTo('empty-output')
  expect(screen.getByLabelText('輸出整數')).toHaveTextContent('-1')
  expect(screen.getByLabelText('函式回傳狀態')).toHaveTextContent('0')
  finishRun()
  expect(screen.getByLabelText('佇列輸出').textContent).toBe('enqueue=0 ok\ndequeue=0\ndequeue=EMPTY\nremaining=0\n')
})
it('clears rear before the sole node is freed and refills both endpoints', () => {
  renderLesson(); script('zeros'); slide(4); predict('1'); advanceTo('advance-front')
  expect(screen.getByLabelText('front 指標')).toHaveTextContent('NULL')
  expect(screen.getByLabelText('rear 指標')).toHaveTextContent('B1')
  expect(screen.getByLabelText('節點 B1 的 value')).toHaveTextContent('0')
  const next = screen.getByRole('button', { name: /執行下一步/ })
  fireEvent.click(next)
  expect(screen.getByLabelText('rear 指標')).toHaveTextContent('NULL')
  expect(screen.getByLabelText('節點 B1 的 value')).toHaveTextContent('0')
  fireEvent.click(next)
  expect(screen.getByLabelText('節點 B1 的 value')).toHaveTextContent('不可存取')
  advanceTo('set-rear')
  expect(screen.getByLabelText('front 指標')).toHaveTextContent('B2')
  expect(screen.getByLabelText('rear 指標')).toHaveTextContent('B2')
  expect(screen.getByLabelText('節點 B2 的 next')).toHaveTextContent('NULL')
  finishRun()
  expect(screen.getByText(/預測正確/)).toBeInTheDocument()
})
it.each([false, true])('handles a failed allocation with stop option %s and cleans up', stop => {
  renderLesson(); failure(2)
  if (stop) { fireEvent.click(screen.getByText('選做：配置失敗後繼續或停止')); fireEvent.click(screen.getByRole('checkbox', { name: '配置失敗後停止操作' })) }
  predict('1'); advanceTo('enqueue-failed')
  expect(screen.getByLabelText('front 指標')).toHaveTextContent('B1')
  expect(screen.getByLabelText('節點 B1 的 next')).toHaveTextContent('NULL')
  finishRun()
  expect(screen.getByLabelText('程式回傳值')).toHaveTextContent('1')
  expect(screen.getByLabelText('已釋放節點數')).toHaveTextContent(stop ? '1' : '3')
  expect(screen.getByText(/預測正確/)).toBeInTheDocument()
  expect(loadProgress().lessons['queues-linked']?.guidedRunCompleted).toBe(true)
})
it('handles no operations and an unreached failure without allocating', () => {
  renderLesson(); slide(0); failure(1); predict('0'); finishRun()
  expect(screen.getByLabelText('佇列輸出').textContent).toBe('remaining=0\n')
  expect(screen.getByLabelText('配置嘗試次數')).toHaveTextContent('0')
  expect(screen.getByLabelText('程式回傳值')).toHaveTextContent('0')
})
it('pauses and resets on setting changes and restores persisted controls', () => {
  vi.useFakeTimers()
  try {
    const view = renderLesson(); predict('1')
    fireEvent.click(screen.getByRole('button', { name: '佇列執行：開始播放' }))
    act(() => vi.advanceTimersByTime(760)); slide(4); act(() => vi.advanceTimersByTime(10000))
    expect(phase('prepare')).toBe(true)
    expect(screen.queryByRole('button', { name: /執行下一步/ })).not.toBeInTheDocument()
    expect(loadProgress().lessons['queues-linked']?.guidedRunCompleted).toBe(false)
    script('burst'); failure(3); fireEvent.click(screen.getByText('選做：配置失敗後繼續或停止'))
    fireEvent.click(screen.getByRole('checkbox', { name: '配置失敗後停止操作' }))
    view.unmount(); renderLesson()
    expect(screen.getByRole('combobox', { name: '操作序列' })).toHaveValue('burst')
    expect(screen.getByRole('slider', { name: '執行操作數' })).toHaveValue('4')
    expect(screen.getByRole('combobox', { name: '注入配置失敗' })).toHaveValue('3')
    fireEvent.click(screen.getByText('選做：配置失敗後繼續或停止'))
    expect(screen.getByRole('checkbox', { name: '配置失敗後停止操作' })).toBeChecked()
    fireEvent.click(screen.getByRole('button', { name: '恢復預設值' }))
    expect(loadProgress().lessons['queues-linked']?.savedState).toEqual(DEFAULT_LINKED_QUEUE_CONFIG)
  } finally { vi.useRealTimers() }
})
it('stores three independent challenges through keyboard tab navigation', () => {
  renderLesson()
  function solve(answer: string) {
    fireEvent.change(screen.getByRole('textbox', { name: /你的答案/ }), { target: { value: answer } })
    fireEvent.click(screen.getByRole('button', { name: '檢查答案' }))
  }
  solve('7 2 4'); expect(loadProgress().lessons['queues-linked']?.completedChallengeIds ?? []).toEqual([])
  solve('4 7 2'); fireEvent.keyDown(screen.getByRole('tab', { name: /交錯操作的先進先出/ }), { key: 'ArrowRight' })
  solve('1 2 3 4 5'); fireEvent.keyDown(screen.getByRole('tab', { name: /最後一個節點的安全取出/ }), { key: 'End' }); solve('2 2 0')
  expect(screen.getByLabelText('本單元學習進度')).toHaveTextContent('單元完成')
  expect(getCourseProgress(loadProgress())).toMatchObject({ totalLessons: 46, totalChallenges: 138, completedChallenges: 3 })
})
it('synchronizes cross-tab settings and clears progress without recreating storage', () => {
  renderLesson()
  fireEvent.change(screen.getByRole('textbox', { name: /你的答案/ }), { target: { value: '4 7 2' } })
  fireEvent.click(screen.getByRole('button', { name: '檢查答案' }))
  window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify({ version: 2, lastVisitedLessonId: 'queues-linked', lessons: {
    'queues-linked': { guidedRunCompleted: true, completedChallengeIds: [], savedState: { script: 'zeros', operationCount: 3, failAt: 0, stopOnFailure: true } },
  } }))
  act(() => window.dispatchEvent(new StorageEvent('storage', { key: PROGRESS_STORAGE_KEY })))
  expect(screen.getByRole('combobox', { name: '操作序列' })).toHaveValue('zeros')
  expect(screen.getByRole('button', { name: /執行下一步/ })).toBeEnabled()
  act(() => { window.localStorage.removeItem(PROGRESS_STORAGE_KEY); window.dispatchEvent(new StorageEvent('storage', { key: PROGRESS_STORAGE_KEY })) })
  expect(window.localStorage.getItem(PROGRESS_STORAGE_KEY)).toBeNull()
  expect(screen.queryByRole('button', { name: /執行下一步/ })).not.toBeInTheDocument()
  expect(screen.getByRole('textbox', { name: /你的答案/ })).toHaveValue('')
  expect(screen.queryByText(/答對了/)).not.toBeInTheDocument()
  predict('1'); finishRun()
  expect(loadProgress().lessons['queues-linked']?.guidedRunCompleted).toBe(true)
})
it('rejects malformed settings independently while preserving previous lesson progress', () => {
  const previous = { guidedRunCompleted: true, completedChallengeIds: ['list-reverse-preserve-next'], savedState: { sample: 'mixed', count: 5, failAt: 0, reverseTwice: false } }
  window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify({ version: 2, lastVisitedLessonId: 'queues-linked', lessons: {
    'linked-lists-reverse': previous,
    'queues-linked': { guidedRunCompleted: true, completedChallengeIds: [], savedState: { ...DEFAULT_LINKED_QUEUE_CONFIG, stopOnFailure: 'false' } },
  } }))
  expect(loadProgress().lessons['linked-lists-reverse']).toEqual(previous)
  expect(loadProgress().lessons['queues-linked']).toMatchObject({ guidedRunCompleted: false, savedState: DEFAULT_LINKED_QUEUE_CONFIG })
  for (const value of [null, [], { ...DEFAULT_LINKED_QUEUE_CONFIG, script: { toString: null } }, { ...DEFAULT_LINKED_QUEUE_CONFIG, operationCount: 9 }, { ...DEFAULT_LINKED_QUEUE_CONFIG, failAt: -1 }]) expect(isLinkedQueueSavedState(value)).toBe(false)
})
