import { StrictMode } from 'react'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ProgressProvider } from '../hooks/useLearningProgress'
import { getCourseProgress, isTailInsertSavedState, loadProgress, PROGRESS_STORAGE_KEY } from '../state'
import { TailInsertLessonPage } from './TailInsertLessonPage'
const renderLesson = () => render(<StrictMode><ProgressProvider><MemoryRouter><TailInsertLessonPage /></MemoryRouter></ProgressProvider></StrictMode>)
const checkpoint = () => fireEvent.click(screen.getByRole('button', { name: '前往下一個階段' }))
const phase = (name: string) => document.querySelector(`.allocation-execution[data-phase="${name}"]`) !== null
const slide = (value: number) => fireEvent.change(screen.getByRole('slider', { name: '加入節點數' }), { target: { value: String(value) } })
const failure = (value: number) => fireEvent.change(screen.getByRole('combobox', { name: '注入配置失敗' }), { target: { value: String(value) } })
function predict(value: string) {
  fireEvent.change(screen.getByRole('textbox', { name: '預測 head 與 tail 的值' }), { target: { value } })
  fireEvent.click(screen.getByRole('button', { name: '提交預測' }))
}
function finishRun() {
  const stage = screen.getByRole('button', { name: /^(前往下一個階段|查看最後結果)$/ })
  for (let i = 0; i < 28 && !phase('done'); i++) fireEvent.click(stage)
  expect(phase('done')).toBe(true)
}
beforeEach(() => window.localStorage.clear())

it('shows pointer-variable addresses, initializes both endpoints, and preserves insertion order', { timeout: 15000 }, () => {
  renderLesson(); predict('10 9')
  expect(screen.getByRole('alert')).toHaveTextContent('0～9')
  predict('4，9')
  const next = screen.getByRole('button', { name: /執行下一步/ })
  fireEvent.click(next); fireEvent.click(next)
  expect(phase('call')).toBe(true)
  expect(screen.getByLabelText('head 參數')).toHaveTextContent('&main.head')
  expect(screen.getByLabelText('tail 參數')).toHaveTextContent('&main.tail')
  for (let i = 0; i < 20 && !phase('set-head'); i++) fireEvent.click(next)
  expect(phase('set-head')).toBe(true)
  expect(screen.getByLabelText('head 指標')).toHaveTextContent('B1')
  expect(screen.getByLabelText('tail 指標')).toHaveTextContent('NULL')
  expect(screen.getByLabelText('節點 B1 的 next')).toHaveTextContent('NULL')
  expect(document.querySelector('.source-code-panel__line.is-active')).toHaveTextContent('*head = node;')
  fireEvent.click(next)
  expect(screen.getByLabelText('tail 指標')).toHaveTextContent('B1')
  checkpoint(); expect(phase('appended')).toBe(true)
  expect(screen.getByLabelText('head 參數')).toHaveTextContent('—')
  checkpoint()
  expect(screen.getByLabelText('head 指標')).toHaveTextContent('B1')
  expect(screen.getByLabelText('tail 指標')).toHaveTextContent('B2')
  expect(screen.getByLabelText('節點 B1 的 next')).toHaveTextContent('B2')
  for (let i = 0; i < 3; i++) checkpoint()
  expect(screen.getByLabelText('tail 指標')).toHaveTextContent('B5')
  expect(screen.queryByText(/預測正確/)).not.toBeInTheDocument()
  checkpoint(); checkpoint()
  expect(screen.getByText(/預測正確/)).toBeInTheDocument()
  finishRun()
  expect(screen.getByLabelText('尾端插入輸出').textContent).toBe('head=4, tail=9\nvalue=4\nvalue=7\nvalue=4\nvalue=2\nvalue=9\nvisited=5\n')
  expect(screen.getByLabelText('已釋放節點數')).toHaveTextContent('5')
  expect(loadProgress().lessons['linked-lists-tail-insert']?.guidedRunCompleted).toBe(true)
})

