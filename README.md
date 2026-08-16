# Midnight Builder Flow

This repository is the long-lived workspace for my Midnight builder challenges. The current milestone is **New Moon, Level 1**: a Compact contract with a private witness, generated zero-knowledge assets, simulator tests, and a deployment workflow for local devnet and Midnight Preprod.

## Level 1: Private Eligibility

### Product idea

Private Eligibility is a small proof primitive for age-gated communities, events, and applications. A user supplies an age through local private state, then the Compact circuit checks it against a requested minimum without writing the raw age to the public ledger. Only the requested threshold and the yes/no result are recorded. This Level 1 version is deliberately narrow: it demonstrates the privacy boundary and deployment flow before a later version adds signed credentials, a user interface, and protections against repeated-query inference.

### Privacy boundary

| Value | Domain | Reason |
| --- | --- | --- |
| `age` | Private | Held in `EligibilityPrivateState` and exposed to the circuit only through the `privateAge` witness. |
| `minimumAge` | Public after the call | Written to `lastMinimumAge` so a verifier can see which rule was checked. |
| `result` | Public after the call | Written to `lastResult` so another application can consume the eligibility decision. |
| `completedChecks` | Public | Counts successful circuit executions without identifying the private input. |

Compact circuit inputs are private by default. In this contract, `disclose(minimumAge)` and `disclose(result)` tell the compiler that moving those values into public ledger state is intentional. `disclose` is not what makes them public; the ledger writes are. The raw age is never disclosed, returned, or written to the ledger.

The core circuit is intentionally easy to audit:

```compact
witness privateAge(): Uint<16>;

export circuit verifyMinimumAge(minimumAge: Uint<16>): [] {
  assert(minimumAge > 0, "Minimum age must be greater than zero");
  const result = privateAge() >= minimumAge;
  lastMinimumAge = disclose(minimumAge);
  lastResult = disclose(result);
  completedChecks.increment(1);
}
```

The full source is in `contracts/private-eligibility.compact`.

## Verification

### Toolchain

| Tool | Version used |
| --- | --- |
| Node.js | 22.18.0 |
| Compact compiler | 0.31.1 |
| Compact runtime | 0.16.0 |
| Midnight.js | 4.1.1 |
| On-chain runtime | 3.0.0 |
| Proof server | 8.1.0 |
| Docker | 29.3.0 |

These versions follow Midnight's [official compatibility matrix](https://docs.midnight.network/relnotes/support-matrix). The on-chain runtime is an explicit root dependency so Compact and Midnight.js use one shared WebAssembly runtime instance.

Rust is my preferred general-purpose language, but it is not part of the current Compact contract toolchain. The contract is written in Compact and the deployment/test adapters use TypeScript because those are the supported Midnight interfaces for this milestone.

### Install, compile, and test

Prerequisites are Node.js 22 or newer, Docker with Compose v2, and Compact compiler 0.31.1.

```bash
npm install
npm run compile
npm test
npm run build
```

`npm test` runs 13 tests covering the initial ledger, eligible and ineligible results, private-state retention, repeated checks, invalid thresholds, private-age configuration, and wallet-sync progress reporting. `npm run build` type-checks the deployment, CLI, tests, and end-to-end script without emitting JavaScript.

The compiler generates and commits the contract interface, ZK IR, and proving/verifying keys under `contracts/managed/private-eligibility/`, as required by the challenge.

### Local deployment

```bash
npm run setup
npm run test:e2e
npm run cli
```

`npm run setup` starts the bundled node, indexer, and proof server, compiles the contract, and deploys it to the isolated local devnet. The end-to-end check reconnects through Midnight.js and reads the indexed ledger state.

Verified local contract address:

```text
b9cb09ddf05e0d638bc478539f45ca5e4a23d442afa04bb3335943b5e8a2572f
```

### Preprod deployment

For a public Preprod deployment, enter the private inputs without placing them in the command or shell history:

```bash
read -rsp "Private-state password: " PRIVATE_STATE_PASSWORD
printf '\n'
export PRIVATE_STATE_PASSWORD
read -rsp "Private age for this demo: " PRIVATE_AGE
printf '\n'
export PRIVATE_AGE
npm run setup -- --network preprod
```

The first run creates a Preprod wallet and prints its public faucet address. Fund that address with Preprod tNIGHT at the faucet URL shown by the command; setup resumes automatically and deploys once the funds arrive. Public-wallet sync checkpoints are stored locally so a long first scan can resume after an interruption.

| Network | Contract address | Deployed |
| --- | --- | --- |
| Preprod | `39cd608165f4f4391359766f3f2ad8bdddf00565d4be662c281aa9146ca01928` | 2026-08-16 |

After deployment, `npm run test:e2e` reconnected through the Preprod indexer and read the initial public state with `completedChecks: 0`.

## Evidence

### Compact compile and generated circuits

![Compact compiler 0.31.1 successfully compiles verifyMinimumAge and generates the managed circuit assets](evidence/new-moon-level-1/compact-compile.png)

### Preprod contract deployment

![Private Eligibility deployed successfully to Midnight Preprod](evidence/new-moon-level-1/preprod-deployment.png)

## Repository layout

```text
contracts/
  private-eligibility.compact       Compact contract source
  managed/private-eligibility/      Generated contract, circuit, and key assets
evidence/new-moon-level-1/          Submission screenshots
scripts/e2e-check.ts                Deployed-contract read check
src/private-state.ts                Private witness implementation
src/deploy.ts                       Local, Preview, and Preprod deployment
src/cli.ts                          Contract interaction CLI
tests/                              Compact simulator and behavior tests
```

Future moon phases will extend this repository rather than replace the project. Frontend, wallet integration, production tests, and later deployment evidence can be added in their own directories while this Level 1 contract and history remain reviewable.

## Security notes

- `.midnight-state.json` contains the wallet seed and recovery phrase. It is owner-readable only and ignored by Git.
- `.midnight-wallet-state/` and `midnight-level-db/` contain local wallet and private-state data. Both are ignored by Git.
- `PRIVATE_STATE_PASSWORD` must be at least 16 characters for non-local use.
- This prototype trusts the user-provided age. A production eligibility proof needs an issuer-signed credential.
- Repeated checks with different thresholds can narrow the possible age. A production policy should restrict queries or prove against a fixed rule.
- Preprod tNIGHT has no monetary value. Do not reuse this test wallet for real funds.
