import { describe, expect, test } from 'vitest';

import { fontInfo } from '../library/test-fonts';
import { publishEligibility } from './eligibility';

describe('publishEligibility', () => {
  test('free licences can be published as they are', () => {
    expect(publishEligibility(fontInfo())).toEqual({
      status: 'free',
      license: 'SIL Open Font License',
    });
  });

  test('other licences need the owner to declare their rights', () => {
    const custom = fontInfo({
      license: { description: 'All rights reserved', url: null, kind: 'other' },
    });
    expect(publishEligibility(custom)).toEqual({ status: 'needs-declaration' });
  });

  test('restricted embedding always stays private', () => {
    const restricted = fontInfo({
      embedding: { fsType: 2, permission: 'restricted', noSubsetting: false, bitmapOnly: false },
    });
    expect(publishEligibility(restricted)).toEqual({ status: 'restricted' });
  });
});
