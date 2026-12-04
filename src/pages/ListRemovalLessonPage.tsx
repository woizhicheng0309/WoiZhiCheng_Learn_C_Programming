import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ChallengePanel, LabShell, PlaybackControls, SourceCodePanel } from '../components/lab'
import { LIST_REMOVAL_CHALLENGES, evaluateListRemovalChallenge, type ListRemovalChallengeId } from '../data/listRemovalChallenges'
import {
  DEFAULT_LIST_REMOVAL_CONFIG, LIST_REMOVAL_SAMPLES, simulateListRemoval, validateListRemovalConfig,
  type ListRemovalConfig, type ListRemovalFrame,
} from '../domain/listRemoval'
import { useLearningProgress } from '../hooks/useLearningProgress'
import { useTracePlayer, type PlaybackSpeed } from '../hooks/useTracePlayer'

const LESSON_ID = 'linked-lists-removal' as const
const isCheckpoint = (frame: ListRemovalFrame) => ['appended', 'build-failed', 'built', 'deleted', 'returned', 'summary', 'cleanup-advance'].includes(frame.phase)
function readConfig(value: unknown): ListRemovalConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { ...DEFAULT_LIST_REMOVAL_CONFIG }
  const { sample, count, failAt, target, removeAll } = value as ListRemovalConfig
  const config = { sample, count, failAt, target, removeAll }
  return validateListRemovalConfig(config).length ? { ...DEFAULT_LIST_REMOVAL_CONFIG } : config
}

