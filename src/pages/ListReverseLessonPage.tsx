import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ChallengePanel, LabShell, PlaybackControls, SourceCodePanel } from '../components/lab'
import { LIST_REVERSE_CHALLENGES, evaluateListReverseChallenge, type ListReverseChallengeId } from '../data/listReverseChallenges'
import {
  DEFAULT_LIST_REVERSE_CONFIG, LIST_REVERSE_SAMPLES, simulateListReverse, validateListReverseConfig,
  type ListReverseConfig, type ListReverseFrame,
} from '../domain/listReverse'
import { useLearningProgress } from '../hooks/useLearningProgress'
import { useTracePlayer, type PlaybackSpeed } from '../hooks/useTracePlayer'

const LESSON_ID = 'linked-lists-reverse' as const
const isCheckpoint = (frame: ListReverseFrame) => ['appended', 'build-failed', 'built', 'iteration', 'returned', 'pass-summary', 'cleanup-advance'].includes(frame.phase)
function readConfig(value: unknown): ListReverseConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { ...DEFAULT_LIST_REVERSE_CONFIG }
  const { sample, count, failAt, reverseTwice } = value as ListReverseConfig
  const config = { sample, count, failAt, reverseTwice }
  return validateListReverseConfig(config).length ? { ...DEFAULT_LIST_REVERSE_CONFIG } : config
}

