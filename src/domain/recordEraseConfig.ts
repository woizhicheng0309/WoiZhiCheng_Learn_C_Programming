export const RECORD_ERASE_ROWS = [
  { id: 101, score: 75 }, { id: 205, score: 90 }, { id: 330, score: 0 },
  { id: 444, score: 88 }, { id: 509, score: 100 }, { id: 610, score: 60 },
] as const
export const RECORD_ERASE_OUTCOMES = {
  success: '配置都成功', 'initial-failure': '初始配置失敗', 'shrink-failure': '縮小配置失敗',
} as const
export interface RecordEraseConfig {
  count: number
  eraseIndex: number
  capacity: 6 | 8
  compact: boolean
  outcome: keyof typeof RECORD_ERASE_OUTCOMES
}
export const DEFAULT_RECORD_ERASE_CONFIG: Readonly<RecordEraseConfig> = { count: 6, eraseIndex: 2, capacity: 8, compact: true, outcome: 'success' }
export function validateRecordEraseConfig(config: RecordEraseConfig): string[] {
  const issues: string[] = []
  if (!Number.isInteger(config.count) || config.count < 0 || config.count > 6) issues.push('有效筆數須為 0 到 6 的整數。')
  if (!Number.isInteger(config.eraseIndex) || config.eraseIndex < 0 || config.eraseIndex > 6) issues.push('刪除索引須為 0 到 6 的整數。')
  if (config.capacity !== 6 && config.capacity !== 8) issues.push('初始容量須為 6 或 8 格。')
  if (typeof config.compact !== 'boolean') issues.push('請選擇是否壓縮容量。')
  if (typeof config.outcome !== 'string' || !Object.hasOwn(RECORD_ERASE_OUTCOMES, config.outcome)) issues.push('請選擇配置結果。')
  return issues
}