it('keeps previous endpoints and links on allocation failure', () => {
  renderLesson(); failure(3); predict('4 7'); checkpoint(); checkpoint()
  const next = screen.getByRole('button', { name: /執行下一步/ })
  for (let i = 0; i < 10 && !phase('check-node'); i++) fireEvent.click(next)
  expect(phase('check-node')).toBe(true)
  expect(screen.getByLabelText('新節點指標')).toHaveTextContent('NULL')
  expect(screen.getByLabelText('head 指標')).toHaveTextContent('B1')
  expect(screen.getByLabelText('tail 指標')).toHaveTextContent('B2')
  expect(screen.getByLabelText('節點 B2 的 next')).toHaveTextContent('NULL')
  expect(within(screen.getByRole('list', { name: '配置節點' })).getAllByRole('listitem')).toHaveLength(2)
  finishRun()
  expect(screen.getByLabelText('尾端插入輸出').textContent).toBe('append failed at index=2\nhead=4, tail=7\nvalue=4\nvalue=7\nvisited=2\n')
  expect(screen.getByLabelText('程式回傳值')).toHaveTextContent('1')
})

it('compares scanning next reads with direct tail access and keeps the same output', () => {
  renderLesson()
  fireEvent.click(screen.getByText('選做：比較 tail 與逐次尋尾'))
  fireEvent.click(screen.getByRole('button', { name: '載入逐次尋尾練習' }))
  predict('4 9'); checkpoint(); checkpoint()
  expect(screen.getByLabelText('尋尾 next 取值次數')).toHaveTextContent('1')
  finishRun()
  expect(screen.getByLabelText('尋尾 next 取值次數')).toHaveTextContent('16')
  const output = screen.getByLabelText('尾端插入輸出').textContent
  fireEvent.click(screen.getByRole('button', { name: '恢復預設值' }))
  predict('4 9'); finishRun()
  expect(screen.getByLabelText('尋尾 next 取值次數')).toHaveTextContent('0')
  expect(screen.getByLabelText('尾端插入輸出').textContent).toBe(output)
})

it('clears tail before freeing any node', () => {
  renderLesson(); slide(1); predict('4 4')
  checkpoint(); checkpoint(); checkpoint(); checkpoint(); checkpoint()
  expect(phase('summary')).toBe(true)
  const next = screen.getByRole('button', { name: /執行下一步/ })
  fireEvent.click(next); fireEvent.click(next)
  expect(phase('clear-tail')).toBe(true)
  expect(screen.getByLabelText('tail 指標')).toHaveTextContent('NULL')
  expect(screen.getByLabelText('head 指標')).toHaveTextContent('B1')
  expect(screen.getByLabelText('已釋放節點數')).toHaveTextContent('0')
  fireEvent.click(next); fireEvent.click(next); fireEvent.click(next)
  expect(phase('free')).toBe(true)
  expect(screen.getByLabelText('tail 指標')).toHaveTextContent('NULL')
  finishRun()
  expect(screen.getByLabelText('已釋放節點數')).toHaveTextContent('1')
})

it.each([0, 1])('accepts NULL predictions for an empty list with failure setting %i', failAt => {
  renderLesson()
  if (!failAt) slide(0)
  failure(failAt); predict('null NULL'); finishRun()
  expect(screen.getByLabelText('尾端插入輸出')).toHaveTextContent('head=NULL, tail=NULL')
  expect(screen.getByText(/預測正確/)).toBeInTheDocument()
  expect(screen.getByLabelText('已釋放節點數')).toHaveTextContent('0')
})

it('distinguishes zero-valued nodes from NULL endpoints', () => {
  renderLesson()
  fireEvent.change(screen.getByRole('combobox', { name: '節點資料' }), { target: { value: 'zeros' } })
  predict('0 0'); finishRun()
  expect(screen.getByLabelText('尾端插入輸出')).toHaveTextContent('head=0, tail=0')
  expect(screen.getByText(/預測正確/)).toBeInTheDocument()
})

it('resets playback on settings changes and restores the selected strategy after reload', () => {
  vi.useFakeTimers()
  try {
    const view = renderLesson(); predict('4 9')
    fireEvent.click(screen.getByRole('button', { name: '尾端插入執行：開始播放' }))
    act(() => vi.advanceTimersByTime(760)); slide(4); act(() => vi.advanceTimersByTime(10000))
    expect(phase('prepare')).toBe(true)
    expect(screen.queryByRole('button', { name: /執行下一步/ })).not.toBeInTheDocument()
    expect(loadProgress().lessons['linked-lists-tail-insert']?.guidedRunCompleted).toBe(false)
    fireEvent.change(screen.getByRole('combobox', { name: '節點資料' }), { target: { value: 'ordered' } })
    failure(5); fireEvent.click(screen.getByText('選做：比較 tail 與逐次尋尾'))
    fireEvent.change(screen.getByRole('combobox', { name: '尋尾策略' }), { target: { value: 'scan' } })
    view.unmount(); renderLesson()
    expect(screen.getByRole('slider', { name: '加入節點數' })).toHaveValue('4')
    expect(screen.getByRole('combobox', { name: '節點資料' })).toHaveValue('ordered')
    expect(screen.getByRole('combobox', { name: '注入配置失敗' })).toHaveValue('5')
    fireEvent.click(screen.getByText('選做：比較 tail 與逐次尋尾'))
    expect(screen.getByRole('combobox', { name: '尋尾策略' })).toHaveValue('scan')
  } finally { vi.useRealTimers() }
})

