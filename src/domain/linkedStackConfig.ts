export const STACK_SCRIPTS = {
  mixed: { label: '交錯加入與取出', operations: [4, 7, null, 2, null, null, null, 9] },
  burst: { label: '連續加入後取空', operations: [1, 2, 3, null, null, null, null, null] },
  zeros: { label: '零值與空堆疊', operations: [0, null, null, 0, 0, null, null, null] },
} as const
export interface LinkedStackConfig {
  script: keyof typeof STACK_SCRIPTS
  operationCount: number
  failAt: number
  stopOnFailure: boolean
}
export const DEFAULT_LINKED_STACK_CONFIG: Readonly<LinkedStackConfig> = { script: 'mixed', operationCount: 8, failAt: 0, stopOnFailure: false }
export function validateLinkedStackConfig(config: LinkedStackConfig): string[] {
  const issues: string[] = []
  if (typeof config.script !== 'string' || !Object.hasOwn(STACK_SCRIPTS, config.script)) issues.push('請選擇操作序列。')
  if (!Number.isInteger(config.operationCount) || config.operationCount < 0 || config.operationCount > 8) issues.push('操作數須為 0 到 8 的整數。')
  if (!Number.isInteger(config.failAt) || config.failAt < 0 || config.failAt > 4) issues.push('配置失敗次數須為 0 到 4 的整數。')
  if (typeof config.stopOnFailure !== 'boolean') issues.push('請選擇配置失敗後的策略。')
  return issues
}
