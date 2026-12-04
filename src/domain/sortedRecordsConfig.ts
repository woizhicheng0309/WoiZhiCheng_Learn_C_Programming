import { SCORE_RANGE_SAMPLES } from './scoreRangeConfig'
export const SORTED_RECORD_SAMPLES = SCORE_RANGE_SAMPLES
export interface SortedRecordsConfig {
  sample: keyof typeof SORTED_RECORD_SAMPLES
  count: number
  failAt: number
  low: number
  high: number
}
export const DEFAULT_SORTED_RECORDS_CONFIG: Readonly<SortedRecordsConfig> = { sample: 'mixed', count: 6, failAt: 0, low: 80, high: 80 }
export function validateSortedRecordsConfig(config: SortedRecordsConfig): string[] {
  const issues: string[] = []
  if (typeof config.sample !== 'string' || !Object.hasOwn(SORTED_RECORD_SAMPLES, config.sample)) issues.push('請選擇紀錄資料。')
  if (!Number.isInteger(config.count) || config.count < 0 || config.count > 6) issues.push('加入筆數須為 0 到 6 的整數。')
  if (!Number.isInteger(config.failAt) || config.failAt < 0 || config.failAt > 3) issues.push('配置失敗次數須為 0 到 3 的整數，0 表示不注入失敗。')
  if (![config.low, config.high].every(value => Number.isInteger(value) && value >= 0 && value <= 100) || config.low > config.high) {
    issues.push('分數上下界須為 0 到 100 的整數，且下界不超過上界。')
  }
  return issues
}
