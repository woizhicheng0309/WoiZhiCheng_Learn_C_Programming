import { LINKED_LIST_CHALLENGE_IDS } from './challengeIds'
export { LINKED_LIST_CHALLENGE_IDS } from './challengeIds'
export type LinkedListChallengeId = typeof LINKED_LIST_CHALLENGE_IDS[number]
export const LINKED_LIST_CHALLENGES = [
  { id: LINKED_LIST_CHALLENGE_IDS[0], title: '前端串接的走訪順序',
    question: '依序加入 4、7、2，每次先 node->next = head，再 head = node。從 head 沿 next 走訪，依序輸入三個 value。',
    expected: [2, 7, 4], hint: '新節點總是放在最前面，因此前端串接的走訪順序與加入順序相反。' },
  { id: LINKED_LIST_CHALLENGE_IDS[1], title: '找到目標後停止',
    question: '串列的走訪值依序是 9、2、4、7、4。每筆先輸出、計數與累加，再檢查是否等於目標 4。第一次找到就停止，依序輸入 visited 與 sum。',
    expected: [3, 15], hint: '會處理 9、2、4 共三筆，總和 15。停止走訪沒有改動 head，也沒有釋放節點。' },
  { id: LINKED_LIST_CHALLENGE_IDS[2], title: '釋放前先保存下一個節點',
    question: '清理每個首節點時，步驟編號為：1 保存 next = head->next；2 free(head)；3 head = next。依安全順序輸入三個編號。',
    expected: [1, 2, 3], hint: '必須在 free 前取得 next；釋放後只直接改寫 head，不再讀取 head->next 或原 head 的值。' },
] as const
export function evaluateLinkedListChallenge(id: LinkedListChallengeId, input: string) {
  const challenge = LINKED_LIST_CHALLENGES.find(item => item.id === id)!
  const tokens = input.trim().split(/[\s,，]+/)
  const solved = tokens.length === challenge.expected.length && tokens.every((token, index) => /^\d+$/.test(token) && Number(token) === challenge.expected[index])
  return { solved, message: `${solved ? '答對了！' : '再試一次。'}${challenge.hint}` }
}
