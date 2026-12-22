import { test, expect } from 'vitest';
import { discover, request, visible } from '../../scripts/meetinghand-capture.mjs';
import { imageType } from '../../scripts/meetinghand-media.mjs';

test('discovers distinct public submissions without treating speaker or session IDs as submissions', () => {
  expect(
    discover({
      schedule: [
        {
          sessions: [
            {
              items: [
                {
                  participant_submission_id: 12,
                  presentation: { id: 12, presentation_type: 'Paper' },
                },
                { type: 'speaker_presentation', presentation: { id: 234 } },
                { type: 'submission', presentation: { id: 18 } },
                { participant_submission_id: 21, presentation: { status: 'withdrawn' } },
              ],
            },
          ],
        },
      ],
      speakers: [
        {
          presentations: [
            { id: 23, session: { type: 'speaker_presentation' } },
            { id: 13, presentation_type: 'Workshop' },
            { submission_id: 15 },
          ],
        },
        { publish: false, presentations: [{ submissionId: 999 }] },
      ],
      presentations: [{ submission: { id: 30 } }],
      registration: { submission_id: 300 },
    }),
  ).toEqual(['12', '13', '15', '18', '30']);
});
test('rejects unsafe submission IDs and private records', () => {
  expect(() => discover({ schedule: [{ participant_submission_id: '../../event' }] })).toThrow();
  for (const x of [
    { publish: false },
    { is_private: true },
    { status: 'draft' },
    { visible: false },
  ])
    expect(visible(x)).toBeFalsy();
});
test('rejects untrusted origins without network access', async () => {
  for (const url of [
    'http://media.meetinghand.com/photo',
    'https://localhost/private',
    'https://media.meetinghand.com.example.org/img',
    'https://a:b@media.meetinghand.com/img',
  ])
    await expect(request(url, true)).rejects.toThrow('Origin');
});
test('rejects truncated images, markup and oversized files', () => {
  for (const bytes of [
    Buffer.from('ffd8ff', 'hex'),
    Buffer.from('<svg/>'),
    Buffer.alloc(20 * 1024 * 1024 + 1),
  ])
    expect(() => imageType(bytes)).toThrow();
});
