import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ChallengePanel, LabShell, PlaybackControls, SourceCodePanel } from '../components/lab'
import { LINKED_LIST_CHALLENGES, evaluateLinkedListChallenge, type LinkedListChallengeId } from '../data/linkedListChallenges'
import {
  DEFAULT_LINKED_LIST_CONFIG, LINKED_LIST_SAMPLES, simulateLinkedList, validateLinkedListConfig,
  type LinkedListConfig, type LinkedListFrame,
} from '../domain/linkedList'
import { useLearningProgress } from '../hooks/useLearningProgress'
import { useTracePlayer, type PlaybackSpeed } from '../hooks/useTracePlayer'

const LESSON_ID = 'linked-lists-traversal' as const
const isCheckpoint = (frame: LinkedListFrame) => ['linked', 'built', 'walked', 'walk-done', 'summary', 'cleanup-advance'].includes(frame.phase)
function readConfig(value: unknown): LinkedListConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { ...DEFAULT_LINKED_LIST_CONFIG }
  const { sample, count, failAt, stopAtTarget, target } = value as LinkedListConfig
  const config = { sample, count, failAt, stopAtTarget, target }
  return validateLinkedListConfig(config).length ? { ...DEFAULT_LINKED_LIST_CONFIG } : config
}

export function LinkedListLessonPage() {
  const { progress, getLessonProgress, visitLesson, rememberLessonState, markGuidedRunCompleted, markChallengeCompleted } = useLearningProgress()
  const lesson = getLessonProgress(LESSON_ID)
  const [config, setConfig] = useState(() => readConfig(lesson.savedState))
  const [speed, setSpeed] = useState<PlaybackSpeed>(1)
  const [unlocked, setUnlocked] = useState(lesson.guidedRunCompleted)
  const [prediction, setPrediction] = useState('')
  const [submitted, setSubmitted] = useState<readonly number[] | null>(null)
  const [error, setError] = useState('')
  const [activeId, setActiveId] = useState<LinkedListChallengeId>(LINKED_LIST_CHALLENGES[0].id)
  const [answers, setAnswers] = useState<Partial<Record<LinkedListChallengeId, string>>>({})
  const [feedback, setFeedback] = useState<Partial<Record<LinkedListChallengeId, { solved: boolean; message: string }>>>({})
  const savedKey = JSON.stringify(readConfig(progress.lessons[LESSON_ID]?.savedState))
  const hasLesson = progress.lessons[LESSON_ID] !== undefined
  const sync = useRef({ savedKey, hasLesson, guided: lesson.guidedRunCompleted, visited: progress.lastVisitedLessonId })
  const resetting = useRef(false)
  const simulation = useMemo(() => simulateLinkedList(config), [config])
  const sourceLines = useMemo(() => simulation.source.lines.map(({ lineNumber, code }) => ({
    lineNumber, parts: [{ id: `line-${lineNumber}`, text: code || ' ' }],
  })), [simulation.source])
  const player = useTracePlayer({ frames: simulation.frames, speed })
  const resetPlayer = player.reset
  const frame = player.frame ?? simulation.frames[0]
  const count = LINKED_LIST_CHALLENGES.filter(item => lesson.completedChallengeIds.includes(item.id)).length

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
        setActiveId(LINKED_LIST_CHALLENGES[0].id)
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

  function changeConfig(next: LinkedListConfig) {
    if (validateLinkedListConfig(next).length) return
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
    if (tokens.length !== 2 || !tokens.every(token => /^\d+$/.test(token)) || Number(tokens[0]) > 5 || Number(tokens[1]) > 45) {
      setError('請依序輸入走訪筆數（0～5）與總和（0～45），以空白或逗號分隔。')
      return
    }
    setSubmitted(tokens.map(Number)); setError(''); setUnlocked(true); player.reset(); visitLesson(LESSON_ID)
  }
  const controls = <div className="pointers-controls allocation-controls">
    <h2>建立與走訪設定</h2>
    <label htmlFor="linked-list-sample">節點資料</label>
    <select id="linked-list-sample" value={config.sample} onChange={event => changeConfig({ ...config, sample: event.target.value as LinkedListConfig['sample'] })}>
      {Object.entries(LINKED_LIST_SAMPLES).map(([id, sample]) => <option key={id} value={id}>{sample.label}</option>)}
    </select>
    <p>依序加入：{LINKED_LIST_SAMPLES[config.sample].values.slice(0, config.count).join(' → ') || '沒有資料'}。</p>
    <label htmlFor="linked-list-count">加入節點數</label>
    <div className="allocation-range"><input id="linked-list-count" type="range" min="0" max="5" value={config.count} onChange={event => changeConfig({ ...config, count: Number(event.target.value) })} /><output htmlFor="linked-list-count">{config.count}</output></div>
    <label htmlFor="linked-list-failure">注入配置失敗</label>
    <select id="linked-list-failure" value={config.failAt} onChange={event => changeConfig({ ...config, failAt: Number(event.target.value) })}>
      <option value="0">不注入失敗</option>{[1, 2, 3, 4, 5].map(value => <option key={value} value={value}>第 {value} 次配置失敗</option>)}
    </select>
    <p>每個節點配置一次。若失敗，停止建立，仍走訪並釋放先前成功建立的串列。</p>
    <button className="functions-restore-button" onClick={() => changeConfig({ ...DEFAULT_LINKED_LIST_CONFIG })}>恢復預設值</button>
    <details><summary>選做：找到目標就停止走訪</summary>
      <p>每筆先計數與累加，再檢查目標。比較提前停止後的 cur 與保持不變的 head，並確認清理仍會釋放所有節點。</p>
      <label><input type="checkbox" checked={config.stopAtTarget} onChange={event => changeConfig({ ...config, stopAtTarget: event.target.checked })} />找到目標後停止</label>
      <label htmlFor="linked-list-target">目標值</label>
      <div className="allocation-range"><input id="linked-list-target" type="range" min="0" max="9" value={config.target} onChange={event => changeConfig({ ...config, target: Number(event.target.value) })} /><output htmlFor="linked-list-target">{config.target}</output></div>
      <button className="functions-restore-button" onClick={() => changeConfig({ ...DEFAULT_LINKED_LIST_CONFIG, stopAtTarget: true })}>載入首次找到 4 的練習</button>
    </details>
    <p>目前：{config.stopAtTarget ? `第一次遇到 ${config.target} 後停止走訪` : '走訪到 NULL 為止'}。</p>
  </div>
  const summary = simulation.frames.find(item => item.phase === 'summary')
  const predictionResult = frame.revealed && submitted && summary
    ? `你預測 ${submitted.join('、')}，實際 ${summary.visited}、${summary.sum}。${submitted[0] === summary.visited && submitted[1] === summary.sum ? '預測正確！' : '從 head 沿 next 追蹤，留意前端串接與停止條件。'}` : null
  const hasCheckpoint = simulation.frames.some(item => item.index > frame.index && isCheckpoint(item))
  const stopped = simulation.frames.some(item => item.index <= frame.index && item.phase === 'failed')
  return <div className="allocation-page record-file-page linked-list-page pointers-page functions-page lab-page">
    <section className="pointers-hero functions-hero lab-hero"><div className="page-width">
      <nav className="breadcrumbs" aria-label="麵包屑"><Link to="/">首頁</Link><span>／</span><Link to="/learn">課程地圖</Link><span>／ 單向鏈結串列：節點與走訪</span></nav>
      <div className="functions-hero__layout"><div><span className="section-kicker">MODULE 11 · LESSON 01</span><h1>用 next 串起節點，<br />沿著連結逐節走訪。</h1><p>從獨立配置的節點出發，觀察前端串接、指標移動與完整清理。</p></div>
        <aside className="lesson-status-card" aria-label="本單元學習進度"><strong>{count}<small>/3</small></strong><p>{count === 3 ? '單元完成' : '通過三項核心挑戰完成單元'}</p></aside>
      </div>
    </div></section>
    <section className="pointers-recap page-width"><h2>核心任務：先接回原串列，再更新 head。</h2>
      <p>Node 包含一個 value 與指向下一個節點的 next。空串列的 head 為 NULL；每個節點分別配置，連結關係由 next 保存，不依賴相鄰位址。</p>
      <p>建立時先初始化 value，再設定 node-&gt;next = head，最後 head = node。新節點放在最前面，因此從 head 出發的走訪順序與加入順序相反。</p>
    </section>
    <section className="functions-prediction-section"><div className="page-width functions-prediction-card">
      <div><span className="section-kicker">PREDICT BEFORE RUN</span><h2>會走訪幾個節點，累加多少？</h2><p>依序預測 visited 與 sum。若配置失敗，只能走訪先前成功建立的節點；選做模式則在第一次找到目標後停止。</p></div>
      <form className="functions-prediction-form" onSubmit={predict}><label htmlFor="linked-list-prediction">預測走訪筆數與總和</label>
        <div><input id="linked-list-prediction" value={prediction} onChange={event => setPrediction(event.target.value)} placeholder="兩個整數，以空白或逗號分隔" /><button className="button button-primary" type="submit">提交預測</button></div>
        {error && <p role="alert">{error}</p>}
      </form>{submitted && <p role="status">{predictionResult ?? '預測已記錄，執行到摘要輸出時揭曉。'}</p>}
    </div></section>
    <section className="functions-lab-section"><div className="page-width"><h2>觀察 head、cur 與各節點的 next。</h2>
      <LabShell className="functions-lab-shell pointers-lab-shell" controls={controls} controlsLabel="鏈結串列設定"
        playback={unlocked ? <><PlaybackControls controlName="鏈結串列執行" playing={player.playing} atStart={player.atStart} atEnd={player.atEnd} speed={speed} onPlay={player.play} onPause={player.pause} onNext={player.next} onReset={player.reset} onReplay={player.replay} onSpeedChange={setSpeed} />
          <button className="button button-secondary score-next-record" type="button" disabled={player.atEnd} onClick={() => player.jumpToNext(isCheckpoint)}>{hasCheckpoint ? '前往下一個階段' : '查看最後結果'}</button></> : <p role="status">提交預測後可播放、單步執行或跳到下一個階段。</p>}
        footer={<div className="functions-trace-footer"><strong>STEP {player.frameIndex + 1} / {simulation.frames.length}</strong><p>{frame.explanation}</p></div>}>
        <SourceCodePanel lines={sourceLines} activeLine={frame.activeLine} activePart={frame.activePart} followActiveLine />
        <section className="allocation-execution lab-panel" aria-label="鏈結串列追蹤" data-phase={frame.phase}>
          <h3>指標與統計</h3>
          <dl className="allocation-variables">
            <div><dt>head：串列起點</dt><dd aria-label="head 指標">{frame.head}</dd></div>
            <div><dt>cur：走訪指標</dt><dd aria-label="cur 指標">{frame.cur}</dd></div>
            <div><dt>node：本輪新節點</dt><dd aria-label="node 指標">{frame.node}</dd></div>
            <div><dt>next：清理暫存</dt><dd aria-label="清理暫存 next">{frame.next}</dd></div>
            <div><dt>visited</dt><dd aria-label="走訪筆數">{frame.visited ?? '—'}</dd></div>
            <div><dt>sum</dt><dd aria-label="走訪總和">{frame.sum ?? '—'}</dd></div>
            <div><dt>配置嘗試</dt><dd aria-label="配置嘗試次數">{frame.attempts}</dd></div>
            <div><dt>已釋放節點</dt><dd aria-label="已釋放節點數">{frame.releases}</dd></div>
          </dl>
          <h3>節點與連結</h3><p>卡片依建立順序排列，走訪則依 next 前進。B1、B2 等是教學標記，與實際位址無關。已釋放卡片僅保留生命週期紀錄，不能再存取成員。</p>
          <ol className="linked-list-nodes" aria-label="配置節點">
            {frame.nodes.map(node => <li key={node.id} aria-label={`節點 ${node.id}，${node.status === 'live' ? '使用中' : '已釋放'}`} className={node.status === 'freed' ? 'is-freed' : frame.cur === node.id ? 'is-current' : frame.node === node.id ? 'is-new' : undefined}>
              <h4>{node.id}</h4><dl>
                <dt>value</dt><dd aria-label={`節點 ${node.id} 的 value`}>{node.status === 'freed' ? '不可存取' : node.value ?? '未初始化'}</dd>
                <dt>next →</dt><dd aria-label={`節點 ${node.id} 的 next`}>{node.status === 'freed' ? '不可存取' : node.next}</dd>
              </dl><p>{node.status === 'freed' ? '已釋放' : [frame.head === node.id ? 'head 所指' : '', frame.cur === node.id ? 'cur 所指' : '', frame.node === node.id ? 'node 所指' : ''].filter(Boolean).join('、') || '串列中的節點'}</p>
            </li>)}
          </ol>
          {frame.nodes.length === 0 && <p>目前沒有成功配置的節點。</p>}
          {stopped && <p role="status">本次配置失敗，建立提早停止；走訪與清理仍會處理先前成功建立的串列。</p>}
          <div className="allocation-console"><h3>主控台</h3><pre aria-label="鏈結串列輸出">{frame.output || '尚無輸出'}</pre></div>
          <p aria-label="程式回傳值">程式回傳值：{frame.exitCode ?? '—'}</p>
        </section>
      </LabShell><p className="sr-only" aria-live="polite" aria-atomic="true">{unlocked ? frame.explanation : ''}</p>
    </div></section>
    <section className="pointers-challenges page-width"><h2>三個核心挑戰，確認串接、走訪與安全清理。</h2>
      <ChallengePanel challenges={LINKED_LIST_CHALLENGES.map(item => ({ id: item.id, label: item.title, completed: lesson.completedChallengeIds.includes(item.id) }))} activeId={activeId} onSelect={setActiveId} label="鏈結串列核心挑戰">
        {item => <div className="pointers-challenge-content"><h3>{item.label}</h3><p>{LINKED_LIST_CHALLENGES.find(challenge => challenge.id === item.id)?.question}</p>
          <form onSubmit={event => { event.preventDefault(); const result = evaluateLinkedListChallenge(item.id, answers[item.id] ?? ''); setFeedback(current => ({ ...current, [item.id]: result })); if (result.solved) markChallengeCompleted(LESSON_ID, item.id) }}>
            <label htmlFor={`linked-list-answer-${item.id}`}>你的答案（多個整數以空白或逗號分隔）</label><input id={`linked-list-answer-${item.id}`} value={answers[item.id] ?? ''} onChange={event => setAnswers(current => ({ ...current, [item.id]: event.target.value }))} />
            <button className="button button-primary" type="submit">檢查答案</button>
          </form>{feedback[item.id] && <p role="status">{feedback[item.id]?.message}</p>}
        </div>}
      </ChallengePanel>
    </section>
    <section className="pointers-recap page-width"><h2>走訪借用 cur，清理推進 head。</h2>
      <p>走訪不改動 head，因此提早停止後仍能從串列起點釋放全部節點。清理時先保存 head-&gt;next，再 free(head)，最後把 head 直接改寫為 next；原節點與原指標值都不再讀取。</p>
      <p>來源的 new_node 以教學輔助函式注入失敗，其餘配置在模擬中採用成功路徑。實際 C 執行時，每次 malloc 仍可能失敗。配置失敗後保留舊串列，並確保所有成功配置的節點都被釋放。</p>
      {count === 3 && <p role="status">你已完成單向鏈結串列的節點與走訪。</p>}
      <div><Link className="button button-secondary" to="/learn/projects/sorted-records">上一課：動態清單排序與區間查詢</Link><Link className="button button-primary" to="/learn/linked-lists/tail-insert">下一課：鏈結串列的尾端插入</Link></div>
    </section>
  </div>
}
