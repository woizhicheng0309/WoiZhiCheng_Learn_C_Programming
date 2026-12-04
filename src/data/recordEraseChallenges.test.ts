import { RECORD_ERASE_CHALLENGES, evaluateRecordEraseChallenge } from './recordEraseChallenges'
it.each(RECORD_ERASE_CHALLENGES)('requires all three parts of $title', challenge => {
  expect(evaluateRecordEraseChallenge(challenge.id, challenge.expected.join('，')).solved).toBe(true)
  for (const answer of ['', '0', '0 0', '0 0 0 0', '-0 0 0', '5x 8 1']) expect(evaluateRecordEraseChallenge(challenge.id, answer).solved).toBe(false)
})
