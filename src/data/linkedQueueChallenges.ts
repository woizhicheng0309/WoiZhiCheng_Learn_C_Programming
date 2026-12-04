import { LINKED_QUEUE_CHALLENGE_IDS } from './challengeIds'
export { LINKED_QUEUE_CHALLENGE_IDS } from './challengeIds'
export type LinkedQueueChallengeId = typeof LINKED_QUEUE_CHALLENGE_IDS[number]
export const LINKED_QUEUE_CHALLENGES = [
  { id: LINKED_QUEUE_CHALLENGE_IDS[0], title: '交錯操作的先進先出', question: '依序 enqueue(4)、enqueue(7)、dequeue、enqueue(2)、dequeue、dequeue。依序輸入三次成功取出的資料。', expected: [4, 7, 2], hint: '每次從 front 取出最早加入、尚未取出的資料；新資料只接在 rear 之後。' },
  { id: LINKED_QUEUE_CHALLENGE_IDS[1], title: '最後一個節點的安全取出', question: '本課非空 dequeue 的步驟：1 node = q->front；2 *out = node->value；3 q->front = node->next；4 若 front 為 NULL，將 rear 設為 NULL；5 free(node)。依本課實作順序輸入五個編號。', expected: [1, 2, 3, 4, 5], hint: '先保存資料與下一連結；若取空，釋放前先清除 rear，避免留下失效的尾端指標。' },
  { id: LINKED_QUEUE_CHALLENGE_IDS[2], title: '取空後再次加入', question: '原佇列只有 B1，成功 dequeue 後兩端為 NULL。再次 enqueue(9) 成功配置新節點 B2。依序輸入 front 的 B 編號、rear 的 B 編號，以及 B2 的 next（以 0 表示 NULL）。', expected: [2, 2, 0], hint: '取空時兩端都已清空；再次加入走空佇列分支，front 與 rear 都指向新的唯一節點 B2。' },
] as const
export function evaluateLinkedQueueChallenge(id: LinkedQueueChallengeId, input: string) {
  const challenge = LINKED_QUEUE_CHALLENGES.find(item => item.id === id)!
  const tokens = input.trim().split(/[\s,，]+/)
  const solved = tokens.length === challenge.expected.length && tokens.every((token, index) => /^\d+$/.test(token) && Number(token) === challenge.expected[index])
  return { solved, message: `${solved ? '答對了！' : '再試一次。'}${challenge.hint}` }
}
