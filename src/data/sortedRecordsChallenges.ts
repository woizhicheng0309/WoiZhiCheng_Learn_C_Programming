import { SORTED_RECORDS_CHALLENGE_IDS } from './challengeIds'
export { SORTED_RECORDS_CHALLENGE_IDS } from './challengeIds'
export type SortedRecordsChallengeId = typeof SORTED_RECORDS_CHALLENGE_IDS[number]
export const SORTED_RECORDS_CHALLENGES = [
  { id: SORTED_RECORDS_CHALLENGE_IDS[0], title: '同分紀錄插在哪裡？',
    question: '目前分數是 60、80、80、100，used = 4、capacity = 8。新增 {15,80}，以第一筆分數大於 80 的位置作為 pos。依序輸入 pos、需要右移的紀錄筆數，以及插入完成後的 used。',
    expected: [3, 1, 5], hint: '上界位置是 3，只須把 100 分右移。新紀錄排在既有兩筆 80 分之後，保持同分先後。' },
  { id: SORTED_RECORDS_CHALLENGE_IDS[1], title: '擴充失敗後查詢哪些資料？',
    question: '原始分數依序是 80、60、80、100、80、0。第五筆加入前擴充失敗，僅前四筆成功插入。查詢包含兩端的 80～80 分，依序輸入 begin、end、符合筆數。',
    expected: [1, 3, 2], hint: '成功加入的有序分數是 60、80、80、100。查詢只看 used，失敗的第五筆不會被計入。' },
  { id: SORTED_RECORDS_CHALLENGE_IDS[2], title: '容量不能當成搜尋筆數',
    question: '六筆都是 75 分，used = 6、capacity = 8。以 used 作為搜尋筆數，查詢 76～100 分。依序輸入 begin、end、輸出筆數。',
    expected: [6, 6, 0], hint: '兩個邊界都可以等於 used。索引 [6, 6) 是空結果，容量多出的兩格不參與比較。' },
] as const
export function evaluateSortedRecordsChallenge(id: SortedRecordsChallengeId, input: string) {
  const challenge = SORTED_RECORDS_CHALLENGES.find(item => item.id === id)!
  const tokens = input.trim().split(/[\s,，]+/)
  const solved = tokens.length === challenge.expected.length && tokens.every((token, index) => /^\d+$/.test(token) && Number(token) === challenge.expected[index])
  return { solved, message: `${solved ? '答對了！' : '再試一次。'}${challenge.hint}` }
}
