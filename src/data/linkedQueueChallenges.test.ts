import { LINKED_QUEUE_CHALLENGES, evaluateLinkedQueueChallenge } from './linkedQueueChallenges'
it.each(LINKED_QUEUE_CHALLENGES)('accepts exact integer answers for $id', challenge => {
  expect(evaluateLinkedQueueChallenge(challenge.id, challenge.expected.join('，')).solved).toBe(true)
  for (const answer of ['', challenge.expected.join(' ') + ' 9', challenge.expected.map(n => `${n}x`).join(' '), 'NaN', '2.0 2 0']) expect(evaluateLinkedQueueChallenge(challenge.id, answer).solved).toBe(false)
})
