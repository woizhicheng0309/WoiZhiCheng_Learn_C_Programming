import { LIST_REVERSE_CHALLENGES, evaluateListReverseChallenge } from './listReverseChallenges'
it.each(LIST_REVERSE_CHALLENGES)('requires the complete answer to $title', challenge => {
  expect(evaluateListReverseChallenge(challenge.id, challenge.expected.join('，')).solved).toBe(true)
  for (const answer of ['', '1', '1 2 0 0', '3x 1 0', '-1 2 0', '2 1 3 4']) expect(evaluateListReverseChallenge(challenge.id, answer).solved).toBe(false)
})