export function ListRemovalLessonPage() {
  const { progress, getLessonProgress, visitLesson, rememberLessonState, markGuidedRunCompleted, markChallengeCompleted } = useLearningProgress()
  const lesson = getLessonProgress(LESSON_ID)
  const [config, setConfig] = useState(() => readConfig(lesson.savedState))
  const [speed, setSpeed] = useState<PlaybackSpeed>(1)
  const [unlocked, setUnlocked] = useState(lesson.guidedRunCompleted)
  const [prediction, setPrediction] = useState('')
  const [submitted, setSubmitted] = useState<readonly number[] | null>(null)
  const [error, setError] = useState('')
  const [activeId, setActiveId] = useState<ListRemovalChallengeId>(LIST_REMOVAL_CHALLENGES[0].id)
  const [answers, setAnswers] = useState<Partial<Record<ListRemovalChallengeId, string>>>({})
  const [feedback, setFeedback] = useState<Partial<Record<ListRemovalChallengeId, { solved: boolean; message: string }>>>({})
  const savedKey = JSON.stringify(readConfig(progress.lessons[LESSON_ID]?.savedState))
  const hasLesson = progress.lessons[LESSON_ID] !== undefined
  const sync = useRef({ savedKey, hasLesson, guided: lesson.guidedRunCompleted, visited: progress.lastVisitedLessonId })
  const resetting = useRef(false)
  const simulation = useMemo(() => simulateListRemoval(config), [config])
  const sourceLines = useMemo(() => simulation.source.lines.map(({ lineNumber, code }) => ({
    lineNumber, parts: [{ id: `line-${lineNumber}`, text: code || ' ' }],
  })), [simulation.source])
  const player = useTracePlayer({ frames: simulation.frames, speed })
  const resetPlayer = player.reset
  const frame = player.frame ?? simulation.frames[0]
  const count = LIST_REMOVAL_CHALLENGES.filter(item => lesson.completedChallengeIds.includes(item.id)).length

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
        setActiveId(LIST_REMOVAL_CHALLENGES[0].id)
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

  function changeConfig(next: ListRemovalConfig) {
    if (validateListRemovalConfig(next).length) return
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
    if (tokens.length !== 2 || !tokens.every(token => /^[0-5]$/.test(token))) {
      setError('請依序輸入刪除筆數與剩餘筆數，使用 0 到 5 的整數。')
      return
    }
    setSubmitted(tokens.map(Number)); setError(''); setUnlocked(true); player.reset(); visitLesson(LESSON_ID)
  }
  const controls = <div className="pointers-controls allocation-controls">
    <h2>建立與刪除設定</h2>
    <label htmlFor="list-removal-sample">節點資料</label>
    <select id="list-removal-sample" value={config.sample} onChange={event => changeConfig({ ...config, sample: event.target.value as ListRemovalConfig['sample'] })}>
      {Object.entries(LIST_REMOVAL_SAMPLES).map(([id, sample]) => <option key={id} value={id}>{sample.label}</option>)}
    </select>
    <p>依序加入：{LIST_REMOVAL_SAMPLES[config.sample].values.slice(0, config.count).join(' → ') || '沒有資料'}。</p>
    {([['count', '加入節點數', 5], ['target', '刪除目標值', 9]] as const).map(([field, label, max]) => <div key={field}>
      <label htmlFor={`list-removal-${field}`}>{label}</label>
      <div className="allocation-range"><input id={`list-removal-${field}`} type="range" min="0" max={max} value={config[field]} onChange={event => changeConfig({ ...config, [field]: Number(event.target.value) })} /><output htmlFor={`list-removal-${field}`}>{config[field]}</output></div>
    </div>)}
    <label htmlFor="list-removal-failure">建立時注入配置失敗</label>
    <select id="list-removal-failure" value={config.failAt} onChange={event => changeConfig({ ...config, failAt: Number(event.target.value) })}>
      <option value="0">不注入失敗</option>{[1, 2, 3, 4, 5].map(value => <option key={value} value={value}>第 {value} 次配置失敗</option>)}
    </select>
    <p>建立沿用上一課的尾端插入，這裡把完整呼叫視為一步。刪除函式則逐行展開；建立失敗時，仍處理先前成功建立的串列。</p>
    <button className="functions-restore-button" onClick={() => changeConfig({ ...DEFAULT_LIST_REMOVAL_CONFIG })}>恢復預設值</button>
    <details><summary>選做：刪除所有相同值</summary>
      <p>連續命中時，cur 改為 next，prev 保持在前一個保留節點。比較連續首節點與連續尾節點的更新；若全部刪除，head 與 tail 都應為 NULL。</p>
      <label><input type="checkbox" checked={config.removeAll} onChange={event => changeConfig({ ...config, removeAll: event.target.checked })} />刪除全部相同值</label>
      <button className="functions-restore-button" onClick={() => changeConfig({ ...DEFAULT_LIST_REMOVAL_CONFIG, sample: 'runs', removeAll: true })}>載入連續命中練習</button>
      <button className="functions-restore-button" onClick={() => changeConfig({ ...DEFAULT_LIST_REMOVAL_CONFIG, sample: 'zeros', target: 0, removeAll: true })}>載入全部刪除練習</button>
    </details>
    <p>目前：{config.removeAll ? `刪除所有 ${config.target}` : `只刪除第一個 ${config.target}`}。</p>
  </div>
  const summary = simulation.frames.find(item => item.phase === 'summary')
  const predictionResult = frame.revealed && submitted && summary
    ? `你預測 ${submitted.join('、')}，實際 ${summary.removed}、${summary.remaining}。${submitted[0] === summary.removed && submitted[1] === summary.remaining ? '預測正確！' : '確認成功建立的筆數、匹配方式，以及每次接回的連結。'}` : null
  const hasCheckpoint = simulation.frames.some(item => item.index > frame.index && isCheckpoint(item))
  const stopped = simulation.frames.some(item => item.index <= frame.index && item.phase === 'build-failed')
  const scopeLabel = { main: 'main', remove: 'remove_value', walk: 'main 走訪', cleanup: 'main 清理' }[frame.context]
  return <div className="allocation-page record-file-page linked-list-page list-removal-page pointers-page functions-page lab-page">
    <section className="pointers-hero functions-hero lab-hero"><div className="page-width">
      <nav className="breadcrumbs" aria-label="麵包屑"><Link to="/">首頁</Link><span>／</span><Link to="/learn">課程地圖</Link><span>／ 鏈結串列的節點刪除</span></nav>
      <div className="functions-hero__layout"><div><span className="section-kicker">MODULE 11 · LESSON 03</span><h1>先接回連結，<br />再釋放要刪除的節點。</h1><p>追蹤 prev、cur 與 next，處理首節點、尾節點及唯一節點的更新。</p></div>
        <aside className="lesson-status-card" aria-label="本單元學習進度"><strong>{count}<small>/3</small></strong><p>{count === 3 ? '單元完成' : '通過三項核心挑戰完成單元'}</p></aside>
      </div>
    </div></section>
    <section className="pointers-recap page-width"><h2>核心任務：保存 next、改寫連結、更新 tail，再 free。</h2>
      <p>prev 指向 cur 前面最近的保留節點。命中目標時，先保存 cur-&gt;next；prev 為 NULL 就改寫 head，否則改寫 prev-&gt;next，讓串列略過 cur。</p>
      <p>若 cur 是尾節點，在釋放之前把 tail 改為 prev。唯一節點被刪除時，next 與 prev 都是 NULL，head、tail 也都歸為 NULL。找不到目標時回傳 0，串列保持原狀。</p>
    </section>
    <section className="functions-prediction-section"><div className="page-width functions-prediction-card">
      <div><span className="section-kicker">PREDICT BEFORE RUN</span><h2>會刪除幾筆，保留幾筆？</h2><p>核心模式只刪第一個目標，選做模式刪除全部相同值。若建立提早停止，先確認實際成功建立的節點。</p></div>
      <form className="functions-prediction-form" onSubmit={predict}><label htmlFor="list-removal-prediction">預測刪除筆數與剩餘筆數</label>
        <div><input id="list-removal-prediction" value={prediction} onChange={event => setPrediction(event.target.value)} placeholder="兩個整數，以空白或逗號分隔" /><button className="button button-primary" type="submit">提交預測</button></div>
        {error && <p role="alert">{error}</p>}
      </form>{submitted && <p role="status">{predictionResult ?? '預測已記錄，執行到剩餘筆數摘要時揭曉。'}</p>}
    </div></section>
    <section className="functions-lab-section"><div className="page-width"><h2>觀察連結改寫與每個節點的生命週期。</h2>
      <LabShell className="functions-lab-shell pointers-lab-shell" controls={controls} controlsLabel="節點刪除設定"
        playback={unlocked ? <><PlaybackControls controlName="節點刪除執行" playing={player.playing} atStart={player.atStart} atEnd={player.atEnd} speed={speed} onPlay={player.play} onPause={player.pause} onNext={player.next} onReset={player.reset} onReplay={player.replay} onSpeedChange={setSpeed} />
          <button className="button button-secondary score-next-record" type="button" disabled={player.atEnd} onClick={() => player.jumpToNext(isCheckpoint)}>{hasCheckpoint ? '前往下一個階段' : '查看最後結果'}</button></> : <p role="status">提交預測後可播放、單步執行或跳到下一個階段。</p>}
        footer={<div className="functions-trace-footer"><strong>STEP {player.frameIndex + 1} / {simulation.frames.length}</strong><p>{frame.explanation}</p></div>}>
        <SourceCodePanel lines={sourceLines} activeLine={frame.activeLine} activePart={frame.activePart} followActiveLine />
        <section className="allocation-execution lab-panel" aria-label="節點刪除追蹤" data-phase={frame.phase}>
          <h3>指標與刪除狀態</h3><p aria-label="目前執行範圍">目前範圍：{scopeLabel}</p>
          <dl className="allocation-variables">
            <div><dt>main.head</dt><dd aria-label="head 指標">{frame.head}</dd></div>
            <div><dt>main.tail</dt><dd aria-label="tail 指標">{frame.tail}</dd></div>
            <div><dt>head 參數保存的位址</dt><dd>{frame.headRef}</dd></div>
            <div><dt>tail 參數保存的位址</dt><dd>{frame.tailRef}</dd></div>
            <div><dt>prev：前一個保留節點</dt><dd aria-label="prev 指標">{frame.prev}</dd></div>
            <div><dt>cur：目前範圍的指標</dt><dd aria-label="cur 指標">{frame.cur}</dd></div>
            <div><dt>next：釋放前暫存</dt><dd aria-label="暫存 next">{frame.next}</dd></div>
            <div><dt>removed：刪除筆數</dt><dd aria-label="刪除筆數">{frame.removed ?? '—'}</dd></div>
            <div><dt>remaining：剩餘筆數</dt><dd aria-label="剩餘筆數">{frame.remaining ?? '—'}</dd></div>
            <div><dt>配置嘗試</dt><dd aria-label="配置嘗試次數">{frame.attempts}</dd></div>
            <div><dt>刪除時釋放</dt><dd aria-label="刪除釋放節點數">{frame.deleteReleases}</dd></div>
            <div><dt>最後清理時釋放</dt><dd aria-label="清理釋放節點數">{frame.cleanupReleases}</dd></div>
          </dl>
          <h3>節點與連結</h3><ol className="linked-list-nodes" aria-label="配置節點">
            {frame.nodes.map(node => <li key={node.id} aria-label={`節點 ${node.id}，${node.status === 'live' ? '使用中' : '已釋放'}`} className={node.status === 'freed' ? 'is-freed' : frame.cur === node.id || frame.prev === node.id ? 'is-current' : undefined}>
              <h4>{node.id}</h4><dl><dt>value</dt><dd aria-label={`節點 ${node.id} 的 value`}>{node.status === 'freed' ? '不可存取' : node.value ?? '未初始化'}</dd>
                <dt>next →</dt><dd aria-label={`節點 ${node.id} 的 next`}>{node.status === 'freed' ? '不可存取' : node.next}</dd></dl>
              <p>{node.status === 'freed' ? '已釋放' : [frame.head === node.id ? 'head 所指' : '', frame.tail === node.id ? 'tail 所指' : '', frame.prev === node.id ? 'prev 所指' : '', frame.cur === node.id ? 'cur 所指' : '', frame.next === node.id ? 'next 所指' : ''].filter(Boolean).join('、') || '串列中的節點'}</p>
            </li>)}
          </ol>
          {frame.nodes.length === 0 && <p>目前沒有成功配置的節點。</p>}
          <p>B 編號是教學標記，與實際位址無關。已釋放卡片保留生命週期紀錄，成員不可再存取。刪除時 cur 暫時失效，程式只直接改寫為已保存的 next。</p>
          {stopped && <p role="status">建立時配置失敗，僅針對先前成功建立的串列刪除與清理。</p>}
          <div className="allocation-console"><h3>主控台</h3><pre aria-label="節點刪除輸出">{frame.output || '尚無輸出'}</pre></div>
          <p aria-label="程式回傳值">程式回傳值：{frame.exitCode ?? '—'}</p>
        </section>
      </LabShell><p className="sr-only" aria-live="polite" aria-atomic="true">{unlocked ? frame.explanation : ''}</p>
    </div></section>
    <section className="pointers-challenges page-width"><h2>三個核心挑戰，確認首尾更新與釋放順序。</h2>
      <ChallengePanel challenges={LIST_REMOVAL_CHALLENGES.map(item => ({ id: item.id, label: item.title, completed: lesson.completedChallengeIds.includes(item.id) }))} activeId={activeId} onSelect={setActiveId} label="節點刪除核心挑戰">
        {item => <div className="pointers-challenge-content"><h3>{item.label}</h3><p>{LIST_REMOVAL_CHALLENGES.find(challenge => challenge.id === item.id)?.question}</p>
          <form onSubmit={event => { event.preventDefault(); const result = evaluateListRemovalChallenge(item.id, answers[item.id] ?? ''); setFeedback(current => ({ ...current, [item.id]: result })); if (result.solved) markChallengeCompleted(LESSON_ID, item.id) }}>
            <label htmlFor={`list-removal-answer-${item.id}`}>你的答案（多個整數以空白或逗號分隔）</label><input id={`list-removal-answer-${item.id}`} value={answers[item.id] ?? ''} onChange={event => setAnswers(current => ({ ...current, [item.id]: event.target.value }))} />
            <button className="button button-primary" type="submit">檢查答案</button>
          </form>{feedback[item.id] && <p role="status">{feedback[item.id]?.message}</p>}
        </div>}
      </ChallengePanel>
    </section>
    <section className="pointers-recap page-width"><h2>刪除後的連結只指向仍可使用的節點。</h2>
      <p>刪除首節點時改寫 head，刪除尾節點時改寫 tail；唯一節點刪除後兩者都為 NULL。已刪除節點不再參與後續走訪，也不會在最後清理時再次釋放。</p>
      <p>建構階段沿用上一課的配置失敗處理。教學輔助函式可注入失敗，其餘配置在模擬中採用成功路徑；實際 C 執行時 malloc 仍可能失敗。所有成功配置的節點最終都會在刪除或清理階段被釋放。</p>
      {count === 3 && <p role="status">你已完成鏈結串列的節點刪除。</p>}
      <div><Link className="button button-secondary" to="/learn/linked-lists/tail-insert">上一課：鏈結串列的尾端插入</Link><Link className="button button-primary" to="/learn/linked-lists/reverse">下一課：鏈結串列的原地反轉</Link></div>
    </section>
  </div>
}
