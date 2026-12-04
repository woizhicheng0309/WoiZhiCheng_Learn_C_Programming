import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ChallengePanel, LabShell, PlaybackControls, SourceCodePanel } from '../components/lab'
import { LINKED_QUEUE_CHALLENGES, evaluateLinkedQueueChallenge, type LinkedQueueChallengeId } from '../data/linkedQueueChallenges'
import {
  DEFAULT_LINKED_QUEUE_CONFIG, QUEUE_SCRIPTS, simulateLinkedQueue, validateLinkedQueueConfig,
  type LinkedQueueConfig, type LinkedQueueFrame,
} from '../domain/linkedQueue'
import { useLearningProgress } from '../hooks/useLearningProgress'
import { useTracePlayer, type PlaybackSpeed } from '../hooks/useTracePlayer'

const LESSON_ID = 'queues-linked' as const
const isCheckpoint = (frame: LinkedQueueFrame) => ['operation', 'summary', 'cleanup-size'].includes(frame.phase)
function readConfig(value: unknown): LinkedQueueConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { ...DEFAULT_LINKED_QUEUE_CONFIG }
  const { script, operationCount, failAt, stopOnFailure } = value as LinkedQueueConfig
  const config = { script, operationCount, failAt, stopOnFailure }
  return validateLinkedQueueConfig(config).length ? { ...DEFAULT_LINKED_QUEUE_CONFIG } : config
}

