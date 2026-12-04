import { SORTED_RECORDS_CHALLENGES, evaluateSortedRecordsChallenge } from './sortedRecordsChallenges'
it.each(SORTED_RECORDS_CHALLENGES)('requires all parts of $title', challenge => {
  expect(evaluateSortedRecordsChallenge(challenge.id, challenge.expected.join('，')).solved).toBe(true)
  for (const answer of ['', '0', '6 6', '6 6 0 0', '3x 1 5', '-1 3 2']) expect(evaluateSortedRecordsChallenge(challenge.id, answer).solved).toBe(false)
})
