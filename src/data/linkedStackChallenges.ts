import { LINKED_STACK_CHALLENGE_IDS } from './challengeIds'
export { LINKED_STACK_CHALLENGE_IDS } from './challengeIds'
export type LinkedStackChallengeId = typeof LINKED_STACK_CHALLENGE_IDS[number]
export const LINKED_STACK_CHALLENGES = [
  { id: LINKED_STACK_CHALLENGE_IDS[0], title: '交錯操作的取出順序', question: '依序 push(4)、push(7)、pop、push(2)、pop、pop。依序輸入三次 pop 成功取出的資料。', expected: [7, 2, 4], hint: '每次都取出當下最後加入、尚未取出的頂端資料。' },
  { id: LINKED_STACK_CHALLENGE_IDS[1], title: '零值與空堆疊', question: 'push(0) 成功後，int value = -1；連續呼叫兩次 pop(&top, &value)。依序輸入第一次的回傳狀態、第一次後的 value、第二次的回傳狀態與第二次後的 value。', expected: [1, 0, 0, 0], hint: '第一次成功回傳 1 並寫入資料 0；第二次為空回傳 0，輸出整數保持原值 0。' },
  { id: LINKED_STACK_CHALLENGE_IDS[2], title: '釋放前完成讀取與接回', question: '非空 pop 的步驟編號：1 node = *top；2 *out = node->value；3 *top = node->next；4 free(node)。依本課實作順序輸入四個編號。', expected: [1, 2, 3, 4], hint: '保存原頂端，複製資料並接回下一節點，最後才釋放；之後不可再讀取 node。' },
] as const
export function evaluateLinkedStackChallenge(id: LinkedStackChallengeId, input: string) {
  const challenge = LINKED_STACK_CHALLENGES.find(item => item.id === id)!
  const tokens = input.trim().split(/[\s,，]+/)
  const solved = tokens.length === challenge.expected.length && tokens.every((token, index) => /^\d+$/.test(token) && Number(token) === challenge.expected[index])
  return { solved, message: `${solved ? '答對了！' : '再試一次。'}${challenge.hint}` }
}
