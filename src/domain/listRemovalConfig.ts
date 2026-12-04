import { LINKED_LIST_SAMPLES } from './linkedListConfig'
export const LIST_REMOVAL_SAMPLES = { ...LINKED_LIST_SAMPLES, runs: { label: '連續重複值', values: [4, 4, 7, 4, 4] } } as const
export interface ListRemovalConfig {
  sample: keyof typeof LIST_REMOVAL_SAMPLES
  count: number
  failAt: number
  target: number
  removeAll: boolean
}
export const DEFAULT_LIST_REMOVAL_CONFIG: Readonly<ListRemovalConfig> = { sample: 'mixed', count: 5, failAt: 0, target: 4, removeAll: false }
export function validateListRemovalConfig(config: ListRemovalConfig): string[] {
  const issues: string[] = []
  if (typeof config.sample !== 'string' || !Object.hasOwn(LIST_REMOVAL_SAMPLES, config.sample)) issues.push('請選擇節點資料。')
  if (!Number.isInteger(config.count) || config.count < 0 || config.count > 5) issues.push('加入節點數須為 0 到 5 的整數。')
  if (!Number.isInteger(config.failAt) || config.failAt < 0 || config.failAt > 5) issues.push('配置失敗次數須為 0 到 5 的整數，0 表示不注入失敗。')
  if (!Number.isInteger(config.target) || config.target < 0 || config.target > 9) issues.push('刪除目標須為 0 到 9 的整數。')
  if (typeof config.removeAll !== 'boolean') issues.push('請選擇是否刪除全部相同值。')
  return issues
}
