import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ChallengePanel, LabShell, PlaybackControls, SourceCodePanel } from '../components/lab'
import { SORTED_RECORDS_CHALLENGES, evaluateSortedRecordsChallenge, type SortedRecordsChallengeId } from '../data/sortedRecordsChallenges'
import {
  DEFAULT_SORTED_RECORDS_CONFIG, SORTED_RECORD_SAMPLES, simulateSortedRecords, validateSortedRecordsConfig,
  type SortedRecordsConfig, type SortedRecordsFrame,
} from '../domain/sortedRecords'
import { useLearningProgress } from '../hooks/useLearningProgress'
import { useTracePlayer, type PlaybackSpeed } from '../hooks/useTracePlayer'

const LESSON_ID = 'projects-sorted-records' as const
const isCheckpoint = (frame: SortedRecordsFrame) => ['inserted', 'failed', 'ready', 'summary', 'reset'].includes(frame.phase)
function readConfig(value: unknown): SortedRecordsConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { ...DEFAULT_SORTED_RECORDS_CONFIG }
  const { sample, count, failAt, low, high } = value as SortedRecordsConfig
  const config = { sample, count, failAt, low, high }
  return validateSortedRecordsConfig(config).length ? { ...DEFAULT_SORTED_RECORDS_CONFIG } : config
}

