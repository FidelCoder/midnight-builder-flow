import {
  createCircuitContext,
  createConstructorContext,
  sampleContractAddress,
  type CircuitContext,
} from '@midnight-ntwrk/compact-runtime';
import {
  Contract,
  ledger,
  type Ledger,
} from '../contracts/managed/private-eligibility/contract/index.js';
import {
  createEligibilityPrivateState,
  eligibilityWitnesses,
  type EligibilityPrivateState,
} from '../src/private-state.js';

const emptyCoinPublicKey = '0'.repeat(64);

export class EligibilitySimulator {
  private readonly contract: Contract<EligibilityPrivateState>;
  private context: CircuitContext<EligibilityPrivateState>;

  constructor(age: bigint) {
    this.contract = new Contract<EligibilityPrivateState>(eligibilityWitnesses);

    const initialState = this.contract.initialState(
      createConstructorContext(
        createEligibilityPrivateState(age),
        emptyCoinPublicKey,
      ),
    );

    this.context = createCircuitContext(
      sampleContractAddress(),
      emptyCoinPublicKey,
      initialState.currentContractState,
      initialState.currentPrivateState,
    );
  }

  getLedger(): Ledger {
    return ledger(this.context.currentQueryContext.state);
  }

  getPrivateState(): EligibilityPrivateState {
    return this.context.currentPrivateState;
  }

  verifyMinimumAge(minimumAge: bigint): Ledger {
    const result = this.contract.impureCircuits.verifyMinimumAge(
      this.context,
      minimumAge,
    );

    this.context = result.context;
    return this.getLedger();
  }
}
