import { describe, expect, it } from 'vitest';

import { formatWalletSyncProgress } from '../src/wallet';

describe('wallet sync progress', () => {
  it('shows the completion target used by each child wallet', () => {
    const progress = formatWalletSyncProgress({
      shielded: {
        progress: {
          appliedIndex: 1_200n,
          highestRelevantWalletIndex: 1_500n,
          highestIndex: 9_999n,
          isConnected: true,
        },
      },
      unshielded: {
        progress: {
          appliedId: 420n,
          highestTransactionId: 420n,
          isConnected: true,
        },
      },
      dust: {
        progress: {
          appliedIndex: 700n,
          highestRelevantWalletIndex: 900n,
          highestIndex: 8_888n,
          isConnected: false,
        },
      },
    });

    expect(progress).toBe(
      'shielded 1,200/1,500 | unshielded 420/420 | dust 700/900 disconnected',
    );
  });
});
