import type { WitnessContext } from '@midnight-ntwrk/compact-runtime';
import type { Ledger } from '../contracts/managed/private-eligibility/contract/index.js';

export type EligibilityPrivateState = {
  readonly age: bigint;
};

export function createEligibilityPrivateState(age: bigint): EligibilityPrivateState {
  if (age < 1n || age > 65_535n) {
    throw new Error('Private age must be an integer between 1 and 65535');
  }
  return { age };
}

export function privateAgeFromEnvironment(environment: NodeJS.ProcessEnv = process.env): bigint {
  const value = environment.PRIVATE_AGE?.trim() || '24';
  if (!/^\d+$/.test(value)) {
    throw new Error('PRIVATE_AGE must be an integer between 1 and 65535');
  }

  const age = BigInt(value);
  if (age < 1n || age > 65_535n) {
    throw new Error('PRIVATE_AGE must be an integer between 1 and 65535');
  }
  return age;
}

export const eligibilityWitnesses = {
  privateAge({
    privateState,
  }: WitnessContext<Ledger, EligibilityPrivateState>): [EligibilityPrivateState, bigint] {
    return [privateState, privateState.age];
  },
};
