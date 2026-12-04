import { LIST_REMOVAL_CHALLENGE_IDS } from './challengeIds'
export { LIST_REMOVAL_CHALLENGE_IDS } from './challengeIds'
export type ListRemovalChallengeId = typeof LIST_REMOVAL_CHALLENGE_IDS[number]
export const LIST_REMOVAL_CHALLENGES = [
  { id: LIST_REMOVAL_CHALLENGE_IDS[0], title: '刪除首節點',
    question: '串列為 B1 → B2 → B3 → NULL，head 指向 B1、tail 指向 B3。只刪除首節點 B1，依序輸入刪除後 head 與 tail 所指的 B 編號。',
    expected: [2, 3], hint: 'prev 為 NULL 時改寫 head 為保存的 next。刪除的不是尾節點，所以 tail 仍是 B3。' },
  { id: LIST_REMOVAL_CHALLENGE_IDS[1], title: '刪除尾節點',
    question: '串列為 B1 → B2 → B3 → NULL，prev 指向 B2、cur 與 tail 指向 B3。刪除 B3 後，依序輸入 tail 所指的 B 編號，以及 B2 的 next（以 0 表示 NULL）。',
    expected: [2, 0], hint: '先將 B2 的 next 改為 NULL，並在 free(cur) 前把 tail 改為 prev。' },
  { id: LIST_REMOVAL_CHALLENGE_IDS[2], title: '接回連結後才釋放',
    question: '刪除的步驟編號為：1 保存 next = cur->next；2 接回 head 或 prev->next，必要時更新 tail；3 free(cur)；4 cur = next。依安全順序輸入四個編號。',
    expected: [1, 2, 3, 4], hint: '所有需要讀取 cur 或比較 cur 與 tail 的工作都在 free 前完成。釋放後只直接把 cur 改寫為 next。' },
] as const
export function evaluateListRemovalChallenge(id: ListRemovalChallengeId, input: string) {
  const challenge = LIST_REMOVAL_CHALLENGES.find(item => item.id === id)!
  const tokens = input.trim().split(/[\s,，]+/)
  const solved = tokens.length === challenge.expected.length && tokens.every((token, index) => /^\d+$/.test(token) && Number(token) === challenge.expected[index])
  return { solved, message: `${solved ? '答對了！' : '再試一次。'}${challenge.hint}` }
}
