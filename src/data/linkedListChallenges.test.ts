import { LINKED_LIST_CHALLENGES, evaluateLinkedListChallenge } from './linkedListChallenges'
it.each(LINKED_LIST_CHALLENGES)('requires the full answer to $title', challenge => {
  expect(evaluateLinkedListChallenge(challenge.id, challenge.expected.join('，')).solved).toBe(true)
  for (const answer of ['', '1', '1 2 3 4', '3x 15', '-2 7 4', '2 1 3']) expect(evaluateLinkedListChallenge(challenge.id, answer).solved).toBe(false)
})
