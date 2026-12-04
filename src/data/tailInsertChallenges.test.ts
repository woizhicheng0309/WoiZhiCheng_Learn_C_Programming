import { TAIL_INSERT_CHALLENGES, evaluateTailInsertChallenge } from './tailInsertChallenges'
it.each(TAIL_INSERT_CHALLENGES)('checks the full answer to $title', challenge => {
  expect(evaluateTailInsertChallenge(challenge.id, challenge.expected.join('，')).solved).toBe(true)
  for (const answer of ['', '1', '4 7 2 0', '3x 4', '-1 2 2', '1 2']) expect(evaluateTailInsertChallenge(challenge.id, answer).solved).toBe(false)
})
