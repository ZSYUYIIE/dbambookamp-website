// Reviewed in source control alongside the OpenSpec baseline.
export const decisions = [
  {
    topic: 'Trial length',
    decision: 'A new trial starts with 10 calendar months. Enter another whole number of months or set an exact end date.',
    reason: 'The first estimate was 8–12 months. Flexible dates let short trials and longer growing cycles share the same workflow.',
  },
  {
    topic: 'Scoring each plant',
    decision: 'Staff score production, trunk or stem, and leaves from 0 to 10. A zero counts toward the score. N/A removes that criterion and redistributes its weight.',
    reason: 'For example, a young plant may be too early to assess for yield. Marking production N/A avoids counting that as a failed harvest.',
    pending: 'Should the team record more than one assessment per plant during the same growth stage? The current limit is one.',
  },
  {
    topic: 'Crop rules and templates',
    decision: 'Administrators name the three measures for each crop and set their weights to total 100%. The six Bintan templates provide editable names, weights and rubrics. Saving revised rules, including renamed measures, creates a new version.',
    reason: 'Each experiment keeps its original version so later edits preserve the meaning of earlier scores.',
    pending: 'Which crops and varieties should be listed? What measurements qualify for scores of 0, 5 and 10 for each crop?',
  },
  {
    topic: 'Comparing treatments',
    decision: 'Compare the same crop, rule version and growth stage. The dashboard ranks mean scores out of 100 and reports how widely plant scores vary.',
    reason: 'Sample standard deviation describes observed variation. A separate tolerance tells the team how large a gap matters in practice.',
    pending: 'Is 10 points out of 100 an appropriate tolerance for each crop? The current default treats a gap of exactly 10 points as inconclusive.',
  },
];
