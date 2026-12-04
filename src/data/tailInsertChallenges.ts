import { TAIL_INSERT_CHALLENGE_IDS } from './challengeIds'
export { TAIL_INSERT_CHALLENGE_IDS } from './challengeIds'
export type TailInsertChallengeId = typeof TAIL_INSERT_CHALLENGE_IDS[number]
export const TAIL_INSERT_CHALLENGES = [
  { id: TAIL_INSERT_CHALLENGE_IDS[0], title: '尾端插入的走訪順序',
    question: '從空串列依序將 4、7、2 插入尾端，每次都把原尾節點接到新節點並更新 tail。從 head 沿 next 走訪，依序輸入三個 value。',
    expected: [4, 7, 2], hint: '尾端插入保留加入順序，head 持續指向第一個成功加入的節點。' },
  { id: TAIL_INSERT_CHALLENGE_IDS[1], title: '傳入哪兩個參數？',
    question: 'append_node 的前兩個參數是 Node **head、Node **tail。main 需要讓函式改寫自己的 head 與 tail。候選編號為：1 head；2 tail；3 &head；4 &tail。依序輸入前兩個引數的編號。',
    expected: [3, 4], hint: 'C 一律傳值。傳入指標變數的位址，函式才能透過 *head 與 *tail 改寫呼叫端的指標。' },
  { id: TAIL_INSERT_CHALLENGE_IDS[2], title: '配置失敗保留原串列',
    question: '已成功建立 B1 → B2 → NULL，head 指向 B1，tail 指向 B2。第三次配置回傳 NULL，函式在串接前回傳 0。依序輸入 head 所指的 B 編號、tail 所指的 B 編號，以及成功建立的節點數。',
    expected: [1, 2, 2], hint: '配置與初始化放在連結改寫之前；失敗時 head、tail 與 B2 的 next 都不變。' },
] as const
export function evaluateTailInsertChallenge(id: TailInsertChallengeId, input: string) {
  const challenge = TAIL_INSERT_CHALLENGES.find(item => item.id === id)!
  const tokens = input.trim().split(/[\s,，]+/)
  const solved = tokens.length === challenge.expected.length && tokens.every((token, index) => /^\d+$/.test(token) && Number(token) === challenge.expected[index])
  return { solved, message: `${solved ? '答對了！' : '再試一次。'}${challenge.hint}` }
}
