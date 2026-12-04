import { LINKED_LIST_SAMPLES } from './linkedListConfig'
export const TAIL_INSERT_SAMPLES = LINKED_LIST_SAMPLES
export const TAIL_INSERT_STRATEGIES = { tracked: '使用 tail 指標', scan: '每次從 head 尋尾（選做）' } as const
export interface TailInsertConfig {
  sample: keyof typeof TAIL_INSERT_SAMPLES
  count: number
  failAt: number
  strategy: keyof typeof TAIL_INSERT_STRATEGIES
}
export const DEFAULT_TAIL_INSERT_CONFIG: Readonly<TailInsertConfig> = { sample: 'mixed', count: 5, failAt: 0, strategy: 'tracked' }
export function validateTailInsertConfig(config: TailInsertConfig): string[] {
  const issues: string[] = []
  if (typeof config.sample !== 'string' || !Object.hasOwn(TAIL_INSERT_SAMPLES, config.sample)) issues.push('請選擇節點資料。')
  if (!Number.isInteger(config.count) || config.count < 0 || config.count > 5) issues.push('加入節點數須為 0 到 5 的整數。')
  if (!Number.isInteger(config.failAt) || config.failAt < 0 || config.failAt > 5) issues.push('失敗次數須為 0 到 5 的整數，0 表示不注入失敗。')
  if (typeof config.strategy !== 'string' || !Object.hasOwn(TAIL_INSERT_STRATEGIES, config.strategy)) issues.push('請選擇尋尾策略。')
  return issues
}
