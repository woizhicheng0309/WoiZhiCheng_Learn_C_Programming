export const LINKED_LIST_SAMPLES = {
  mixed: { label: '重複值與交錯順序', values: [4, 7, 4, 2, 9] },
  ordered: { label: '依序加入 1 到 5', values: [1, 2, 3, 4, 5] },
  zeros: { label: '五個零', values: [0, 0, 0, 0, 0] },
} as const
export interface LinkedListConfig {
  sample: keyof typeof LINKED_LIST_SAMPLES
  count: number
  failAt: number
  stopAtTarget: boolean
  target: number
}
export const DEFAULT_LINKED_LIST_CONFIG: Readonly<LinkedListConfig> = { sample: 'mixed', count: 5, failAt: 0, stopAtTarget: false, target: 4 }
export function validateLinkedListConfig(config: LinkedListConfig): string[] {
  const issues: string[] = []
  if (typeof config.sample !== 'string' || !Object.hasOwn(LINKED_LIST_SAMPLES, config.sample)) issues.push('請選擇節點資料。')
  if (!Number.isInteger(config.count) || config.count < 0 || config.count > 5) issues.push('加入節點數須為 0 到 5 的整數。')
  if (!Number.isInteger(config.failAt) || config.failAt < 0 || config.failAt > 5) issues.push('失敗次數須為 0 到 5 的整數，0 表示不注入失敗。')
  if (typeof config.stopAtTarget !== 'boolean') issues.push('請選擇是否找到目標後停止。')
  if (!Number.isInteger(config.target) || config.target < 0 || config.target > 9) issues.push('目標值須為 0 到 9 的整數。')
  return issues
}