export function LinkedQueueLessonPage() {
  const { progress, getLessonProgress, visitLesson, rememberLessonState, markGuidedRunCompleted, markChallengeCompleted } = useLearningProgress()
  const lesson = getLessonProgress(LESSON_ID)
  const [config, setConfig] = useState(() => readConfig(lesson.savedState))
  const [speed, setSpeed] = useState<PlaybackSpeed>(1)
  const [unlocked, setUnlocked] = useState(lesson.guidedRunCompleted)
  const [prediction, setPrediction] = useState('')
  const [submitted, setSubmitted] = useState<readonly string[] | null>(null)
  const [error, setError] = useState('')
  const [activeId, setActiveId] = useState<LinkedQueueChallengeId>(LINKED_QUEUE_CHALLENGES[0].id)
  const [answers, setAnswers] = useState<Partial<Record<LinkedQueueChallengeId, string>>>({})
  const [feedback, setFeedback] = useState<Partial<Record<LinkedQueueChallengeId, { solved: boolean; message: string }>>>({})
  const savedKey = JSON.stringify(readConfig(progress.lessons[LESSON_ID]?.savedState))
  const hasLesson = progress.lessons[LESSON_ID] !== undefined
  const sync = useRef({ savedKey, hasLesson, guided: lesson.guidedRunCompleted, visited: progress.lastVisitedLessonId })
  const resetting = useRef(false)
  const simulation = useMemo(() => simulateLinkedQueue(config), [config])
  const sourceLines = useMemo(() => simulation.source.lines.map(({ lineNumber, code }) => ({
    lineNumber, parts: [{ id: `line-${lineNumber}`, text: code || ' ' }],
  })), [simulation.source])
  const player = useTracePlayer({ frames: simulation.frames, speed })
  const resetPlayer = player.reset
  const frame = player.frame ?? simulation.frames[0]
  const count = LINKED_QUEUE_CHALLENGES.filter(item => lesson.completedChallengeIds.includes(item.id)).length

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
        setActiveId(LINKED_QUEUE_CHALLENGES[0].id)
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

  function changeConfig(next: LinkedQueueConfig) {
    if (validateLinkedQueueConfig(next).length) return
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
    if (tokens.length !== 1 || !/^[0-8]$/.test(tokens[0])) { setError('請輸入操作結束時的剩餘筆數（0～8）。'); return }
    setSubmitted(tokens); setError(''); setUnlocked(true); player.reset(); visitLesson(LESSON_ID)
  }
  const controls = <div className="pointers-controls allocation-controls">
    <h2>佇列操作設定</h2><label htmlFor="queue-script">操作序列</label>
    <select id="queue-script" value={config.script} onChange={event => changeConfig({ ...config, script: event.target.value as LinkedQueueConfig['script'] })}>
      {Object.entries(QUEUE_SCRIPTS).map(([id, script]) => <option key={id} value={id}>{script.label}</option>)}
    </select>
    <ol aria-label="本次操作序列">{QUEUE_SCRIPTS[config.script].operations.slice(0, config.operationCount).map((value, index) => <li key={index}>{value === null ? 'dequeue' : `enqueue(${value})`}</li>)}</ol>
    <label htmlFor="queue-count">執行操作數</label><div className="allocation-range"><input id="queue-count" type="range" min="0" max="8" value={config.operationCount} onChange={event => changeConfig({ ...config, operationCount: Number(event.target.value) })} /><output htmlFor="queue-count">{config.operationCount}</output></div>
    <label htmlFor="queue-fail">注入配置失敗</label><select id="queue-fail" value={config.failAt} onChange={event => changeConfig({ ...config, failAt: Number(event.target.value) })}>
      <option value="0">不注入失敗</option>{[1, 2, 3, 4].map(value => <option key={value} value={value}>第 {value} 次 enqueue 配置失敗</option>)}
    </select><p>只計算 enqueue 的配置嘗試。未執行到指定次數時不會注入失敗；其餘配置在模擬中採用成功路徑，實際 malloc 仍可能失敗。</p>
    <button className="functions-restore-button" onClick={() => changeConfig({ ...DEFAULT_LINKED_QUEUE_CONFIG })}>恢復預設值</button>
    <details><summary>選做：配置失敗後繼續或停止</summary><p>在第二次 enqueue 注入失敗，比較後續是否仍能取出先前成功加入的 4。兩種方式都必須清理剩餘節點。</p>
      <label><input type="checkbox" checked={config.stopOnFailure} onChange={event => changeConfig({ ...config, stopOnFailure: event.target.checked })} />配置失敗後停止操作</label>
      <button className="functions-restore-button" onClick={() => changeConfig({ ...DEFAULT_LINKED_QUEUE_CONFIG, failAt: 2 })}>載入失敗後繼續練習</button>
    </details>
  </div>
  const hasCheckpoint = simulation.frames.some(item => item.index > frame.index && isCheckpoint(item))
  const predictionResult = frame.revealed && submitted ? `你預測 ${submitted[0]}，實際 ${simulation.remaining}。${Number(submitted[0]) === simulation.remaining ? '預測正確！' : '逐次確認成功的 enqueue 與 dequeue；空佇列或配置失敗不改變筆數。'}` : null
  const chain: string[] = []
  for (let id = frame.front; id !== 'NULL' && id !== '—';) {
    const node = frame.nodes.find(item => item.id === id && item.status === 'live')
    if (!node || chain.length > frame.nodes.length) break
    chain.push(`${node.id}(${node.value})`); id = node.next
  }
  return <div className="allocation-page record-file-page linked-list-page linked-queue-page pointers-page functions-page lab-page">
    <section className="pointers-hero functions-hero lab-hero"><div className="page-width">
      <nav className="breadcrumbs" aria-label="麵包屑"><Link to="/">首頁</Link><span>／</span><Link to="/learn">課程地圖</Link><span>／ 鏈結佇列：enqueue、dequeue 與首尾更新</span></nav>
      <div className="functions-hero__layout"><div><span className="section-kicker">MODULE 12 · LESSON 02</span><h1>從 rear 加入、front 取出，<br />看見佇列的先進先出。</h1><p>交錯操作節點，分開觀察回傳狀態、取出的資料與記憶體生命週期。</p></div>
        <aside className="lesson-status-card" aria-label="本單元學習進度"><strong>{count}<small>/3</small></strong><p>{count === 3 ? '單元完成' : '通過三項核心挑戰完成單元'}</p></aside></div>
    </div></section>
    <section className="pointers-recap page-width"><h2>核心任務：尾端加入、前端取出，取空時清除首尾。</h2>
      <p>佇列是先進先出（FIFO）的操作規則。這裡用 Queue 結構保存 front 與 rear。enqueue 在尾端加入，dequeue 從前端取出，兩種操作都不必走訪整條串列。</p>
      <p>enqueue 配置成功才修改首尾。dequeue 以回傳的 1 或 0 表示成功或空佇列，資料另由 int *out 傳回；資料 0 本身也是有效整數。</p>
    </section>
    <section className="functions-prediction-section"><div className="page-width functions-prediction-card">
      <div><span className="section-kicker">PREDICT BEFORE RUN</span><h2>操作結束時，佇列還有幾筆？</h2><p>依照左側操作序列與失敗設定計算，預測統一清理前的 remaining。</p></div>
      <form className="functions-prediction-form" onSubmit={predict}><label htmlFor="queue-prediction">預測剩餘筆數</label><div><input id="queue-prediction" value={prediction} onChange={event => setPrediction(event.target.value)} placeholder="輸入 0～8" /><button className="button button-primary" type="submit">提交預測</button></div>{error && <p role="alert">{error}</p>}</form>
      {submitted && <p role="status">{predictionResult ?? '預測已記錄，剩餘筆數輸出後揭曉。'}</p>}
    </div></section>
    <section className="functions-lab-section"><div className="page-width"><h2>逐行觀察 enqueue 與 dequeue 如何更新首尾。</h2>
      <LabShell className="functions-lab-shell pointers-lab-shell" controls={controls} controlsLabel="佇列設定"
        playback={unlocked ? <><PlaybackControls controlName="佇列執行" playing={player.playing} atStart={player.atStart} atEnd={player.atEnd} speed={speed} onPlay={player.play} onPause={player.pause} onNext={player.next} onReset={player.reset} onReplay={player.replay} onSpeedChange={setSpeed} />
          <button className="button button-secondary score-next-record" disabled={player.atEnd} onClick={() => player.jumpToNext(isCheckpoint)}>{hasCheckpoint ? '前往下一個階段' : '查看最後結果'}</button></> : <p role="status">提交預測後可播放、單步執行或跳到下一個階段。</p>}
        footer={<div className="functions-trace-footer"><strong>STEP {player.frameIndex + 1} / {simulation.frames.length}</strong><p>{frame.explanation}</p></div>}>
        <SourceCodePanel lines={sourceLines} activeLine={frame.activeLine} activePart={frame.activePart} followActiveLine />
        <section className="allocation-execution lab-panel" aria-label="佇列追蹤" data-phase={frame.phase}>
          <h3>前端、輸出參數與回傳狀態</h3><p aria-label="目前執行範圍">目前範圍：{frame.context}，操作索引：{frame.opIndex ?? '—'}。</p>
          <dl className="allocation-variables">
            <div><dt>queue.front</dt><dd aria-label="front 指標">{frame.front}</dd></div>
            <div><dt>queue.rear</dt><dd aria-label="rear 指標">{frame.rear}</dd></div>
            <div><dt>q 參數保存的位址</dt><dd>{frame.queueRef}</dd></div>
            <div><dt>函式 node</dt><dd aria-label="node 指標">{frame.node}</dd></div>
            <div><dt>enqueue 的 value 參數</dt><dd>{frame.argument ?? '—'}</dd></div>
            <div><dt>dequeue 的 out 參數保存的位址</dt><dd>{frame.outRef}</dd></div>
            <div><dt>{frame.context === 'cleanup' ? 'discarded' : 'main.value'}</dt><dd aria-label="輸出整數">{frame.out ?? '—'}</dd></div>
            <div><dt>函式回傳狀態（流程標記）</dt><dd aria-label="函式回傳狀態">{frame.result ?? '—'}</dd></div>
            <div><dt>main.size</dt><dd aria-label="佇列筆數">{frame.size ?? '—'}</dd></div>
            <div><dt>配置嘗試</dt><dd aria-label="配置嘗試次數">{frame.attempts}</dd></div>
            <div><dt>已釋放節點</dt><dd aria-label="已釋放節點數">{frame.releases}</dd></div>
          </dl>
          <p aria-label="佇列順序">front → {frame.front === '—' ? '—' : [...chain, 'NULL'].join(' → ')}</p>
          <p>操作返回時，空佇列兩端皆為 NULL；非空佇列的 rear 指向最後一節點，rear-&gt;next 為 NULL。逐行指定的中間狀態可能暫時只更新一端，請追蹤下一步。size 在呼叫成功返回後才增減。</p>
          <h3>節點與連結</h3><ol className="linked-list-nodes" aria-label="配置節點">{frame.nodes.map(node => <li key={node.id} aria-label={`節點 ${node.id}，${node.status === 'live' ? '使用中' : '已釋放'}`} className={node.status === 'freed' ? 'is-freed' : frame.front === node.id ? 'is-current' : undefined}>
            <h4>{node.id}</h4><dl><dt>value</dt><dd aria-label={`節點 ${node.id} 的 value`}>{node.status === 'freed' ? '不可存取' : node.value ?? '未初始化'}</dd><dt>next →</dt><dd aria-label={`節點 ${node.id} 的 next`}>{node.status === 'freed' ? '不可存取' : node.next}</dd></dl>
            <p>{node.status === 'freed' ? '已釋放' : [frame.front === node.id ? 'front 所指' : '', frame.rear === node.id ? 'rear 所指' : ''].filter(Boolean).join('、') || '仍有效的節點'}</p>
          </li>)}</ol>{frame.nodes.length === 0 && <p>目前沒有成功配置的節點。</p>}
          <p>B 編號代表一次配置的生命週期。釋放後再次 enqueue 使用新編號，即使真實配置器重用位址，也屬於不同的物件生命週期。已釋放卡片僅保留紀錄。</p>
          <div className="allocation-console"><h3>主控台</h3><pre aria-label="佇列輸出">{frame.output || '尚無輸出'}</pre></div>
          <p aria-label="程式回傳值">程式回傳值：{frame.exitCode ?? '—'}</p>
        </section>
      </LabShell><p className="sr-only" aria-live="polite" aria-atomic="true">{unlocked ? frame.explanation : ''}</p>
    </div></section>
    <section className="pointers-challenges page-width"><h2>三個核心挑戰，確認先進先出與首尾更新。</h2>
      <ChallengePanel challenges={LINKED_QUEUE_CHALLENGES.map(item => ({ id: item.id, label: item.title, completed: lesson.completedChallengeIds.includes(item.id) }))} activeId={activeId} onSelect={setActiveId} label="佇列核心挑戰">
        {item => <div className="pointers-challenge-content"><h3>{item.label}</h3><p>{LINKED_QUEUE_CHALLENGES.find(challenge => challenge.id === item.id)?.question}</p>
          <form onSubmit={event => { event.preventDefault(); const result = evaluateLinkedQueueChallenge(item.id, answers[item.id] ?? ''); setFeedback(current => ({ ...current, [item.id]: result })); if (result.solved) markChallengeCompleted(LESSON_ID, item.id) }}>
            <label htmlFor={`queue-answer-${item.id}`}>你的答案（多個整數以空白或逗號分隔）</label><input id={`queue-answer-${item.id}`} value={answers[item.id] ?? ''} onChange={event => setAnswers(current => ({ ...current, [item.id]: event.target.value }))} /><button className="button button-primary" type="submit">檢查答案</button>
          </form>{feedback[item.id] && <p role="status">{feedback[item.id]?.message}</p>}
        </div>}
      </ChallengePanel>
    </section>
    <section className="pointers-recap page-width"><h2>取出最後一個節點，front 與 rear 都要回到 NULL。</h2>
      <p>dequeue 在確認非空之後才讀取節點。先複製 value、更新 front；如果已無下一節點，就把 rear 設為 NULL，最後才 free；之後不再讀取已失效的 node。空佇列回傳 0 且不修改輸出參數。</p>
      <p>設定的操作完成後，以相同的 dequeue 清理剩餘節點。清理階段一次函式呼叫視為一步；remaining 在清理前輸出，程式結束時所有節點都已釋放。</p>
      {count === 3 && <p role="status">你已完成鏈結佇列。</p>}
      <div><Link className="button button-secondary" to="/learn/stacks/linked">上一課：鏈結堆疊：push、pop 與空堆疊</Link><Link className="button button-primary" to="/learn">回到課程地圖</Link></div>
    </section>
  </div>
}