export function SortedRecordsProjectPage() {
  const { progress, getLessonProgress, visitLesson, rememberLessonState, markGuidedRunCompleted, markChallengeCompleted } = useLearningProgress()
  const lesson = getLessonProgress(LESSON_ID)
  const [config, setConfig] = useState(() => readConfig(lesson.savedState))
  const [speed, setSpeed] = useState<PlaybackSpeed>(1)
  const [unlocked, setUnlocked] = useState(lesson.guidedRunCompleted)
  const [prediction, setPrediction] = useState('')
  const [submitted, setSubmitted] = useState<readonly number[] | null>(null)
  const [error, setError] = useState('')
  const [activeId, setActiveId] = useState<SortedRecordsChallengeId>(SORTED_RECORDS_CHALLENGES[0].id)
  const [answers, setAnswers] = useState<Partial<Record<SortedRecordsChallengeId, string>>>({})
  const [feedback, setFeedback] = useState<Partial<Record<SortedRecordsChallengeId, { solved: boolean; message: string }>>>({})
  const savedKey = JSON.stringify(readConfig(progress.lessons[LESSON_ID]?.savedState))
  const hasLesson = progress.lessons[LESSON_ID] !== undefined
  const sync = useRef({ savedKey, hasLesson, guided: lesson.guidedRunCompleted, visited: progress.lastVisitedLessonId })
  const resetting = useRef(false)
  const simulation = useMemo(() => simulateSortedRecords(config), [config])
  const sourceLines = useMemo(() => simulation.source.lines.map(({ lineNumber, code }) => ({
    lineNumber, parts: [{ id: `line-${lineNumber}`, text: code || ' ' }],
  })), [simulation.source])
  const player = useTracePlayer({ frames: simulation.frames, speed })
  const resetPlayer = player.reset
  const frame = player.frame ?? simulation.frames[0]
  const count = SORTED_RECORDS_CHALLENGES.filter(item => lesson.completedChallengeIds.includes(item.id)).length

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
        setActiveId(SORTED_RECORDS_CHALLENGES[0].id)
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

  function changeConfig(next: SortedRecordsConfig) {
    if (validateSortedRecordsConfig(next).length) return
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
    if (tokens.length !== 2 || !tokens.every(token => /^[0-6]$/.test(token)) || Number(tokens[0]) > Number(tokens[1])) {
      setError('請依序輸入 begin 與 end，使用 0 到 6 的整數，且 begin 不超過 end。')
      return
    }
    setSubmitted(tokens.map(Number)); setError(''); setUnlocked(true); player.reset(); visitLesson(LESSON_ID)
  }
  const controls = <div className="pointers-controls allocation-controls">
    <h2>有序插入與查詢設定</h2>
    <label htmlFor="sorted-records-sample">紀錄資料</label>
    <select id="sorted-records-sample" value={config.sample} onChange={event => changeConfig({ ...config, sample: event.target.value as SortedRecordsConfig['sample'] })}>
      {Object.entries(SORTED_RECORD_SAMPLES).map(([id, sample]) => <option key={id} value={id}>{sample.label}</option>)}
    </select>
    {([['count', '加入筆數', 0, 6], ['low', '分數下界（包含）', 0, config.high], ['high', '分數上界（包含）', config.low, 100]] as const).map(([field, label, min, max]) => <div key={field}>
      <label htmlFor={`sorted-records-${field}`}>{label}</label>
      <div className="allocation-range"><input id={`sorted-records-${field}`} type="range" min={min} max={max} value={config[field]} onChange={event => changeConfig({ ...config, [field]: Number(event.target.value) })} /><output htmlFor={`sorted-records-${field}`}>{config[field]}</output></div>
    </div>)}
    <label htmlFor="sorted-records-failure">注入配置失敗</label>
    <select id="sorted-records-failure" value={config.failAt} onChange={event => changeConfig({ ...config, failAt: Number(event.target.value) })}>
      <option value="0">不注入失敗</option>{[1, 2, 3].map(value => <option key={value} value={value}>第 {value} 次配置失敗</option>)}
    </select>
    <p>容量由 2 格起始並加倍。只有容量已滿、需要新空間時才算一次配置；設定的失敗次數未到達時，資料仍可全部加入。</p>
    <button className="functions-restore-button" onClick={() => changeConfig({ ...DEFAULT_SORTED_RECORDS_CONFIG })}>恢復預設值</button>
    <details><summary>選做：失敗後仍能查詢什麼？</summary>
      <p>先預測第五筆加入前擴充失敗後，80 分的紀錄還有幾筆。再改成全部同分、查詢 76～100 分，確認空結果是否會讀取多餘容量。</p>
      <button className="functions-restore-button" onClick={() => changeConfig({ sample: 'mixed', count: 6, failAt: 3, low: 80, high: 80 })}>載入部分查詢練習</button>
      <button className="functions-restore-button" onClick={() => changeConfig({ sample: 'equal', count: 6, failAt: 0, low: 76, high: 100 })}>載入同分空結果練習</button>
    </details>
  </div>
  const summary = simulation.frames.find(item => item.phase === 'summary')
  const predictionResult = frame.revealed && submitted && summary
    ? `你預測 ${submitted.join('、')}，實際 ${summary.begin}、${summary.end}。${submitted[0] === summary.begin && submitted[1] === summary.end ? '預測正確！' : '比較成功加入的筆數，以及上下界對同分的處理。'}` : null
  const hasCheckpoint = simulation.frames.some(item => item.index > frame.index && isCheckpoint(item))
  const stopped = simulation.frames.some(item => item.index <= frame.index && item.phase === 'failed')
  const query = frame.phase === 'done' && summary ? summary : frame
  const isMatch = (index: number) => frame.begin !== null && frame.end !== null && index >= frame.begin && index < frame.end
  const searchName = frame.search ? { insert: '插入上界：第一筆大於新分數', lower: '查詢下界：第一筆至少達到 low', upper: '查詢上界：第一筆超過 high' }[frame.search.kind] : '尚未進入或已完成'
  return <div className="allocation-page record-file-page sorted-records-page pointers-page functions-page lab-page">
    <section className="pointers-hero functions-hero lab-hero"><div className="page-width">
      <nav className="breadcrumbs" aria-label="麵包屑"><Link to="/">首頁</Link><span>／</span><Link to="/learn">課程地圖</Link><span>／ 動態清單排序與區間查詢</span></nav>
      <div className="functions-hero__layout"><div><span className="section-kicker">MODULE 10 · LESSON 05</span><h1>每筆插入都維持有序，<br />再查出分數區間。</h1><p>把容量擴充、穩定插入與二分邊界串成完整流程，查詢成功接收的每一筆資料。</p></div>
        <aside className="lesson-status-card" aria-label="本單元學習進度"><strong>{count}<small>/3</small></strong><p>{count === 3 ? '單元完成' : '通過三項核心挑戰完成單元'}</p></aside>
      </div>
    </div></section>
    <section className="pointers-recap page-width"><h2>核心任務：先取得空間，找上界，整筆右移後插入。</h2>
      <p>範例直接使用已驗證的紀錄。每次插入前，有效區段 [0, used) 都已按分數遞增排列。用第一筆 score 大於新分數的位置作為 pos，讓新紀錄排在既有同分紀錄之後。</p>
      <p>先確認容量足夠，再將右側紀錄整筆向右移，放入完整 Record，最後增加 used。查詢下界與上界時都傳入 used；未初始化的多餘容量不參與搜尋。</p>
    </section>
    <section className="functions-prediction-section"><div className="page-width functions-prediction-card">
      <div><span className="section-kicker">PREDICT BEFORE RUN</span><h2>本次查詢的兩個邊界在哪裡？</h2><p>預測 begin 與 end，結果以 [begin, end) 表示。若配置失敗，先確認實際成功加入幾筆。</p></div>
      <form className="functions-prediction-form" onSubmit={predict}><label htmlFor="sorted-records-prediction">預測 begin 與 end</label>
        <div><input id="sorted-records-prediction" value={prediction} onChange={event => setPrediction(event.target.value)} placeholder="兩個整數，以空白或逗號分隔" /><button className="button button-primary" type="submit">提交預測</button></div>
        {error && <p role="alert">{error}</p>}
      </form>{submitted && <p role="status">{predictionResult ?? '預測已記錄，執行到摘要輸出時揭曉。'}</p>}
    </div></section>
    <section className="functions-lab-section"><div className="page-width"><h2>觀察有序插入、容量與搜尋範圍。</h2>
      <LabShell className="functions-lab-shell pointers-lab-shell" controls={controls} controlsLabel="有序清單設定"
        playback={unlocked ? <><PlaybackControls controlName="有序清單執行" playing={player.playing} atStart={player.atStart} atEnd={player.atEnd} speed={speed} onPlay={player.play} onPause={player.pause} onNext={player.next} onReset={player.reset} onReplay={player.replay} onSpeedChange={setSpeed} />
          <button className="button button-secondary score-next-record" type="button" disabled={player.atEnd} onClick={() => player.jumpToNext(isCheckpoint)}>{hasCheckpoint ? '前往下一個階段' : '查看最後結果'}</button></> : <p role="status">提交預測後可播放、單步執行或跳到下一個階段。</p>}
        footer={<div className="functions-trace-footer"><strong>STEP {player.frameIndex + 1} / {simulation.frames.length}</strong><p>{frame.explanation}</p></div>}>
        <SourceCodePanel lines={sourceLines} activeLine={frame.activeLine} activePart={frame.activePart} followActiveLine />
        <section className="allocation-execution lab-panel" aria-label="有序清單追蹤" data-phase={frame.phase}>
          <h3>動態清單快照</h3>
          <dl className="allocation-variables">
            <div><dt>used：有效筆數</dt><dd aria-label="有效筆數">{frame.used ?? '—'}</dd></div>
            <div><dt>capacity：容量</dt><dd aria-label="配置容量">{frame.capacity ?? '—'}</dd></div>
            <div><dt>list.data</dt><dd aria-label="清單指標">{frame.data}</dd></div>
            <div><dt>temp</dt><dd aria-label="暫存指標">{frame.temp}</dd></div>
            <div><dt>輸入索引</dt><dd>{frame.inputIndex ?? '—'}</dd></div>
            <div><dt>待加入的 value</dt><dd aria-label="待加入紀錄">{frame.pending ? `${frame.pending.id},${frame.pending.score}` : '—'}</dd></div>
            <div><dt>插入位置 pos</dt><dd aria-label="插入位置">{frame.pos ?? '—'}</dd></div>
            <div><dt>搬移或輸出索引 i</dt><dd aria-label="目前索引">{frame.cursor ?? '—'}</dd></div>
            <div><dt>配置嘗試次數</dt><dd aria-label="配置嘗試次數">{frame.attempts}</dd></div>
            <div><dt>最後釋放區塊數</dt><dd aria-label="釋放區塊數">{frame.releases}</dd></div>
          </dl>
          <div className="structure-array-table-scroll"><table className="structure-array-table" aria-label="有序紀錄資料表">
            <thead><tr><th scope="col">索引</th><th scope="col">id</th><th scope="col">score</th><th scope="col">狀態</th></tr></thead>
            <tbody>{frame.rows?.map((record, index) => <tr key={index} className={frame.cursor === index || frame.search?.mid === index ? 'is-active' : isMatch(index) ? 'is-written' : undefined}>
              <th scope="row">{index}</th><td>{record?.id ?? '—'}</td><td>{record?.score ?? '—'}</td><td>{frame.hole === index ? '待填位置（追蹤標記）' : !record ? '未初始化，不可讀取' : index >= (frame.used ?? 0) ? '已寫入，尚未增加 used' : isMatch(index) ? '符合查詢範圍' : '有效紀錄'}</td>
            </tr>)}</tbody>
          </table></div>
          {!frame.rows && <p>{frame.phase === 'prepare' ? '尚未建立清單。' : frame.phase === 'done' ? '清單已離開作用域。' : '目前沒有可讀取的配置區塊。'}</p>}
          <p>右移會暫時留下重複內容，待填位置只是追蹤標記。value 另存完整紀錄，插入完成後有效區段再次有序。B 編號代表配置生命週期；成功 realloc 後使用回傳指標，即使位址相同也不讀取舊指標。</p>
          <h3>目前的二分搜尋</h3><p aria-label="搜尋種類">{searchName}</p>
          <dl className="allocation-variables">
            <div><dt>[left, right)</dt><dd aria-label="搜尋候選範圍">{frame.search ? `[${frame.search.left}, ${frame.search.right})` : '—'}</dd></div>
            <div><dt>target</dt><dd>{frame.search?.target ?? '—'}</dd></div>
            <div><dt>mid</dt><dd aria-label="搜尋 mid">{frame.search?.mid ?? '—'}</dd></div>
          </dl>
          <h3>查詢結果</h3><p aria-label="查詢邊界">begin {query.begin ?? '—'}，end {query.end ?? '—'}，筆數 {query.begin !== null && query.end !== null ? query.end - query.begin : '—'}</p>
          {stopped && <p role="status">本次接收因配置失敗而提早停止。查詢及下載只包含先前成功加入、符合分數區間的紀錄。</p>}
          <div className="allocation-console"><h3>主控台</h3><pre aria-label="有序清單輸出">{frame.output || '尚無輸出'}</pre></div>
          <p aria-label="程式回傳值">程式回傳值：{frame.exitCode ?? '—'}</p>
          {frame.phase === 'done' && <a className="button button-secondary" download="sorted-range.txt" href={`data:text/plain;charset=utf-8,${encodeURIComponent(frame.report)}`}>下載本次區間結果</a>}
        </section>
      </LabShell><p className="sr-only" aria-live="polite" aria-atomic="true">{unlocked ? frame.explanation : ''}</p>
    </div></section>
    <section className="pointers-challenges page-width"><h2>三個核心挑戰，確認同分順序與有效搜尋範圍。</h2>
      <ChallengePanel challenges={SORTED_RECORDS_CHALLENGES.map(item => ({ id: item.id, label: item.title, completed: lesson.completedChallengeIds.includes(item.id) }))} activeId={activeId} onSelect={setActiveId} label="有序清單核心挑戰">
        {item => <div className="pointers-challenge-content"><h3>{item.label}</h3><p>{SORTED_RECORDS_CHALLENGES.find(challenge => challenge.id === item.id)?.question}</p>
          <form onSubmit={event => { event.preventDefault(); const result = evaluateSortedRecordsChallenge(item.id, answers[item.id] ?? ''); setFeedback(current => ({ ...current, [item.id]: result })); if (result.solved) markChallengeCompleted(LESSON_ID, item.id) }}>
            <label htmlFor={`sorted-records-answer-${item.id}`}>你的答案（多個整數以空白或逗號分隔）</label><input id={`sorted-records-answer-${item.id}`} value={answers[item.id] ?? ''} onChange={event => setAnswers(current => ({ ...current, [item.id]: event.target.value }))} />
            <button className="button button-primary" type="submit">檢查答案</button>
          </form>{feedback[item.id] && <p role="status">{feedback[item.id]?.message}</p>}
        </div>}
      </ChallengePanel>
    </section>
    <section className="pointers-recap page-width"><h2>搜尋只讀 used，搬移還要檢查 capacity。</h2>
      <p>插入搜尋最多回傳 used；這個位置可用來寫入，因為容量已先確認足夠。查詢邊界也可等於 used，但只有 i &lt; end 時才輸出，因此不會讀取尾端下一格。</p>
      <p>來源程式以教學輔助函式注入配置失敗，其餘配置在模擬中採用成功路徑。實際 C 執行時，每次 realloc 仍可能失敗。程式在加倍與位元組乘法前檢查上限，失敗時保留舊清單並完成部分查詢與清理。</p>
      {count === 3 && <p role="status">你已完成動態清單排序與區間查詢。</p>}
      <div><Link className="button button-secondary" to="/learn/projects/record-erase">上一課：動態清單刪除與壓縮</Link><Link className="button button-primary" to="/learn/linked-lists/traversal">下一課：單向鏈結串列：節點與走訪</Link></div>
    </section>
  </div>
}
