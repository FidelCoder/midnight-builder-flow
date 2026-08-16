import { setNetworkId } from '@midnight-ntwrk/midnight-js-network-id';
import { beforeAll, describe, expect, it } from 'vitest';
import { EligibilitySimulator } from './eligibility-simulator.js';
import {
  createEligibilityPrivateState,
  privateAgeFromEnvironment,
} from '../src/private-state.js';

beforeAll(() => {
  setNetworkId('undeployed');
});

describe('private eligibility contract', () => {
  it('starts with an empty public result', () => {
    const simulator = new EligibilitySimulator(24n);

    expect(simulator.getLedger()).toEqual({
      completedChecks: 0n,
      lastMinimumAge: 0n,
      lastResult: false,
    });
  });

  it('records a successful age check without publishing the age', () => {
    const simulator = new EligibilitySimulator(24n);
    const ledger = simulator.verifyMinimumAge(18n);

    expect(ledger.completedChecks).toBe(1n);
    expect(ledger.lastMinimumAge).toBe(18n);
    expect(ledger.lastResult).toBe(true);
    expect(ledger).not.toHaveProperty('age');
    expect(simulator.getPrivateState().age).toBe(24n);
  });

  it('records a failed age check without publishing the age', () => {
    const simulator = new EligibilitySimulator(16n);
    const ledger = simulator.verifyMinimumAge(18n);

    expect(ledger.completedChecks).toBe(1n);
    expect(ledger.lastMinimumAge).toBe(18n);
    expect(ledger.lastResult).toBe(false);
    expect(ledger).not.toHaveProperty('age');
  });

  it('counts repeated checks', () => {
    const simulator = new EligibilitySimulator(24n);

    simulator.verifyMinimumAge(18n);
    const ledger = simulator.verifyMinimumAge(21n);

    expect(ledger.completedChecks).toBe(2n);
    expect(ledger.lastMinimumAge).toBe(21n);
    expect(ledger.lastResult).toBe(true);
  });

  it('rejects a zero minimum age', () => {
    const simulator = new EligibilitySimulator(24n);

    expect(() => simulator.verifyMinimumAge(0n)).toThrow(
      'failed assert: Minimum age must be greater than zero',
    );
  });
});

describe('private age configuration', () => {
  it('uses 24 for a local demo when PRIVATE_AGE is absent', () => {
    expect(privateAgeFromEnvironment({})).toBe(24n);
  });

  it('reads a valid private age from the environment', () => {
    expect(privateAgeFromEnvironment({ PRIVATE_AGE: ' 35 ' })).toBe(35n);
  });

  it.each(['not-a-number', '18.5', '0', '65536'])(
    'rejects invalid PRIVATE_AGE value %s',
    (value) => {
      expect(() => privateAgeFromEnvironment({ PRIVATE_AGE: value })).toThrow(
        'PRIVATE_AGE must be an integer between 1 and 65535',
      );
    },
  );

  it('rejects an invalid age passed directly to private state', () => {
    expect(() => createEligibilityPrivateState(0n)).toThrow(
      'Private age must be an integer between 1 and 65535',
    );
  });
});
