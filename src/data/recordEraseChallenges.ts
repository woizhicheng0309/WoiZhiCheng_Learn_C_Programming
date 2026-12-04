import { RECORD_ERASE_CHALLENGE_IDS } from './challengeIds'
export { RECORD_ERASE_CHALLENGE_IDS } from './challengeIds'
export type RecordEraseChallengeId = typeof RECORD_ERASE_CHALLENGE_IDS[number]
export const RECORD_ERASE_CHALLENGES = [
  { id: RECORD_ERASE_CHALLENGE_IDS[0], title: '整筆向左搬移',
    question: '有效 id 依序是 101、205、330、444，刪除索引 1 後，其餘紀錄整筆向左搬移。依序輸入剩餘三筆的 id。',
    expected: [101, 330, 444], hint: '從刪除位置開始，把右邊完整的 Record 向左搬一格，保留其他紀錄的相對順序。' },
  { id: RECORD_ERASE_CHALLENGE_IDS[1], title: '刪除成功，壓縮失敗',
    question: '初始 used = 6、capacity = 8，成功刪除索引 2。接著縮小容量時 temp 為 NULL。依序輸入保留的 used、capacity，以及 removed（刪除成功為 1）。',
    expected: [5, 8, 1], hint: '刪除與收回容量是獨立操作。縮小失敗保留原區塊與原容量，已完成的刪除不會撤銷。' },
  { id: RECORD_ERASE_CHALLENGE_IDS[2], title: '刪到空清單',
    question: '原本只有一筆有效紀錄，刪除後執行壓縮。程式直接 free、清空指標並將容量歸零。依序輸入最後的 used、capacity，以及本次 realloc 呼叫次數。',
    expected: [0, 0, 0], hint: 'used 為 0 時直接釋放，不呼叫 realloc(p, 0)。稍後 free(NULL) 不會再次釋放區塊。' },
] as const
export function evaluateRecordEraseChallenge(id: RecordEraseChallengeId, input: string) {
  const challenge = RECORD_ERASE_CHALLENGES.find(item => item.id === id)!
  const tokens = input.trim().split(/[\s,，]+/)
  const solved = tokens.length === challenge.expected.length && tokens.every((token, index) => /^\d+$/.test(token) && Number(token) === challenge.expected[index])
  return { solved, message: `${solved ? '答對了！' : '再試一次。'}${challenge.hint}` }
}
