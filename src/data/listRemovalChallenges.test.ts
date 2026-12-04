import { LIST_REMOVAL_CHALLENGES, evaluateListRemovalChallenge } from './listRemovalChallenges'
it.each(LIST_REMOVAL_CHALLENGES)('requires each part of $title', challenge => {
  expect(evaluateListRemovalChallenge(challenge.id, challenge.expected.join('，')).solved).toBe(true)
  for (const answer of ['', '2', '2 3 0', '2x 0', '-2 0', '3 1 2 4']) expect(evaluateListRemovalChallenge(challenge.id, answer).solved).toBe(false)
})
