import { LINKED_STACK_CHALLENGES, evaluateLinkedStackChallenge } from './linkedStackChallenges'
it.each(LINKED_STACK_CHALLENGES)('accepts exact integer answers for $id', challenge => {
  expect(evaluateLinkedStackChallenge(challenge.id, challenge.expected.join('，')).solved).toBe(true)
  for (const answer of ['', challenge.expected.join(' ') + ' 9', challenge.expected.map(n => `${n}x`).join(' '), 'NaN', '1.0 0 0 0']) expect(evaluateLinkedStackChallenge(challenge.id, answer).solved).toBe(false)
})