it('stores independent core challenges with keyboard tab selection', () => {
  renderLesson()
  function solve(answer: string) {
    fireEvent.change(screen.getByRole('textbox', { name: /你的答案/ }), { target: { value: answer } })
    fireEvent.click(screen.getByRole('button', { name: '檢查答案' }))
  }
  solve('2 7 4'); expect(loadProgress().lessons['linked-lists-tail-insert']?.completedChallengeIds ?? []).toEqual([])
  solve('4 7 2')
  fireEvent.keyDown(screen.getByRole('tab', { name: /尾端插入的走訪順序/ }), { key: 'ArrowRight' }); solve('3 4')
  fireEvent.keyDown(screen.getByRole('tab', { name: /傳入哪兩個參數/ }), { key: 'End' }); solve('1 2 2')
  expect(screen.getByLabelText('本單元學習進度')).toHaveTextContent('單元完成')
  expect(getCourseProgress(loadProgress())).toMatchObject({ totalLessons: 45, totalChallenges: 135, completedChallenges: 3 })
})

it('synchronizes cross-tab settings and clears answers and playback without recreating storage', () => {
  renderLesson()
  fireEvent.change(screen.getByRole('textbox', { name: /你的答案/ }), { target: { value: '4 7 2' } })
  fireEvent.click(screen.getByRole('button', { name: '檢查答案' }))
  window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify({ version: 2, lastVisitedLessonId: 'linked-lists-tail-insert', lessons: {
    'linked-lists-tail-insert': { guidedRunCompleted: true, completedChallengeIds: [], savedState: { sample: 'ordered', count: 0, failAt: 1, strategy: 'scan' } },
  } }))
  act(() => window.dispatchEvent(new StorageEvent('storage', { key: PROGRESS_STORAGE_KEY })))
  expect(screen.getByRole('combobox', { name: '節點資料' })).toHaveValue('ordered')
  expect(screen.getByRole('button', { name: /執行下一步/ })).toBeEnabled()
  act(() => { window.localStorage.removeItem(PROGRESS_STORAGE_KEY); window.dispatchEvent(new StorageEvent('storage', { key: PROGRESS_STORAGE_KEY })) })
  expect(window.localStorage.getItem(PROGRESS_STORAGE_KEY)).toBeNull()
  expect(screen.queryByRole('button', { name: /執行下一步/ })).not.toBeInTheDocument()
  expect(screen.getByRole('textbox', { name: /你的答案/ })).toHaveValue('')
  expect(screen.queryByText(/答對了/)).not.toBeInTheDocument()
  predict('4 9'); finishRun()
  expect(loadProgress().lessons['linked-lists-tail-insert']?.guidedRunCompleted).toBe(true)
})

it('recovers malformed strategy settings while preserving earlier traversal progress', () => {
  const previous = { guidedRunCompleted: true, completedChallengeIds: ['linked-list-front-order'], savedState: { sample: 'mixed', count: 5, failAt: 0, stopAtTarget: false, target: 4 } }
  window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify({ version: 2, lastVisitedLessonId: 'linked-lists-tail-insert', lessons: {
    'linked-lists-traversal': previous,
    'linked-lists-tail-insert': { guidedRunCompleted: true, completedChallengeIds: [], savedState: { sample: 'mixed', count: 5, failAt: 0, strategy: 'other' } },
  } }))
  expect(loadProgress().lessons['linked-lists-traversal']).toEqual(previous)
  expect(loadProgress().lessons['linked-lists-tail-insert']).toMatchObject({ guidedRunCompleted: false, savedState: { sample: 'mixed', count: 5, failAt: 0, strategy: 'tracked' } })
  for (const value of [null, [], { sample: 'mixed', count: 5, failAt: 0, strategy: { toString: null } }, { sample: 'mixed', count: '5', failAt: 0, strategy: 'tracked' }]) expect(isTailInsertSavedState(value)).toBe(false)
})
