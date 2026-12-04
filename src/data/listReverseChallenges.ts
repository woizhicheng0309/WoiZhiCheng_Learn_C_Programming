import { LIST_REVERSE_CHALLENGE_IDS } from './challengeIds'
export { LIST_REVERSE_CHALLENGE_IDS } from './challengeIds'
export type ListReverseChallengeId = typeof LIST_REVERSE_CHALLENGE_IDS[number]
export const LIST_REVERSE_CHALLENGES = [
  { id: LIST_REVERSE_CHALLENGE_IDS[0], title: '先保存原 next',
    question: '每次迴圈的步驟編號為：1 next = cur->next；2 cur->next = prev；3 prev = cur；4 cur = next。依能保留未處理區段的安全順序輸入四個編號。',
    expected: [1, 2, 3, 4], hint: '改寫 cur->next 之前先保存原連結，之後才推進 prev 與 cur。' },
  { id: LIST_REVERSE_CHALLENGE_IDS[1], title: '第一個節點處理完畢',
    question: '原串列 B1 → B2 → B3 → NULL，初始 prev = NULL、cur = B1。完成第一次迴圈後，依序輸入 prev 所指的 B 編號、cur 所指的 B 編號，以及 B1 的 next（以 0 表示 NULL）。',
    expected: [1, 2, 0], hint: '第一個節點改接到空的已反轉區段，所以 B1 的 next 成為 NULL。prev 是 B1，cur 接回保存的 B2。' },
  { id: LIST_REVERSE_CHALLENGE_IDS[2], title: '最後更新 head 與 tail',
    question: '原串列 B1 → B2 → B3 → NULL 完成原地反轉。依序輸入新 head 所指的 B 編號、新 tail 所指的 B 編號，以及 B1 的 next（以 0 表示 NULL）。',
    expected: [3, 1, 0], hint: '最後的 prev 成為新 head，原首節點 old_head 成為新 tail；節點身分與 value 都保持不變。' },
] as const
export function evaluateListReverseChallenge(id: ListReverseChallengeId, input: string) {
  const challenge = LIST_REVERSE_CHALLENGES.find(item => item.id === id)!
  const tokens = input.trim().split(/[\s,，]+/)
  const solved = tokens.length === challenge.expected.length && tokens.every((token, index) => /^\d+$/.test(token) && Number(token) === challenge.expected[index])
  return { solved, message: `${solved ? '答對了！' : '再試一次。'}${challenge.hint}` }
}
