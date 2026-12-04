import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ChallengePanel, LabShell, PlaybackControls, SourceCodePanel } from '../components/lab'
import { RECORD_ERASE_CHALLENGES, evaluateRecordEraseChallenge, type RecordEraseChallengeId } from '../data/recordEraseChallenges'
import {
  DEFAULT_RECORD_ERASE_CONFIG, RECORD_ERASE_OUTCOMES, simulateRecordErase, validateRecordEraseConfig,
  type RecordEraseConfig, type RecordEraseFrame,
} from '../domain/recordErase'
import { useLearningProgress } from '../hooks/useLearningProgress'
import { useTracePlayer, type PlaybackSpeed } from '../hooks/useTracePlayer'

const LESSON_ID = 'projects-record-erase' as const
const isCheckpoint = (frame: RecordEraseFrame) => ['loaded', 'erased', 'compacted', 'skipped', 'summary', 'reset'].includes(frame.phase)
function readConfig(value: unknown): RecordEraseConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { ...DEFAULT_RECORD_ERASE_CONFIG }
  const { count, eraseIndex, capacity, compact, outcome } = value as RecordEraseConfig
  const config = { count, eraseIndex, capacity, compact, outcome }
  return validateRecordEraseConfig(config).length ? { ...DEFAULT_RECORD_ERASE_CONFIG } : config
}