export function ListReverseLessonPage() {
  const { progress, getLessonProgress, visitLesson, rememberLessonState, markGuidedRunCompleted, markChallengeCompleted } = useLearningProgress()
  const lesson = getLessonProgress(LESSON_ID)
  const [config, setConfig] = useState(() => readConfig(lesson.savedState))
  const [speed, setSpeed] = useState<PlaybackSpeed>(1)
  const [unlocked, setUnlocked] = useState(lesson.guidedRunCompleted)
  const [prediction, setPrediction] = useState('')
  const [submitted, setSubmitted] = useState<readonly string[] | null>(null)
  const [error, setError] = useState('')
  const [activeId, setActiveId] = useState<ListReverseChallengeId>(LIST_REVERSE_CHALLENGES[0].id)
  const [answers, setAnswers] = useState<Partial<Record<ListReverseChallengeId, string>>>({})
  const [feedback, setFeedback] = useState<Partial<Record<ListReverseChallengeId, { solved: boolean; message: string }>>>({})
  const savedKey = JSON.stringify(readConfig(progress.lessons[LESSON_ID]?.savedState))
  const hasLesson = progress.lessons[LESSON_ID] !== undefined
  const sync = useRef({ savedKey, hasLesson, guided: lesson.guidedRunCompleted, visited: progress.lastVisitedLessonId })
  const resetting = useRef(false)
  const simulation = useMemo(() => simulateListReverse(config), [config])
  const sourceLines = useMemo(() => simulation.source.lines.map(({ lineNumber, code }) => ({
    lineNumber, parts: [{ id: `line-${lineNumber}`, text: code || ' ' }],
  })), [simulation.source])
  const player = useTracePlayer({ frames: simulation.frames, speed })
  const resetPlayer = player.reset
  const frame = player.frame ?? simulation.frames[0]
  const count = LIST_REVERSE_CHALLENGES.filter(item => lesson.completedChallengeIds.includes(item.id)).length

  useEffect(() => { visitLesson(LESSON_ID) }, [visitLesson])
  useEffect(() => {
    const previous = sync.current
    const cleared = (previous.hasLesson && !hasLesson) || (previous.visited !== null && progress.lastVisitedLessonId === null)
    resetting.current = previous.savedKey !== savedKey || cleared || (previous.guided && !lesson.guidedRunCompleted)
    sync.current = { savedKey, hasLesson, guided: lesson.guidedRunCompleted, visited: progress.lastVisitedLessonId }
    if (resetting.current) {
      setConfig(readConfig(JSON.parse(savedKey)))
      setPrediction('')
      setSubmitted(null)
      setError('')
      setUnlocked(lesson.guidedRunCompleted)
      resetPlayer()
      if (cleared) {
        setAnswers({})
        setFeedback({})
        setActiveId(LIST_REVERSE_CHALLENGES[0].id)
      }
    } else if (previous.guided !== lesson.guidedRunCompleted) {
      setUnlocked(lesson.guidedRunCompleted)
    }
  }, [savedKey, hasLesson, lesson.guidedRunCompleted, progress.lastVisitedLessonId, resetPlayer])
  useEffect(() => {
    if (unlocked && player.atEnd && frame.phase === 'done' && progress.lastVisitedLessonId !== null && !resetting.current) {
      markGuidedRunCompleted(LESSON_ID)
    }
  }, [unlocked, player.atEnd, frame.phase, progress.lastVisitedLessonId, markGuidedRunCompleted])

  function changeConfig(next: ListReverseConfig) {
    if (validateListReverseConfig(next).length) return
    setConfig(next)
    setPrediction('')
    setSubmitted(null)
    setError('')
    setUnlocked(lesson.guidedRunCompleted)
    sync.current.savedKey = JSON.stringify(next)
    rememberLessonState(LESSON_ID, next)
  }

  function predict(event: FormEvent) {
    event.preventDefault()
    const tokens = prediction.trim().split(/[\s,，]+/)
    if (tokens.length !== 2 || !tokens.every(token => /^(?:[0-9]|NULL)$/i.test(token))) {
      setError('請依序輸入最後一輪 head 與 tail 的 value（0～9）；空串列輸入 NULL NULL。')
      return
    }
    setSubmitted(tokens.map(token => token.toUpperCase())); setError(''); setUnlocked(true); player.reset(); visitLesson(LESSON_ID)
  }
  const controls = <div className="pointers-controls allocation-controls">
    <h2>建立與反轉設定</h2>
    <label htmlFor="list-reverse-sample">節點資料</label>
    <select id="list-reverse-sample" value={config.sample} onChange={event => changeConfig({ ...config, sample: event.target.value as ListReverseConfig['sample'] })}>
      {Object.entries(LIST_REVERSE_SAMPLES).map(([id, sample]) => <option key={id} value={id}>{sample.label}</option>)}
    </select>
    <p>依序加入：{LIST_REVERSE_SAMPLES[config.sample].values.slice(0, config.count).join(' → ') || '沒有資料'}。</p>
    <label htmlFor="list-reverse-count">加入節點數</label>
    <div className="allocation-range"><input id="list-reverse-count" type="range" min="0" max="5" value={config.count} onChange={event => changeConfig({ ...config, count: Number(event.target.value) })} /><output htmlFor="list-reverse-count">{config.count}</output></div>
    <label htmlFor="list-reverse-failure">建立時注入配置失敗</label>
    <select id="list-reverse-failure" value={config.failAt} onChange={event => changeConfig({ ...config, failAt: Number(event.target.value) })}>
      <option value="0">不注入失敗</option>{[1, 2, 3, 4, 5].map(value => <option key={value} value={value}>第 {value} 次配置失敗</option>)}
    </select>
    <p>建立沿用尾端插入，完整呼叫視為一步；反轉函式則逐行展開。建立失敗時，仍反轉並清理先前成功建立的串列。</p>
    <button className="functions-restore-button" onClick={() => changeConfig({ ...DEFAULT_LIST_REVERSE_CONFIG })}>恢復預設值</button>
    <details><summary>選做：反轉兩次會恢復什麼？</summary>
      <p>比較兩輪之後的節點編號、next 連結與走訪順序。再用全零資料觀察，即使每個 value 相同，節點連結仍會改變。</p>
      <label><input type="checkbox" checked={config.reverseTwice} onChange={event => changeConfig({ ...config, reverseTwice: event.target.checked })} />反轉兩次</label>
      <button className="functions-restore-button" onClick={() => changeConfig({ ...DEFAULT_LIST_REVERSE_CONFIG, reverseTwice: true })}>載入反轉兩次練習</button>
      <button className="functions-restore-button" onClick={() => changeConfig({ ...DEFAULT_LIST_REVERSE_CONFIG, sample: 'zeros', reverseTwice: true })}>載入相同值節點練習</button>
    </details>
    <p>本次反轉 {config.reverseTwice ? 2 : 1} 次，全部輪次結束後才釋放節點。</p>
  </div>
  const finalSummary = simulation.frames.filter(item => item.phase === 'pass-summary').at(-1)
  const endpointValue = (which: 'head' | 'tail') => {
    const node = finalSummary?.nodes.find(item => item.id === finalSummary[which])
    return node?.value === null || node?.value === undefined ? 'NULL' : String(node.value)
  }
  const first = endpointValue('head'), last = endpointValue('tail')
  const predictionResult = frame.revealed && submitted
    ? `你預測 ${submitted.join('、')}，實際 ${first}、${last}。${submitted[0] === first && submitted[1] === last ? '預測正確！' : '確認成功建立的節點，以及本次反轉輪數。'}` : null
  const hasCheckpoint = simulation.frames.some(item => item.index > frame.index && isCheckpoint(item))
  const stopped = simulation.frames.some(item => item.index <= frame.index && item.phase === 'build-failed')
  const scopeLabel = { main: 'main', reverse: 'reverse_list', walk: 'main 走訪', cleanup: 'main 清理' }[frame.context]
  function describeChain(start: string) {
    if (start === '—') return '—'
    const parts: string[] = [], seen = new Set<string>()
    let current = start
    while (current !== 'NULL') {
      if (seen.has(current)) return [...parts, '連結循環'].join(' → ')
      seen.add(current)
      const node = frame.nodes.find(item => item.id === current && item.status === 'live')
      if (!node) return [...parts, `${current}（不可存取）`].join(' → ')
      parts.push(`${node.id}(${node.value})`); current = node.next
    }
    return [...parts, 'NULL'].join(' → ')
  }
  return <div className="allocation-page record-file-page linked-list-page list-reverse-page pointers-page functions-page lab-page">
    <section className="pointers-hero functions-hero lab-hero"><div className="page-width">
      <nav className="breadcrumbs" aria-label="麵包屑"><Link to="/">首頁</Link><span>／</span><Link to="/learn">課程地圖</Link><span>／ 鏈結串列的原地反轉</span></nav>
      <div className="functions-hero__layout"><div><span className="section-kicker">MODULE 11 · LESSON 04</span><h1>保留每個節點，<br />把 next 的方向逐節反轉。</h1><p>追蹤兩段連結與 prev、cur、next，最後更新首尾，完成原地反轉。</p></div>
        <aside className="lesson-status-card" aria-label="本單元學習進度"><strong>{count}<small>/3</small></strong><p>{count === 3 ? '單元完成' : '通過三項核心挑戰完成單元'}</p></aside>
      </div>
    </div></section>
    <section className="pointers-recap page-width"><h2>核心任務：先保存 next，再改寫連結並推進指標。</h2>
      <p>prev 保存已反轉區段起點，cur 指向這次要處理的節點。先保存 cur-&gt;next，再讓 cur-&gt;next 指向 prev；接著 prev = cur、cur = next，逐節完成反轉。</p>
      <p>反轉期間不配置或釋放節點，也不修改 value。迴圈結束後，最後的 prev 成為新 head，原首節點 old_head 成為新 tail。空串列的兩端維持 NULL。</p>
    </section>
    <section className="functions-prediction-section"><div className="page-width functions-prediction-card">
      <div><span className="section-kicker">PREDICT BEFORE RUN</span><h2>最後一輪反轉後，首尾的值是多少？</h2><p>依序預測 head 與 tail 所指節點的 value。空串列輸入 NULL NULL，選做模式以第二輪結果為準。</p></div>
      <form className="functions-prediction-form" onSubmit={predict}><label htmlFor="list-reverse-prediction">預測最後的 head 與 tail 值</label>
        <div><input id="list-reverse-prediction" value={prediction} onChange={event => setPrediction(event.target.value)} placeholder="例如 9 4；空串列輸入 NULL NULL" /><button className="button button-primary" type="submit">提交預測</button></div>
        {error && <p role="alert">{error}</p>}
      </form>{submitted && <p role="status">{predictionResult ?? '預測已記錄，最後一輪摘要輸出後揭曉。'}</p>}
    </div></section>
    <section className="functions-lab-section"><div className="page-width"><h2>觀察已反轉與未處理的兩段連結。</h2>
      <LabShell className="functions-lab-shell pointers-lab-shell" controls={controls} controlsLabel="串列反轉設定"
        playback={unlocked ? <><PlaybackControls controlName="串列反轉執行" playing={player.playing} atStart={player.atStart} atEnd={player.atEnd} speed={speed} onPlay={player.play} onPause={player.pause} onNext={player.next} onReset={player.reset} onReplay={player.replay} onSpeedChange={setSpeed} />
          <button className="button button-secondary score-next-record" type="button" disabled={player.atEnd} onClick={() => player.jumpToNext(isCheckpoint)}>{hasCheckpoint ? '前往下一個階段' : '查看最後結果'}</button></> : <p role="status">提交預測後可播放、單步執行或跳到下一個階段。</p>}
        footer={<div className="functions-trace-footer"><strong>STEP {player.frameIndex + 1} / {simulation.frames.length}</strong><p>{frame.explanation}</p></div>}>
        <SourceCodePanel lines={sourceLines} activeLine={frame.activeLine} activePart={frame.activePart} followActiveLine />
        <section className="allocation-execution lab-panel" aria-label="串列反轉追蹤" data-phase={frame.phase}>
          <h3>指標與反轉狀態</h3><p aria-label="目前執行範圍">目前範圍：{scopeLabel}，第 {frame.pass ?? '—'} 輪。</p>
          <dl className="allocation-variables">
            <div><dt>main.head</dt><dd aria-label="head 指標">{frame.head}</dd></div>
            <div><dt>main.tail</dt><dd aria-label="tail 指標">{frame.tail}</dd></div>
            <div><dt>head 參數保存的位址</dt><dd>{frame.headRef}</dd></div>
            <div><dt>tail 參數保存的位址</dt><dd>{frame.tailRef}</dd></div>
            <div><dt>old_head：原首節點</dt><dd aria-label="old_head 指標">{frame.oldHead}</dd></div>
            <div><dt>prev</dt><dd aria-label="prev 指標">{frame.prev}</dd></div>
            <div><dt>cur</dt><dd aria-label="cur 指標">{frame.cur}</dd></div>
            <div><dt>next：原連結暫存</dt><dd aria-label="暫存 next">{frame.next}</dd></div>
            <div><dt>本輪走訪筆數</dt><dd aria-label="走訪筆數">{frame.visited ?? '—'}</dd></div>
            <div><dt>反轉期間 next 指定</dt><dd aria-label="連結指定次數">{frame.rewrites}</dd></div>
            <div><dt>配置嘗試</dt><dd aria-label="配置嘗試次數">{frame.attempts}</dd></div>
            <div><dt>已釋放節點</dt><dd aria-label="已釋放節點數">{frame.releases}</dd></div>
          </dl>
          <h3>兩段流程標記</h3>
          <div className="allocation-block"><p aria-label="已反轉區段">已反轉：{describeChain(frame.processed)}</p><p aria-label="未處理區段">未處理：{describeChain(frame.unprocessed)}</p></div>
          <p>這兩段是流程標記，實際指標值以上方變數為準。剛改寫 cur-&gt;next 時，兩段起點暫時是 cur 與 next；等指標推進後，才是 prev 與 cur。head、tail 在迴圈完成後依序更新。</p>
          <h3>節點與連結</h3><ol className="linked-list-nodes" aria-label="配置節點">
            {frame.nodes.map(node => <li key={node.id} aria-label={`節點 ${node.id}，${node.status === 'live' ? '使用中' : '已釋放'}`} className={node.status === 'freed' ? 'is-freed' : frame.cur === node.id || frame.prev === node.id ? 'is-current' : undefined}>
              <h4>{node.id}</h4><dl><dt>value</dt><dd aria-label={`節點 ${node.id} 的 value`}>{node.status === 'freed' ? '不可存取' : node.value ?? '未初始化'}</dd>
                <dt>next →</dt><dd aria-label={`節點 ${node.id} 的 next`}>{node.status === 'freed' ? '不可存取' : node.next}</dd></dl>
              <p>{node.status === 'freed' ? '已釋放' : [frame.head === node.id ? 'head 所指' : '', frame.tail === node.id ? 'tail 所指' : '', frame.prev === node.id ? 'prev 所指' : '', frame.cur === node.id ? 'cur 所指' : '', frame.next === node.id ? 'next 所指' : ''].filter(Boolean).join('、') || '仍有效的節點'}</p>
            </li>)}
          </ol>
          {frame.nodes.length === 0 && <p>目前沒有成功配置的節點。</p>}
          <p>B 編號代表節點身分，與實際位址無關。反轉只改寫連結，卡片的 value 不會交換；最後清理時，已釋放卡片僅保留生命週期紀錄。</p>
          <p>next 指定次數是畫面的指令追蹤計數，包含指定後值沒有改變的情況，也包含選做的第二輪；不包含建立與清理階段。</p>
          {stopped && <p role="status">建立時配置失敗，反轉與清理只處理先前成功建立的節點。</p>}
          <div className="allocation-console"><h3>主控台</h3><pre aria-label="串列反轉輸出">{frame.output || '尚無輸出'}</pre></div>
          <p aria-label="程式回傳值">程式回傳值：{frame.exitCode ?? '—'}</p>
        </section>
      </LabShell><p className="sr-only" aria-live="polite" aria-atomic="true">{unlocked ? frame.explanation : ''}</p>
    </div></section>
    <section className="pointers-challenges page-width"><h2>三個核心挑戰，確認 next 保存與首尾更新。</h2>
      <ChallengePanel challenges={LIST_REVERSE_CHALLENGES.map(item => ({ id: item.id, label: item.title, completed: lesson.completedChallengeIds.includes(item.id) }))} activeId={activeId} onSelect={setActiveId} label="串列反轉核心挑戰">
        {item => <div className="pointers-challenge-content"><h3>{item.label}</h3><p>{LIST_REVERSE_CHALLENGES.find(challenge => challenge.id === item.id)?.question}</p>
          <form onSubmit={event => { event.preventDefault(); const result = evaluateListReverseChallenge(item.id, answers[item.id] ?? ''); setFeedback(current => ({ ...current, [item.id]: result })); if (result.solved) markChallengeCompleted(LESSON_ID, item.id) }}>
            <label htmlFor={`list-reverse-answer-${item.id}`}>你的答案（多個整數以空白或逗號分隔）</label><input id={`list-reverse-answer-${item.id}`} value={answers[item.id] ?? ''} onChange={event => setAnswers(current => ({ ...current, [item.id]: event.target.value }))} />
            <button className="button button-primary" type="submit">檢查答案</button>
          </form>{feedback[item.id] && <p role="status">{feedback[item.id]?.message}</p>}
        </div>}
      </ChallengePanel>
    </section>
    <section className="pointers-recap page-width"><h2>原地反轉保留節點，反轉兩次恢復連結。</h2>
      <p>每輪只使用固定數目的區域指標，不配置新節點。非空串列的原首節點成為新尾端；空串列維持兩端 NULL，唯一節點的 next 仍為 NULL。</p>
      <p>建構沿用配置失敗處理。教學輔助函式可注入失敗，其餘配置在模擬中採用成功路徑；實際 C 中 malloc 仍可能失敗。全部反轉與輸出完成後，再逐節釋放所有成功配置的節點。</p>
      {count === 3 && <p role="status">你已完成鏈結串列的原地反轉。</p>}
      <div><Link className="button button-secondary" to="/learn/linked-lists/removal">上一課：鏈結串列的節點刪除</Link><Link className="button button-primary" to="/learn/stacks/linked">下一課：鏈結堆疊：push、pop 與空堆疊</Link><Link className="button button-secondary" to="/learn">回到課程地圖</Link></div>
    </section>
  </div>
}
