import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ChallengePanel, LabShell, PlaybackControls, SourceCodePanel } from '../components/lab'
import { TAIL_INSERT_CHALLENGES, evaluateTailInsertChallenge, type TailInsertChallengeId } from '../data/tailInsertChallenges'
import {
  DEFAULT_TAIL_INSERT_CONFIG, TAIL_INSERT_SAMPLES, TAIL_INSERT_STRATEGIES, simulateTailInsert, validateTailInsertConfig,
  type TailInsertConfig, type TailInsertFrame,
} from '../domain/tailInsert'
import { useLearningProgress } from '../hooks/useLearningProgress'
import { useTracePlayer, type PlaybackSpeed } from '../hooks/useTracePlayer'

const LESSON_ID = 'linked-lists-tail-insert' as const
const isCheckpoint = (frame: TailInsertFrame) => ['appended', 'failed', 'built', 'endpoints', 'walked', 'summary', 'cleanup-advance'].includes(frame.phase)
function readConfig(value: unknown): TailInsertConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { ...DEFAULT_TAIL_INSERT_CONFIG }
  const { sample, count, failAt, strategy } = value as TailInsertConfig
  const config = { sample, count, failAt, strategy }
  return validateTailInsertConfig(config).length ? { ...DEFAULT_TAIL_INSERT_CONFIG } : config
}