export function RecordEraseProjectPage() {
  const { progress, getLessonProgress, visitLesson, rememberLessonState, markGuidedRunCompleted, markChallengeCompleted } = useLearningProgress()
  const lesson = getLessonProgress(LESSON_ID)
  const [config, setConfig] = useState(() => readConfig(lesson.savedState))
  const [speed, setSpeed] = useState<PlaybackSpeed>(1)
  const [unlocked, setUnlocked] = useState(lesson.guidedRunCompleted)
  const [prediction, setPrediction] = useState('')
  const [submitted, setSubmitted] = useState<readonly number[] | null>(null)
  const [error, setError] = useState('')
  const [activeId, setActiveId] = useState<RecordEraseChallengeId>(RECORD_ERASE_CHALLENGES[0].id)
  const [answers, setAnswers] = useState<Partial<Record<RecordEraseChallengeId, string>>>({})
  const [feedback, setFeedback] = useState<Partial<Record<RecordEraseChallengeId, { solved: boolean; message: string }>>>({})
  const savedKey = JSON.stringify(readConfig(progress.lessons[LESSON_ID]?.savedState))
  const hasLesson = progress.lessons[LESSON_ID] !== undefined
  const sync = useRef({ savedKey, hasLesson, guided: lesson.guidedRunCompleted, visited: progress.lastVisitedLessonId })
  const resetting = useRef(false)
  const simulation = useMemo(() => simulateRecordErase(config), [config])
  const sourceLines = useMemo(() => simulation.source.lines.map(({ lineNumber, code }) => ({
    lineNumber, parts: [{ id: `line-${lineNumber}`, text: code || ' ' }],
  })), [simulation.source])
  const player = useTracePlayer({ frames: simulation.frames, speed })
  const resetPlayer = player.reset
  const frame = player.frame ?? simulation.frames[0]
  const count = RECORD_ERASE_CHALLENGES.filter(item => lesson.completedChallengeIds.includes(item.id)).length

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
        setActiveId(RECORD_ERASE_CHALLENGES[0].id)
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

  function changeConfig(next: RecordEraseConfig) {
    if (validateRecordEraseConfig(next).length) return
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
    if (tokens.length !== 2 || !tokens.every(token => /^[0-8]$/.test(token))) {
      setError('請依序輸入清理前的 used 與 capacity，使用 0 到 8 的整數。')
      return
    }
    setSubmitted(tokens.map(Number)); setError(''); setUnlocked(true); player.reset(); visitLesson(LESSON_ID)
  }
  const controls = <div className="pointers-controls allocation-controls">
    <h2>刪除與壓縮設定</h2>
    {([['count', '初始有效筆數'], ['eraseIndex', '刪除索引（從 0 開始）']] as const).map(([field, label]) => <div key={field}>
      <label htmlFor={`record-erase-${field}`}>{label}</label>
      <div className="allocation-range"><input id={`record-erase-${field}`} type="range" min="0" max="6" value={config[field]} onChange={event => changeConfig({ ...config, [field]: Number(event.target.value) })} /><output htmlFor={`record-erase-${field}`}>{config[field]}</output></div>
    </div>)}
    <label htmlFor="record-erase-outcome">配置結果</label>
    <select id="record-erase-outcome" value={config.outcome} onChange={event => changeConfig({ ...config, outcome: event.target.value as RecordEraseConfig['outcome'] })}>
      {Object.entries(RECORD_ERASE_OUTCOMES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
    </select>
    <p>索引須小於 used 才能刪除。索引無效時，刪除回傳 0；容量壓縮仍依設定獨立執行。</p>
    <button className="functions-restore-button" onClick={() => changeConfig({ ...DEFAULT_RECORD_ERASE_CONFIG })}>恢復預設值</button>
    <details><summary>選做：保留容量或收回空間</summary>
      <p>略過壓縮後，觀察尾端舊值與未初始化空格的差別。再選六格容量、六筆有效紀錄、刪除索引 6，確認不需縮小時是否會呼叫配置器。</p>
      <label htmlFor="record-erase-capacity">初始容量</label><select id="record-erase-capacity" value={config.capacity} onChange={event => changeConfig({ ...config, capacity: Number(event.target.value) as 6 | 8 })}><option value="6">6 格</option><option value="8">8 格</option></select>
      <label><input type="checkbox" checked={config.compact} onChange={event => changeConfig({ ...config, compact: event.target.checked })} />刪除後壓縮容量</label>
    </details>
    <p>初始容量 {config.capacity} 格；{config.compact ? '刪除後嘗試壓縮' : '保留原容量'}。縮小失敗只在實際需要 realloc 時發生。</p>
  </div>
  const summary = simulation.frames.find(item => item.phase === 'summary')
  const predictionResult = frame.revealed && submitted ? summary
    ? `你預測 ${submitted.join('、')}，實際 ${summary.used}、${summary.capacity}。${submitted[0] === summary.used && submitted[1] === summary.capacity ? '預測正確！' : '比較刪除是否成功，以及容量壓縮的獨立結果。'}`
    : '初始配置失敗，沒有建立可使用的清單，因此沒有 used 與 capacity 的輸出摘要。' : null
  const hasCheckpoint = simulation.frames.some(item => item.index > frame.index && isCheckpoint(item))
  const compactLabel = frame.compacted === null ? '—' : frame.compacted === -1 ? '-1（略過）' : frame.compacted === 0 ? '0（失敗）' : '1（成功或無需變更）'
  return <div className="allocation-page record-file-page record-erase-page pointers-page functions-page lab-page">
    <section className="pointers-hero functions-hero lab-hero"><div className="page-width">
      <nav className="breadcrumbs" aria-label="麵包屑"><Link to="/">首頁</Link><span>／</span><Link to="/learn">課程地圖</Link><span>／ 動態清單刪除與壓縮</span></nav>
      <div className="functions-hero__layout"><div><span className="section-kicker">MODULE 10 · LESSON 04</span><h1>刪除一筆紀錄，<br />整理有效範圍與容量。</h1><p>整筆向左搬移，保留其餘紀錄順序，再追蹤縮小容量與清理的獨立結果。</p></div>
        <aside className="lesson-status-card" aria-label="本單元學習進度"><strong>{count}<small>/3</small></strong><p>{count === 3 ? '單元完成' : '通過三項核心挑戰完成單元'}</p></aside>
      </div>
    </div></section>
    <section className="pointers-recap page-width"><h2>核心任務：檢查索引，整筆搬移，最後減少 used。</h2>
      <p>清單載入前幾筆已驗證紀錄後，以從 0 開始的索引刪除一筆。右側紀錄整筆向左搬移，id 與 score 一起移動；搬移完成才減少有效筆數。</p>
      <p>減少 used 不會自動收回配置空間，也不會清空尾端舊值。縮小容量是另一個步驟；它若失敗，原區塊與刪除後的內容仍保留。</p>
    </section>
    <section className="functions-prediction-section"><div className="page-width functions-prediction-card">
      <div><span className="section-kicker">PREDICT BEFORE RUN</span><h2>清理前的筆數與容量是多少？</h2><p>依序預測 used 與 capacity。刪到空清單時直接釋放；初始配置失敗時會提前回傳，沒有清單摘要。</p></div>
      <form className="functions-prediction-form" onSubmit={predict}><label htmlFor="record-erase-prediction">預測 used 與 capacity</label>
        <div><input id="record-erase-prediction" value={prediction} onChange={event => setPrediction(event.target.value)} placeholder="兩個整數，以空白或逗號分隔" /><button className="button button-primary" type="submit">提交預測</button></div>
        {error && <p role="alert">{error}</p>}
      </form>{submitted && <p role="status">{predictionResult ?? '預測已記錄，執行到輸出時揭曉。'}</p>}
    </div></section>
    <section className="functions-lab-section"><div className="page-width"><h2>觀察搬移來源、有效紀錄與配置生命週期。</h2>
      <LabShell className="functions-lab-shell pointers-lab-shell" controls={controls} controlsLabel="紀錄刪除設定"
        playback={unlocked ? <><PlaybackControls controlName="紀錄刪除執行" playing={player.playing} atStart={player.atStart} atEnd={player.atEnd} speed={speed} onPlay={player.play} onPause={player.pause} onNext={player.next} onReset={player.reset} onReplay={player.replay} onSpeedChange={setSpeed} />
          <button className="button button-secondary score-next-record" type="button" disabled={player.atEnd} onClick={() => player.jumpToNext(isCheckpoint)}>{hasCheckpoint ? '前往下一個階段' : '查看最後結果'}</button></> : <p role="status">提交預測後可播放、單步執行或跳到下一個階段。</p>}
        footer={<div className="functions-trace-footer"><strong>STEP {player.frameIndex + 1} / {simulation.frames.length}</strong><p>{frame.explanation}</p></div>}>
        <SourceCodePanel lines={sourceLines} activeLine={frame.activeLine} activePart={frame.activePart} followActiveLine />
        <section className="allocation-execution lab-panel" aria-label="紀錄刪除追蹤" data-phase={frame.phase}>
          <h3>清單快照</h3>
          <dl className="allocation-variables">
            <div><dt>used：有效筆數</dt><dd aria-label="有效筆數">{frame.used ?? '—'}</dd></div>
            <div><dt>capacity：容量</dt><dd aria-label="配置容量">{frame.capacity ?? '—'}</dd></div>
            <div><dt>list.data</dt><dd aria-label="清單指標">{frame.data}</dd></div>
            <div><dt>temp</dt><dd aria-label="暫存指標">{frame.temp}</dd></div>
            <div><dt>目前 i</dt><dd aria-label="目前索引">{frame.cursor ?? '—'}</dd></div>
            <div><dt>搬移來源 i + 1</dt><dd aria-label="搬移來源">{frame.from ?? '—'}</dd></div>
            <div><dt>removed：刪除結果</dt><dd aria-label="刪除結果">{frame.removed ?? '—'}</dd></div>
            <div><dt>compacted：壓縮結果</dt><dd aria-label="壓縮結果">{compactLabel}</dd></div>
            <div><dt>縮小配置嘗試</dt><dd aria-label="縮小配置次數">{frame.resizeCalls}</dd></div>
            <div><dt>明確釋放的區塊數</dt><dd aria-label="釋放區塊數">{frame.releases}</dd></div>
          </dl>
          <div className="structure-array-table-scroll"><table className="structure-array-table" aria-label="刪除紀錄資料表">
            <thead><tr><th scope="col">索引</th><th scope="col">id</th><th scope="col">score</th><th scope="col">狀態</th></tr></thead>
            <tbody>{frame.rows?.map((record, index) => <tr key={index} className={frame.cursor === index || frame.from === index ? 'is-active' : index < (frame.used ?? 0) ? 'is-written' : undefined}>
              <th scope="row">{index}</th><td>{record?.id ?? '—'}</td><td>{record?.score ?? '—'}</td><td>{index < (frame.used ?? 0) ? '有效紀錄' : record ? frame.phase === 'load' && frame.cursor === index ? '已寫入，待增加 used' : '舊值，不在有效範圍' : '未初始化，不可讀取'}</td>
            </tr>)}</tbody>
          </table></div>
          {!frame.rows && <p>{frame.phase === 'prepare' ? '尚未建立清單。' : frame.phase === 'done' ? '清單已離開作用域。' : '目前沒有可讀取的配置區塊。'}</p>}
          <p>搬移會覆寫目的格，來源格仍保留原內容。減少 used 後，只能將 [0, used) 當作清單紀錄；尾端舊值不會再輸出。B1、B2 代表配置生命週期，與實際位址無關。</p>
          <div className="allocation-console"><h3>主控台</h3><pre aria-label="紀錄刪除輸出">{frame.output || '尚無輸出'}</pre></div>
          <p aria-label="程式回傳值">程式回傳值：{frame.exitCode ?? '—'}</p>
        </section>
      </LabShell><p className="sr-only" aria-live="polite" aria-atomic="true">{unlocked ? frame.explanation : ''}</p>
    </div></section>
    <section className="pointers-challenges page-width"><h2>三個核心挑戰，確認搬移、失敗與空清單。</h2>
      <ChallengePanel challenges={RECORD_ERASE_CHALLENGES.map(item => ({ id: item.id, label: item.title, completed: lesson.completedChallengeIds.includes(item.id) }))} activeId={activeId} onSelect={setActiveId} label="紀錄刪除核心挑戰">
        {item => <div className="pointers-challenge-content"><h3>{item.label}</h3><p>{RECORD_ERASE_CHALLENGES.find(challenge => challenge.id === item.id)?.question}</p>
          <form onSubmit={event => { event.preventDefault(); const result = evaluateRecordEraseChallenge(item.id, answers[item.id] ?? ''); setFeedback(current => ({ ...current, [item.id]: result })); if (result.solved) markChallengeCompleted(LESSON_ID, item.id) }}>
            <label htmlFor={`record-erase-answer-${item.id}`}>你的答案（多個整數以空白或逗號分隔）</label><input id={`record-erase-answer-${item.id}`} value={answers[item.id] ?? ''} onChange={event => setAnswers(current => ({ ...current, [item.id]: event.target.value }))} />
            <button className="button button-primary" type="submit">檢查答案</button>
          </form>{feedback[item.id] && <p role="status">{feedback[item.id]?.message}</p>}
        </div>}
      </ChallengePanel>
    </section>
    <section className="pointers-recap page-width"><h2>刪除改變內容，壓縮改變容量。</h2>
      <p>空清單直接 free 並改寫為 NULL，避免零大小的 realloc。非空清單縮小成功後，先採用回傳指標，再更新容量；縮小失敗時，原區塊稍後仍需釋放。</p>
      <p>來源程式中的失敗注入僅供教學。模擬在其餘配置採用成功路徑；實際執行 C 時，malloc 與 realloc 仍可能因環境資源不足而失敗。初始配置前已檢查位元組數上限，縮小目標不超過原有容量。</p>
      {count === 3 && <p role="status">你已完成動態清單刪除與壓縮。</p>}
      <div><Link className="button button-secondary" to="/learn/projects/dynamic-records">上一課：動態容量紀錄管理</Link><Link className="button button-primary" to="/learn/projects/sorted-records">下一課：動態清單排序與區間查詢</Link></div>
    </section>
  </div>
}
