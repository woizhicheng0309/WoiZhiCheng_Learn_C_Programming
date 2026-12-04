import { LINKED_LIST_SAMPLES } from './linkedListConfig'
export const LIST_REVERSE_SAMPLES = LINKED_LIST_SAMPLES
export interface ListReverseConfig {
  sample: keyof typeof LIST_REVERSE_SAMPLES
  count: number
  failAt: number
  reverseTwice: boolean
}
export const DEFAULT_LIST_REVERSE_CONFIG: Readonly<ListReverseConfig> = { sample: 'mixed', count: 5, failAt: 0, reverseTwice: false }
export function validateListReverseConfig(config: ListReverseConfig): string[] {
  const issues: string[] = []
  if (typeof config.sample !== 'string' || !Object.hasOwn(LIST_REVERSE_SAMPLES, config.sample)) issues.push('請選擇節點資料。')
  if (!Number.isInteger(config.count) || config.count < 0 || config.count > 5) issues.push('加入節點數須為 0 到 5 的整數。')
  if (!Number.isInteger(config.failAt) || config.failAt < 0 || config.failAt > 5) issues.push('配置失敗次數須為 0 到 5 的整數，0 表示不注入失敗。')
  if (typeof config.reverseTwice !== 'boolean') issues.push('請選擇是否反轉兩次。')
  return issues
}