export function TailInsertLessonPage() {
  const { progress, getLessonProgress, visitLesson, rememberLessonState, markGuidedRunCompleted, markChallengeCompleted } = useLearningProgress()
  const lesson = getLessonProgress(LESSON_ID)
  const [config, setConfig] = useState(() => readConfig(lesson.savedState))
  const [speed, setSpeed] = useState<PlaybackSpeed>(1)
  const [unlocked, setUnlocked] = useState(lesson.guidedRunCompleted)
  const [prediction, setPrediction] = useState('')
  const [submitted, setSubmitted] = useState<readonly string[] | null>(null)
  const [error, setError] = useState('')
  const [activeId, setActiveId] = useState<TailInsertChallengeId>(TAIL_INSERT_CHALLENGES[0].id)
  const [answers, setAnswers] = useState<Partial<Record<TailInsertChallengeId, string>>>({})
  const [feedback, setFeedback] = useState<Partial<Record<TailInsertChallengeId, { solved: boolean; message: string }>>>({})
  const savedKey = JSON.stringify(readConfig(progress.lessons[LESSON_ID]?.savedState))
  const hasLesson = progress.lessons[LESSON_ID] !== undefined
  const sync = useRef({ savedKey, hasLesson, guided: lesson.guidedRunCompleted, visited: progress.lastVisitedLessonId })
  const resetting = useRef(false)
  const simulation = useMemo(() => simulateTailInsert(config), [config])
  const sourceLines = useMemo(() => simulation.source.lines.map(({ lineNumber, code }) => ({
    lineNumber, parts: [{ id: `line-${lineNumber}`, text: code || ' ' }],
  })), [simulation.source])
  const player = useTracePlayer({ frames: simulation.frames, speed })
  const resetPlayer = player.reset
  const frame = player.frame ?? simulation.frames[0]
  const count = TAIL_INSERT_CHALLENGES.filter(item => lesson.completedChallengeIds.includes(item.id)).length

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
        setActiveId(TAIL_INSERT_CHALLENGES[0].id)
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

  function changeConfig(next: TailInsertConfig) {
    if (validateTailInsertConfig(next).length) return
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
      setError('請依序輸入 head 與 tail 的 value（0～9）；空串列輸入 NULL NULL。')
      return
    }
    setSubmitted(tokens.map(token => token.toUpperCase())); setError(''); setUnlocked(true); player.reset(); visitLesson(LESSON_ID)
  }
  const controls = <div className="pointers-controls allocation-controls">
    <h2>尾端插入設定</h2>
    <label htmlFor="tail-insert-sample">節點資料</label>
    <select id="tail-insert-sample" value={config.sample} onChange={event => changeConfig({ ...config, sample: event.target.value as TailInsertConfig['sample'] })}>
      {Object.entries(TAIL_INSERT_SAMPLES).map(([id, sample]) => <option key={id} value={id}>{sample.label}</option>)}
    </select>
    <p>依序加入：{TAIL_INSERT_SAMPLES[config.sample].values.slice(0, config.count).join(' → ') || '沒有資料'}。</p>
    <label htmlFor="tail-insert-count">加入節點數</label>
    <div className="allocation-range"><input id="tail-insert-count" type="range" min="0" max="5" value={config.count} onChange={event => changeConfig({ ...config, count: Number(event.target.value) })} /><output htmlFor="tail-insert-count">{config.count}</output></div>
    <label htmlFor="tail-insert-failure">注入配置失敗</label>
    <select id="tail-insert-failure" value={config.failAt} onChange={event => changeConfig({ ...config, failAt: Number(event.target.value) })}>
      <option value="0">不注入失敗</option>{[1, 2, 3, 4, 5].map(value => <option key={value} value={value}>第 {value} 次配置失敗</option>)}
    </select>
    <p>先配置並初始化新節點，再改寫連結。失敗時保留先前的 head、tail 與所有 next。</p>
    <button className="functions-restore-button" onClick={() => changeConfig({ ...DEFAULT_TAIL_INSERT_CONFIG })}>恢復預設值</button>
    <details><summary>選做：比較 tail 與逐次尋尾</summary>
      <p>兩種策略的走訪順序相同。先預測每次從 head 尋尾時，條件判斷與指標移動總共會讀取幾次 next，再用畫面計數驗證。</p>
      <label htmlFor="tail-insert-strategy">尋尾策略</label>
      <select id="tail-insert-strategy" value={config.strategy} onChange={event => changeConfig({ ...config, strategy: event.target.value as TailInsertConfig['strategy'] })}>
        {Object.entries(TAIL_INSERT_STRATEGIES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select>
      <button className="functions-restore-button" onClick={() => changeConfig({ ...DEFAULT_TAIL_INSERT_CONFIG, strategy: 'scan' })}>載入逐次尋尾練習</button>
    </details>
    <p>目前：{TAIL_INSERT_STRATEGIES[config.strategy]}。</p>
  </div>
  const endpoints = simulation.frames.find(item => item.phase === 'endpoints')
  const endpointValue = (which: 'head' | 'tail') => {
    const node = endpoints?.nodes.find(item => item.id === endpoints[which])
    return node?.value === null || node?.value === undefined ? 'NULL' : String(node.value)
  }
  const first = endpointValue('head'), last = endpointValue('tail')
  const predictionResult = frame.revealed && submitted
    ? `你預測 ${submitted.join('、')}，實際 ${first}、${last}。${submitted[0] === first && submitted[1] === last ? '預測正確！' : '確認成功加入幾筆，以及第一個與最後一個節點。'}` : null
  const hasCheckpoint = simulation.frames.some(item => item.index > frame.index && isCheckpoint(item))
  const stopped = simulation.frames.some(item => item.index <= frame.index && item.phase === 'failed')
  return <div className="allocation-page record-file-page linked-list-page tail-insert-page pointers-page functions-page lab-page">
    <section className="pointers-hero functions-hero lab-hero"><div className="page-width">
      <nav className="breadcrumbs" aria-label="麵包屑"><Link to="/">首頁</Link><span>／</span><Link to="/learn">課程地圖</Link><span>／ 鏈結串列的尾端插入</span></nav>
      <div className="functions-hero__layout"><div><span className="section-kicker">MODULE 11 · LESSON 02</span><h1>把新節點接到尾端，<br />保留資料加入的順序。</h1><p>維持 head 與 tail，觀察指標變數的位址如何傳入函式，完成空串列與非空串列的更新。</p></div>
        <aside className="lesson-status-card" aria-label="本單元學習進度"><strong>{count}<small>/3</small></strong><p>{count === 3 ? '單元完成' : '通過三項核心挑戰完成單元'}</p></aside>
      </div>
    </div></section>
    <section className="pointers-recap page-width"><h2>核心任務：先初始化，再接回連結，最後更新 tail。</h2>
      <p>新節點的 next 先設為 NULL。串列非空時，把原尾節點的 next 接到新節點；空串列則先更新 head。兩個分支最後都把 tail 改為新節點。</p>
      <p>append_node 接收 Node **head 與 Node **tail。main 傳入 &amp;head、&amp;tail，函式才能透過 *head、*tail 改寫呼叫端的指標；C 的參數仍然是傳值。</p>
    </section>
    <section className="functions-prediction-section"><div className="page-width functions-prediction-card">
      <div><span className="section-kicker">PREDICT BEFORE RUN</span><h2>插入結束後，首尾節點的值是多少？</h2><p>依序預測 head 與 tail 所指節點的 value。沒有成功加入任何節點時，輸入 NULL NULL。</p></div>
      <form className="functions-prediction-form" onSubmit={predict}><label htmlFor="tail-insert-prediction">預測 head 與 tail 的值</label>
        <div><input id="tail-insert-prediction" value={prediction} onChange={event => setPrediction(event.target.value)} placeholder="例如 4 9；空串列輸入 NULL NULL" /><button className="button button-primary" type="submit">提交預測</button></div>
        {error && <p role="alert">{error}</p>}
      </form>{submitted && <p role="status">{predictionResult ?? '預測已記錄，執行到首尾摘要時揭曉。'}</p>}
    </div></section>
    <section className="functions-lab-section"><div className="page-width"><h2>觀察呼叫端、雙重指標參數與尾端連結。</h2>
      <LabShell className="functions-lab-shell pointers-lab-shell" controls={controls} controlsLabel="尾端插入設定"
        playback={unlocked ? <><PlaybackControls controlName="尾端插入執行" playing={player.playing} atStart={player.atStart} atEnd={player.atEnd} speed={speed} onPlay={player.play} onPause={player.pause} onNext={player.next} onReset={player.reset} onReplay={player.replay} onSpeedChange={setSpeed} />
          <button className="button button-secondary score-next-record" type="button" disabled={player.atEnd} onClick={() => player.jumpToNext(isCheckpoint)}>{hasCheckpoint ? '前往下一個階段' : '查看最後結果'}</button></> : <p role="status">提交預測後可播放、單步執行或跳到下一個階段。</p>}
        footer={<div className="functions-trace-footer"><strong>STEP {player.frameIndex + 1} / {simulation.frames.length}</strong><p>{frame.explanation}</p></div>}>
        <SourceCodePanel lines={sourceLines} activeLine={frame.activeLine} activePart={frame.activePart} followActiveLine />
        <section className="allocation-execution lab-panel" aria-label="尾端插入追蹤" data-phase={frame.phase}>
          <h3>main 的指標與統計</h3><dl className="allocation-variables">
            <div><dt>main.head</dt><dd aria-label="head 指標">{frame.head}</dd></div>
            <div><dt>main.tail</dt><dd aria-label="tail 指標">{frame.tail}</dd></div>
            <div><dt>cur：走訪指標</dt><dd aria-label="cur 指標">{frame.cur}</dd></div>
            <div><dt>next：清理暫存</dt><dd aria-label="清理暫存 next">{frame.next}</dd></div>
            <div><dt>走訪筆數</dt><dd aria-label="走訪筆數">{frame.visited ?? '—'}</dd></div>
            <div><dt>配置嘗試</dt><dd aria-label="配置嘗試次數">{frame.attempts}</dd></div>
            <div><dt>已釋放節點</dt><dd aria-label="已釋放節點數">{frame.releases}</dd></div>
            <div><dt>尋尾 next 取值</dt><dd aria-label="尋尾 next 取值次數">{frame.scanReads}</dd></div>
          </dl>
          <h3>append_node 的本輪參數與區域指標</h3><dl className="allocation-variables">
            <div><dt>head 參數保存的位址</dt><dd aria-label="head 參數">{frame.headRef}</dd></div>
            <div><dt>tail 參數保存的位址</dt><dd aria-label="tail 參數">{frame.tailRef}</dd></div>
            <div><dt>value 參數</dt><dd>{frame.pending ?? '—'}</dd></div>
            <div><dt>node：新節點</dt><dd aria-label="新節點指標">{frame.node}</dd></div>
            <div><dt>last：原尾節點</dt><dd aria-label="原尾節點指標">{frame.last}</dd></div>
          </dl>
          <p>&amp;main.head 與 &amp;main.tail 表示呼叫端指標變數的位址。參數 head、tail 保存這些位址，因此 *head、*tail 的指定會改寫上方 main 的指標。</p>
          <h3>節點與連結</h3><ol className="linked-list-nodes" aria-label="配置節點">
            {frame.nodes.map(node => <li key={node.id} aria-label={`節點 ${node.id}，${node.status === 'live' ? '使用中' : '已釋放'}`} className={node.status === 'freed' ? 'is-freed' : frame.cur === node.id || frame.last === node.id ? 'is-current' : frame.node === node.id ? 'is-new' : undefined}>
              <h4>{node.id}</h4><dl><dt>value</dt><dd aria-label={`節點 ${node.id} 的 value`}>{node.status === 'freed' ? '不可存取' : node.value ?? '未初始化'}</dd>
                <dt>next →</dt><dd aria-label={`節點 ${node.id} 的 next`}>{node.status === 'freed' ? '不可存取' : node.next}</dd></dl>
              <p>{node.status === 'freed' ? '已釋放' : [frame.head === node.id ? 'head 所指' : '', frame.tail === node.id ? 'tail 所指' : '', frame.node === node.id ? 'node 所指' : '', frame.last === node.id ? 'last 所指' : '', frame.cur === node.id ? 'cur 所指' : ''].filter(Boolean).join('、') || '串列中的節點'}</p>
            </li>)}
          </ol>
          {frame.nodes.length === 0 && <p>目前沒有成功配置的節點。</p>}
          <p>插入會依序改寫連結。成功回傳時，head 指向第一個節點，tail 指向 next 為 NULL 的最後節點；空串列則兩者都為 NULL。B 編號是教學標記，與實際位址無關。</p>
          <p>尋尾計數依來源程式計算條件判斷與移動兩處的 next 取值，不包含走訪與清理。它是畫面的教學計數，非 C 變數或實際耗時。</p>
          {stopped && <p role="status">本次配置失敗，插入提早停止；原有 head、tail 與連結都保留，稍後仍會完整清理。</p>}
          <div className="allocation-console"><h3>主控台</h3><pre aria-label="尾端插入輸出">{frame.output || '尚無輸出'}</pre></div>
          <p aria-label="程式回傳值">程式回傳值：{frame.exitCode ?? '—'}</p>
        </section>
      </LabShell><p className="sr-only" aria-live="polite" aria-atomic="true">{unlocked ? frame.explanation : ''}</p>
    </div></section>
    <section className="pointers-challenges page-width"><h2>三個核心挑戰，確認順序、參數與失敗保留。</h2>
      <ChallengePanel challenges={TAIL_INSERT_CHALLENGES.map(item => ({ id: item.id, label: item.title, completed: lesson.completedChallengeIds.includes(item.id) }))} activeId={activeId} onSelect={setActiveId} label="尾端插入核心挑戰">
        {item => <div className="pointers-challenge-content"><h3>{item.label}</h3><p>{TAIL_INSERT_CHALLENGES.find(challenge => challenge.id === item.id)?.question}</p>
          <form onSubmit={event => { event.preventDefault(); const result = evaluateTailInsertChallenge(item.id, answers[item.id] ?? ''); setFeedback(current => ({ ...current, [item.id]: result })); if (result.solved) markChallengeCompleted(LESSON_ID, item.id) }}>
            <label htmlFor={`tail-insert-answer-${item.id}`}>你的答案（多個整數以空白或逗號分隔）</label><input id={`tail-insert-answer-${item.id}`} value={answers[item.id] ?? ''} onChange={event => setAnswers(current => ({ ...current, [item.id]: event.target.value }))} />
            <button className="button button-primary" type="submit">檢查答案</button>
          </form>{feedback[item.id] && <p role="status">{feedback[item.id]?.message}</p>}
        </div>}
      </ChallengePanel>
    </section>
    <section className="pointers-recap page-width"><h2>tail 保留位置，Node ** 讓函式改寫呼叫端。</h2>
      <p>兩種策略都使用尾端串接並更新 tail。核心策略直接取用已維持的 tail；選做策略每次沿 head 尋尾，會增加 next 的取值次數。</p>
      <p>配置失敗先回傳，不改寫既有串列。清理前清空 cur 與 tail，再從 head 保存 next、釋放並前進。教學輔助函式可注入失敗；實際 C 中每次 malloc 仍可能因資源不足而失敗。</p>
      {count === 3 && <p role="status">你已完成鏈結串列的尾端插入。</p>}
      <div><Link className="button button-secondary" to="/learn/linked-lists/traversal">上一課：單向鏈結串列：節點與走訪</Link><Link className="button button-primary" to="/learn/linked-lists/removal">下一課：鏈結串列的節點刪除</Link></div>
    </section>
  </div>
}
