# Turning a Go matching engine into a Blockchain & Cybersecurity hackathon winner

Research notes and ranked ideas for building on top of Anthony GG's
[`anthdm/crypto-exchange`](https://github.com/anthdm/crypto-exchange) series.

Constraint: ~80% of the existing exchange stays, ~20% is the innovation.

---

## 1. What the hackathon data actually says

The most useful piece of evidence I found is a June 2026 analysis of
[8,200 ETHGlobal showcase projects across 38 events](https://simbro.medium.com/what-8-200-hackathon-projects-reveal-about-what-actually-wins-f105346ec97c)
([dataset](https://github.com/orbmis/hackathon-analysis)). After adjusting for the fact that older
events handed out far more prizes per project (win rates fall from ~61% in the oldest cohorts to
~22% in the newest), almost every theme reverts to a ~1.0x era-adjusted win rate. Only two outliers:

- **AI agents: 1.19x** — but that lift is almost entirely one sponsor's chequebook at one themed
  event. Coinbase Developer Platform alone paid 47.6% of all agent prizes (181 of 380). At Agentic
  Ethereum, 61.6% of agent projects won something. Strip that event out and agents *underperform* at
  ordinary events: 0.54x at ETHOnline 2025, 0.43x at New Delhi.
- **Cross-chain atomic swaps: 0.63x** — the worst bet in the dataset. At Unite DeFi, 1inch's bounty
  attracted 217 near-identical Fusion+ clones fighting over ~36 prizes, so cross-chain projects did
  *worse* at the event designed to reward them.

The practical lesson: **differentiation beats bounty size, and the edge belongs to whoever enters a
specialist sponsor's category before it saturates.** Payments is the one category climbing
organically (~3% → ~14% with no spike), which suggests conviction rather than prize-chasing.

Corroborating signals from recent events:

- **ETHGlobal Prague 2025** (217 projects, 10 finalists): the winners were narrow and demoable —
  [Detox-Hook](https://ethglobal.medium.com/ethglobal-prague-2025-where-cypherpunks-came-to-build-04d73fa4fc64)
  (Uniswap v4 hook that detects arbitrage via Pyth and redirects MEV to LPs), MCPay.fun (HTTP 402
  stablecoin API payments), DUST.OPS, 0xCollateral, Karma Proof. Nothing sprawling won.
- **ETHGlobal Cannes 2026, Arc track**: 27 of 69 projects (40%) used Circle Nanopayments/x402, and
  [4 of 6 winners built their core value on it](https://www.arc.io/blog/meet-the-arc-track-winners-from-ethglobal-cannes-hackathon-and-what-we-learned).
- **HackMoney 2026** (600+ projects): payments outpaced every other category by 2x. Finalists
  included [Router402](https://github.com/feyyazcigim/router402) (per-request USDC billing for LLM
  calls) and [Zebra](https://github.com/joeloffbeat/zebra) (Sui ZK dark pool with a TEE matcher and
  on-chain Groth16 verification).

That last one matters for you: **"dark pool with a TEE matching engine" is already being built at
hackathons.** If you go that direction you need a sharper angle than "orders are private."

**What this implies for your project.** The winning shape is: one narrow, verifiable claim; a demo
that shows a failure being *caught*, not just a happy path; and a real named incident or a measured
number behind the problem statement. Judges at a Blockchain & Cybersecurity track will reward
"here's an attack, here's it being blocked" far above "here's a private orderbook."

---

## 2. What you're actually starting from

Being precise about the baseline is what makes the "80% reuse" claim honest. Anthony's repo is small
— five Go files, roughly 900 lines:

| File | Lines | Contents |
|---|---|---|
| `orderbook/orderbook.go` | 344 | `Order`, `Limit`, `Orderbook`, `Match`, `Trade`; price-time priority via sorted `Limits` and timestamp-sorted `Orders`; `PlaceLimitOrder`, `PlaceMarketOrder`, `CancelOrder`, `BestBid`/`BestAsk` |
| `server/server.go` | 480 | Echo REST API (`POST /order`, `GET /book/:market`, `GET /book/:market/{bid,ask}`, `GET /trades/:market`, `GET /order/:userID`, `DELETE /order/:id`); `Exchange` struct; `Users map[int64]*User` holding raw `ecdsa` private keys; `handleMatches` → `transferETH` via go-ethereum `ethclient` against Ganache |
| `mm/maker.go` | ~100 | market-maker bot |
| `client/client.go` | ~120 | Go HTTP client |
| `main.go` | ~40 | wiring |

Properties worth knowing before you pitch: in-memory only (no persistence), `float64` prices, no
auth, single process, and settlement is a plain ETH transfer signed with a user private key the
server holds in a map. There is no order event log, no balance ledger, and no risk engine.

Two consequences:

1. **The matching engine is the smallest part of the system.** Keeping it 100% unchanged while
   adding a new layer around it is genuinely easy — the orderbook has no I/O, so wrapping it in an
   event emitter or a batch scheduler is a contained change.
2. **The settlement path is the weakest part**, and it happens to be exactly where the industry's
   billion-dollar failures occur. That is an opportunity, not an embarrassment — several ideas below
   turn it into the story.

---

## 3. Ranked top 10

Scores are 1–5. "Reuse" is the share of Anthony's ~900 lines that survives untouched.

| # | Idea | Existing solutions | Our innovation | OSS integrations | Reuse | Novelty | Demo | Depth | Effort (48h) | Win potential |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | **Exchange Transparency Log** — tamper-evident append-only log of every order event, witnessed externally, with an independent verifier that proves rule violations | Binance/Kraken/OKX Proof of Reserves; CCData & CoinMarketCap exchange ratings; Certificate Transparency & Sigstore in a different domain | PoR proves *balances*; nothing proves *conduct*. Publish an authenticated event log and ship a verifier that catches queue-jumping, backdated orders and privileged accounts | Trillian / trillian-tessera, Rekor (as model), C2SP tlog witness, EVM or Hedera HCS anchoring, OpenTelemetry | ~85% | 5 | 5 | 4 | Fits comfortably | **5** |
| 2 | **Bybit-proof settlement** — withdrawal intent → policy engine → forked-EVM simulation → attested threshold signing | Fireblocks / DFNS policy engines (closed source), Safe Transaction Guards, Tenderly & Blockaid simulation, EIP-7730 clear signing | Bind the *simulation result hash* into the signing request so a compromised UI physically cannot change the signed bytes; all decisions logged and attested | OPA/Rego, go-ethereum or anvil for simulation, bnb-chain/tss-lib, Nitro Enclaves or Phala dstack, Sigstore | ~80% | 4 | 5 | 4 | Fits, simulation is the risk | **5** |
| 3 | **Attested matching engine** — reproducible build → Sigstore → TEE quote → on-chain code registry → client refuses unattested venues | Silhouette (Nitro + Marlin), Ondo Network (SGX), Renegade, Phala dstack, Zebra (HackMoney 2026) | Everyone attests the *enclave*; nobody closes the loop back to the *source commit*. Phala's own docs list Sigstore→source linkage as TODO | cosign/fulcio/rekor, SLSA generator, dstack + dstack-verifier or Nitro + nsm, K8s sigstore policy-controller, GitHub Actions | ~85% | 4 | 4 | 5 | Fits, TEE access is the risk | **4** |
| 4 | **Sealed-bid frequent batch auction** — replace continuous matching with uniform-price batches over threshold-encrypted orders | IEX speed bump, CoW Protocol batch auctions, Injective FBA, Shutter on Gnosis | Apply Budish-Cramton-Shim inside a CEX-style engine and *measure* the sniping profit before/after on your own tape | Shutter rolling-shutter (Go) or drand `tlock`, plus idea 1's log | ~70% | 4 | 5 | 5 | Fits if you timebox the crypto | **4** |
| 5 | **Solvency circuit breaker** — continuous zk proof-of-liabilities that gates the withdrawal path on-chain | Summa (PSE), Binance PoR V3 (15-min, zk-SNARK, open toolkit), Chainlink PoR + SecureMintPolicy | PoR today is a published artifact nobody's code reads. Make solvency an *enforced precondition* for withdrawals — a dead-man switch | summa-solvency, Chainlink PoR pattern, OpenZeppelin, Foundry | ~80% | 3 | 5 | 4 | Fits if you use Summa as-is | **4** |
| 6 | **Cross-venue freeze network** — signed, challengeable "freeze intents" so a hack at one venue halts laundering at others | Chainalysis/TRM alerting, ad-hoc Tether & Binance freezes, OFAC lists | Those are private, manual and slow. An open protocol with accountability bonds and a challenge window makes freezing *fast and falsifiable* | libp2p, OpenSanctions/yente, EVM bond contract, idea 1's log | ~85% | 5 | 3 | 4 | Fits, needs 2+ venue instances | **3** |
| 7 | **Market-integrity oracle** — Benford / rounding / power-law wash-trade tests over the authenticated tape, scored on-chain | CCData Exchange Benchmark, CoinMarketCap liquidity score, Kaiko | Rating agencies score *self-reported* API data. Scoring a witnessed log that cannot be selectively edited is a categorically stronger claim | gonum, EigenLayer eigensdk-go/devkit (optional AVS), idea 1's log | ~85% | 3 | 3 | 4 | Fits; weak standalone | **3** |
| 8 | **Compliance as a protocol module** — TRISA Travel Rule + sanctions screening enforced at the settlement boundary | TRISA/Envoy, TRP, Notabene, Sumsub, Veriscope | No reference implementation wires Travel Rule *into* an exchange's settlement gate, and none produce a privacy-preserving compliance receipt | trisacrypto/trisa (Go, gRPC, IVMS101), opensanctions/yente | ~80% | 3 | 3 | 3 | Fits easily | **3** |
| 9 | **Agent-facing exchange** — x402 per-request market data and orders, with capability-scoped revocable agent credentials | x402 / Circle Nanopayments, AgentKit, Router402, MCPay.fun | Not "an agent that trades" but *revocable spend-and-scope capabilities* enforced in middleware, with abuse provable from the payment log | x402-foundation/x402 Go SDK, Coinbase CDP, MCP | ~85% | 2 | 4 | 3 | Very easy | **2** |
| 10 | **Non-custodial hybrid CLOB** — off-chain matching, on-chain escrow, fraud proofs | dYdX v3, Loopring, Renegade, Hyperliquid, DeepBook, Zebra | Honestly: very little. This is the most-cloned architecture in the space | Foundry, OpenZeppelin, EIP-712 | ~70% | 1 | 3 | 4 | Tight | **1** |

---

## 4. Detailed analysis — ideas 1 to 5

### Idea 1 — Exchange Transparency Log ("Certificate Transparency for matching engines")

**1. What existing problem does it solve?**

There is no way for an outsider — user, auditor or regulator — to check that a centralized matching
engine followed its own published rules. This is not a hypothetical. At Sam Bankman-Fried's trial,
FTX co-founder Gary Wang
[testified](https://www.theverge.com/2023/10/6/23906899/ftx-alameda-sam-bankman-fried-trial-gary-wang-testimony)
that an `allow_negative` database column added on 31 July 2019 exempted Alameda from balance checks,
that a later change exempted Alameda from auto-liquidation, and — directly relevant here — that
Alameda **"could place orders faster than other users."** The SEC complaint describes the resulting
line of credit as "virtually unlimited." None of this was detectable from outside, and none of it
would have been caught by Proof of Reserves, because the balance sheet is not where the misconduct
lived. It lived in the engine.

**2. What already exists?**

- Proof of Reserves at [Binance (V3: 15-minute updates, zk-SNARK liabilities proof, open-sourced
  toolkit)](https://blocklr.com/news/binance-proof-reserves-v3-real-time-merkle/),
  [Kraken](https://www.kraken.com/proof-of-reserves) (longest-running program, third-party
  accountant, Merkle leaf IDs), OKX (monthly, zk-STARK).
- Third-party exchange ratings: CCData Exchange Benchmark, CoinMarketCap liquidity scores, Kaiko —
  all built by scraping the exchange's own public API.
- In a different domain entirely, the transparency-log pattern is mature and battle-tested:
  [Certificate Transparency](https://certificate-transparency.org), [Google
  Trillian](https://github.com/google/trillian), [Sigstore Rekor](https://github.com/sigstore/rekor),
  and the tile-based logs behind Rekor v2 / [trillian-tessera](https://github.com/transparency-dev/trillian-tessera).

**3. What gap still exists?**

PoR answers "does the exchange hold what it owes, right now?" It says nothing about *how trades were
executed*. No exchange publishes an append-only, externally witnessed log of order events with
per-user inclusion proofs. The rating agencies can't fill the gap because they consume data the
exchange chooses to emit and can silently revise. Nobody applies the CT toolchain — signed tree
heads, consistency proofs, independent witnesses to prevent split views — to market conduct.

**4. Why would judges find this interesting?**

It reframes a well-worn topic. Everyone at a blockchain hackathon has seen "proof of reserves."
Almost nobody has seen "proof that the matching engine didn't cheat," and the FTX code testimony
makes the motivation concrete in one sentence. It's also the rare project whose demo shows the
system *catching* something rather than working.

**5. What OSS to integrate?**

`google/trillian` or `transparency-dev/trillian-tessera` for the Merkle log; the
[C2SP tlog-witness](https://c2sp.org) checkpoint format and a second witness process you run
yourself; a small Solidity checkpoint anchor contract, or
[Hedera Consensus Service](https://hedera.com/service/consensus-service/) if the sponsor lineup
favours it (HCS gives you fair ordering plus a nanosecond consensus timestamp and a running hash,
which is a nice property for an *intake* log specifically); OpenTelemetry for the ops narrative.

**6. What stays unchanged?**

`orderbook/orderbook.go` in full — all 344 lines, untouched. The REST routes, the `Order`/`Match`
types, the market maker, the client, the Ganache settlement path. You add an interface call at three
places in `server.go`.

**7. What new modules do you build?**

- `log/` — event schema (`OrderAccepted`, `OrderCancelled`, `Matched`, `BalanceChanged`), canonical
  serialization, Trillian client, checkpoint signer.
- `witness/` — an independent process that co-signs checkpoints and screams on a split view.
- `anchor/` — checkpoint → chain (or HCS topic).
- `verifier/` — the centrepiece. A standalone Go CLI that replays the log and checks invariants:
  price-time priority holds, no order has a timestamp earlier than the checkpoint it should have
  landed in, no account trades through a better resting price, no account is exempt from balance
  checks, no self-matching. Emits a machine-readable violation report.
- `inclusion/` — `GET /proof/:orderID` returning a Merkle inclusion proof, plus a client verify
  command.

**8. Difficulty for 24–48 hours?**

Comfortable. Trillian is heavier than you need — if time is short, implement the Merkle log directly
(a tile-based append-only log is ~200 lines of Go) and keep Trillian as the "production path" slide.
The verifier's invariant checks are ordinary Go and are where your time should go. The witness is a
second binary that stores the last checkpoint and compares.

**9. Demo**

1. A judge places an order from the CLI. You return an inclusion proof and verify it offline.
2. Run `verifier` over the live log — all green.
3. Reveal a hidden `vip: true` flag on one account (deliberately modelled on `allow_negative`) that
   lets it jump the price-time queue. Place two orders. The verifier goes red within one checkpoint
   and prints the exact pair of orders that violated priority, with proofs.
4. Then attack the log itself: make the exchange serve a doctored history to the verifier. The
   witness's signed checkpoint doesn't match, and the split view is detected.

Step 3 and step 4 are two distinct "oh" moments in under three minutes.

**10. Likely Q&A**

- *"What stops the exchange just not logging an order?"* Nothing, alone — and you should say so.
  Omission is caught by users holding a signed receipt from order submission that must appear in a
  later checkpoint; that's the same non-repudiation trick as SCTs in Certificate Transparency.
- *"Why not just put the orderbook on-chain?"* Throughput and privacy. This is the design point of
  the whole hybrid-exchange category.
- *"Isn't this just PoR?"* No — PoR is a balance-sheet snapshot; this covers execution conduct.
  Have the FTX "faster order placement" quote ready.
- *"Who runs the witnesses?"* Anyone. Demonstrate with two. Reference the CT witness ecosystem.
- *"What's the performance cost?"* Measure it. Have a number for orders/sec with and without logging.

---

### Idea 2 — Bybit-proof settlement pipeline

**1. Problem.** The single largest crypto theft in history — approximately $1.46B from Bybit in
February 2025 — was not a cryptography failure. A compromised Safe{Wallet} interface displayed a
benign transfer while the bytes sent to the signers' Ledgers changed the `operation` field from `0`
(call) to `1` (delegatecall), replacing the wallet implementation
([CertiK analysis](https://www.certik.com/blog/bybit-incident-technical-analysis)). The signatures
were valid; the intent was not. The gap between "what is displayed" and "what is executed" is the
whole attack surface. And note where Anthony's exchange sits: `server.go` holds users' raw ECDSA
private keys in a map and calls `transferETH` with no policy, no simulation and no review. You are
demoing the fix on a system that has the exact weakness.

**2. Existing.** Fireblocks and [DFNS](https://dfns.co/article/the-bybit-safe-hack) sell policy
engines with intent-based signing (closed source). Safe has Transaction Guards. Tenderly and
Blockaid do simulation. [EIP-7730](https://blog.trailofbits.com/2025/08/27/implement-eip-7730-today/)
standardizes clear signing so hardware wallets can render human-readable intent.

**3. Gap.** These are separate products, and critically the simulation result is *advisory* — it's
shown to a human who may or may not read it. Nothing cryptographically binds "the transaction I
simulated and approved" to "the bytes that get signed." There's no open-source, self-hostable
implementation of that binding, and no attested audit trail of the policy decision itself.

**4. Why judges care.** You can point at a named $1.46B loss, explain the one-field change that
caused it, and then block that exact historical transaction live. Security judges will immediately
recognize this as the real threat model rather than an invented one.

**5. OSS.** [Open Policy Agent](https://www.openpolicyagent.org) (Rego) for the policy engine;
go-ethereum or Foundry's `anvil` for forked-state simulation; `bnb-chain/tss-lib` for threshold
ECDSA; AWS Nitro Enclaves (`aws-nitro-enclaves-nsm-api`) or [Phala
dstack](https://github.com/Phala-Network/dstack) for the signing enclave; Sigstore for the build
chain; EIP-7730 JSON descriptors for rendering.

**6. Unchanged.** Orderbook, REST API, users, trades, market maker — everything. You replace the
`transferETH` call inside `handleMatches` and add a withdrawal endpoint.

**7. New modules.**
- `intent/` — typed withdrawal/settlement intents (`{from, to, asset, amount, reason}`), never raw
  calldata from the client.
- `policy/` — Rego bundle: destination allowlists, per-window velocity caps, dual control above a
  threshold, sanctions check.
- `simulate/` — fork state, execute the *actual* calldata, extract the state diff (storage writes,
  balance deltas, logs), and flag anomalies: delegatecall to an unknown target, a write to slot 0 of
  a proxy, a counterparty contract deployed in the last N days.
- `signer/` — runs in the enclave; recomputes the calldata from the intent, refuses to sign unless
  `hash(intent) == hash(calldata)` and the attached simulation report hash matches; threshold-signs.
- `receipt/` — attested decision record appended to the log from idea 1.

**8. Difficulty.** Fits 48 hours, but simulation is the schedule risk. Timebox it: `anvil` fork plus
`debug_traceCall` gets you the state diff without writing an EVM. Get the intent → policy → refuse
path working end to end *first*, then add simulation, then add the enclave. If the enclave doesn't
land, ship it with a plain signer and present attestation as the next step — the intent-binding is
the novel part, not the TEE.

**9. Demo.** Load the real Bybit attack calldata (`0x46deef0f...`) into your pipeline against a
forked mainnet at the pre-attack block. The simulation reports "implementation slot overwritten;
delegatecall to a contract deployed 3 days ago; zero-value call with non-empty calldata." The policy
engine rejects. Then run the *legitimate* transfer the signers thought they were approving — it
passes, gets signed, settles. Then the killer: tamper with the calldata after policy approval, and
the enclave refuses because the intent hash no longer matches.

**10. Q&A.** *"What if the policy engine itself is compromised?"* — that's why the decision is
attested and logged, and why signing recomputes the calldata independently. *"MPC vs. TEE?"* — they
defend different things; MPC removes the single key, the TEE removes the trusted operator host.
*"Doesn't Fireblocks do this?"* — yes, expensively and opaquely; name the difference (open source,
self-hostable, verifiable decisions). *"How do you handle contract upgrades that legitimately use
delegatecall?"* — allowlist by measured target, not by opcode.

---

### Idea 3 — Attested matching engine with an end-to-end chain to source

**1. Problem.** "Trust me, this is the code we run." Every claim a centralized venue makes about
fairness rests on an unverifiable assertion about which binary is executing.

**2. Existing.** [Silhouette](https://docs.silhouette.exchange/architecture/tee) runs its matching
engine in AWS Nitro Enclaves on Marlin and verifies PCR0 against the AWS root — though its own docs
note attestation documents are currently "available on request" with self-service verification
"under development." Ondo Network launched an SGX-based execution layer in July 2026 with an
attestor quorum. Renegade, Zebra (HackMoney 2026), and Phala dstack all operate in this space.

**3. Gap.** Everyone attests the *enclave*. Almost nobody closes the loop back to the *source
commit*. Phala's own chain-of-trust checklist lists "Sigstore Integration (TODO): Link Docker images
to GitHub source via transparency logs" as unimplemented, and its verification checklist has an item
"image digests link to audited source code" that is left to the operator. So the honest state of the
art is: you can prove *some* binary with hash X is running, but not that X was built from the code
you audited.

**4. Why judges care.** It's the software-supply-chain argument applied to financial infrastructure,
and it lands hard in a cybersecurity track. It's also the idea that best matches your existing
skills — Docker, Kubernetes, GitHub Actions, Go, CLI tooling.

**5. OSS.** cosign / fulcio / rekor (Sigstore), `slsa-framework/slsa-github-generator`, Go
reproducible builds (`-trimpath`, `-buildvcs`, pinned toolchain), Phala dstack + dstack-verifier or
Nitro Enclaves + nsm, `sigstore/policy-controller` as a Kubernetes admission controller, and a small
`EngineRegistry` contract holding the allowed measurement.

**6. Unchanged.** All application code. This idea changes *how the same code is built, deployed and
proved* — the biggest reuse percentage of any idea here.

**7. New modules.** A hardened `Dockerfile` and reproducible-build CI; the `EngineRegistry` contract
plus governance for adding a measurement; `GET /attestation` on the exchange returning quote, event
log and VM config; enclave-signed order acknowledgements; and a `verify` CLI that walks the chain
receipt → enclave key → quote → compose hash → Rekor entry → GitHub commit and refuses to trade if
any link breaks.

**8. Difficulty.** The code is easy; the hardware is the risk. Secure TDX or Nitro access *before*
the event, or use Phala Cloud. Have a fallback that produces the full chain with a mocked quote so
the demo still works if the hardware doesn't.

**9. Demo.** Trade normally; the client shows a green chain of custody all the way to a GitHub commit
hash the judges can open in a browser. Then deploy a "patched" engine with a hidden favouritism flag.
The measurement changes, it isn't in the registry, the admission controller refuses to schedule it,
and the client refuses to send orders. The exchange is *unable* to run unaudited code.

**10. Q&A.** *"TEEs get broken — SGX has a long CVE history."* Agree openly; argue defence in depth
and that the registry plus transparency log still constrains the operator. *"Who governs the
registry?"* Show the contract. *"Are Go builds actually reproducible?"* Demonstrate it — build twice,
diff the digests.

---

### Idea 4 — Sealed-bid frequent batch auction

**1. Problem.** Continuous limit order books create a structural speed race. Budish, Cramton and Shim
([HFT arms race](https://ericbudish.org/files/Quantifying-the-High-Frequency-Trading-Arms-Race.pdf),
also [BIS WP 955](https://www.bis.org/publ/work955.pdf)) measured the latency-arbitrage tax at
0.42–0.53 bps against an effective spread of just over 3 bps, implying market designs that eliminate
it would cut investors' cost of liquidity by ~17%. In crypto the same dynamic shows up as colocation
and API-tier advantages.

**2. Existing.** IEX's 350μs speed bump; frequent batch auctions as proposed by BCS; CoW Protocol's
batch auctions with uniform clearing prices; Injective's on-chain FBA; Shutter's threshold-encrypted
mempool live on Gnosis and, per its roadmap, coming to Ethereum PBS via Primev.

**3. Gap.** These exist separately, and no one has shown FBA plus encrypted order flow inside a
CEX-style engine with a *measured* before/after on the same order tape. The economics argument is
usually asserted, not demonstrated.

**4. Why judges care.** It's the only idea here with a hard number on screen. Showing a sniper bot's
P&L collapse from a positive number to approximately zero is a more persuasive three minutes than
any architecture diagram.

**5. OSS.** [Shutter](https://github.com/shutter-network/rolling-shutter) (Go, threshold encryption
with keypers) or drand's `tlock` for timelock encryption if you want less infrastructure; plus idea
1's log to publish the clearing computation.

**6. Unchanged.** `Orderbook`, `Order`, `Limit`, `Match`, users, trades, settlement, REST surface.

**7. New modules.** `batch/` — a scheduler that accumulates encrypted orders for an interval,
requests the decryption key at close, computes the uniform clearing price (the crossing point of
aggregate demand and supply), and executes at a single price; `crypto/` — the encrypt/decrypt path;
`sim/` — a sniper bot and a market maker so you can generate the comparison; `metrics/` — realized
spread, sniping P&L, and adverse selection cost.

**8. Difficulty.** The batch clearing function is straightforward (sort, accumulate, find the cross).
Threshold encryption infrastructure is the risk — start with `tlock`/drand, which needs no keypers
you have to run, and mention Shutter as the decentralized path.

**9. Demo.** Split screen. Left: continuous mode, sniper bot picks off stale quotes, its P&L climbs,
the maker widens. Right: same tape, batch mode, sniper P&L flatlines and the spread tightens. Then
show that during a batch nobody — including the operator — could read the orders, because the
decryption key didn't exist yet.

**10. Q&A.** *"Why not just charge for latency?"* Because that monetizes the problem rather than
removing it. *"What batch interval?"* BCS argue 100ms; explain the latency/fairness trade-off.
*"Keyper collusion?"* Real, and it's why the log from idea 1 matters — post-decryption everything is
auditable. *"Does uniform pricing hurt makers?"* Show your realized-spread numbers.

---

### Idea 5 — Continuous proof-of-liabilities with an on-chain solvency circuit breaker

**1. Problem.** Proof of Reserves is a snapshot, and everyone knows it can be gamed by borrowing
around the snapshot. In 2026 the Zondacrypto collapse in Poland — hot wallet reserves falling 99.7%
— was a live demonstration that periodic PoR without continuous monitoring is not enough. Binance's
move to 15-minute PoR V3 updates was an explicit response to the snapshot criticism.

**2. Existing.** [Summa](https://github.com/summa-dev/summa-solvency) from PSE (Halo2 zk prover,
Merkle sum tree over liabilities, Solidity verifier, Rust backend, Apache-2.0/MIT); Binance's
open-sourced zk-SNARK PoR toolkit; [Chainlink Proof of
Reserve](https://chain.link/proof-of-reserve) with `SecureMintPolicy`, which already implements the
"reject if supply would exceed verified reserves" pattern for token minting.

**3. Gap.** PoR today is an artifact published *for humans*. It's a PDF and a webpage. No exchange
wires its own solvency proof into its own control plane, so a solvency breach doesn't stop anything —
it just becomes news later. Chainlink's SecureMint does exactly this for *minting*; nobody does it
for *withdrawals at a custodial venue*.

**4. Why judges care.** It's a well-understood problem with an obvious-in-hindsight fix, and it
inverts the usual framing: instead of proving solvency to reassure users, you make insolvency
mechanically unable to continue.

**5. OSS.** summa-solvency (use it as-is; don't write Halo2 circuits at a hackathon), the Chainlink
PoR/SecureMint pattern as a design template, OpenZeppelin, Foundry.

**6. Unchanged.** Orderbook, matching, REST, users, trades.

**7. New modules.** `ledger/` — the balance ledger Anthony's version lacks (you need this anyway);
`solvency/` — recompute the Merkle sum tree every N trades or T seconds and publish the root;
`contracts/SolvencyGate.sol` — halts withdrawals if `reserves < liabilities` or the root is older
than a staleness threshold; `client proof` — per-user inclusion proof verification.

**8. Difficulty.** Fits, provided you treat Summa as a dependency. The ledger is the unglamorous work
and it's on the critical path.

**9. Demo.** Show a user verifying their own balance is included in the published root. Then, live,
move funds out of the hot wallet — simulating the Zondacrypto scenario. Within one block the gate
contract flips, withdrawals freeze, and a red banner appears. The user's inclusion proof still
verifies, so they can prove exactly what they're owed to a receiver.

**10. Q&A.** *"How do you prove the reserve addresses are yours and unencumbered?"* Signed
address-ownership messages, and be honest that encumbrance is the unsolved part — Kraken's own
disclosure lists it as a shortcoming. *"Proof generation cost at scale?"* Give your measured numbers
and cite Binance's 15-minute cadence as the industry reference point. *"Who can un-halt it?"* Show
the governance path.

---

## 5. Ideas 6 to 10, condensed

### 6. Cross-venue freeze network

Real problem: after the Bybit theft, laundering began within minutes, while freezing is a manual,
private, bilateral process (a Tether freeze, a Binance compliance email). Existing: Chainalysis and
TRM alerting, OFAC lists, informal exchange security group chats. Gap: no open protocol for
propagating a *challengeable* freeze claim, and no accountability for false positives. Innovation:
signed freeze intents gossiped over libp2p, each backed by a bond, with a challenge window — freeze
first, slash the claimant if the claim was wrong. Unchanged: everything except the withdrawal gate.
New: `gossip/`, `freeze/` policy hook, bond contract. Effort: fits, but you must run two exchange
instances to demo it. Demo: hack venue A, watch venue B freeze the destination address before the
attacker's second hop, then show a bad-faith freeze getting slashed. Q&A will hammer censorship
resistance and who gets to freeze — have a real answer, because "an open freeze protocol" is a
double-edged idea and judges will notice.

### 7. Market-integrity oracle

Real problem, well quantified: Cong, Li, Tang and Yang's [Crypto Wash
Trading](https://www.nber.org/papers/w30783) (Management Science, 2023) estimates wash trades average
over 70% of reported volume on unregulated exchanges — mean 77.5%, median 79.1% — using Benford's
law on first significant digits, size-rounding clustering and power-law tail tests. Existing: CCData
Exchange Benchmark, CoinMarketCap liquidity scores. Gap: those score self-reported API data an
exchange can shape. Innovation: run the same published statistical tests over the *witnessed* log
from idea 1 and post a signed integrity score on-chain, optionally as an EigenLayer AVS
(`eigensdk-go`, `devkit-cli`, Hourglass) so operators stake on the result. Unchanged: everything.
New: `integrity/` (the three tests), a scoring service, an on-chain publisher. Demo: run the tests
against a clean tape and against one you've salted with wash trades; the score drops. Weak as a
standalone project — pitch it as a module of idea 1.

### 8. Compliance as a protocol module

Real problem: the EU Transfer of Funds Regulation drops the Travel Rule threshold to zero in 2026 and
FATF R16 is enforced in 70+ jurisdictions, but compliance tooling is priced for large VASPs.
Existing: [TRISA](https://github.com/trisacrypto/trisa) — and note it is a Go/gRPC reference
implementation with IVMS101 message definitions and an open-source node called Envoy, which makes it
an unusually good fit for your stack — plus TRP, Notabene, Sumsub, Veriscope; and
[yente](https://github.com/opensanctions/yente) (MIT) for self-hosted sanctions and PEP screening.
Gap: no reference implementation embeds Travel Rule into an exchange's *settlement gate*, and today
compliance means handing PII to a counterparty with no verifiable record that screening occurred.
Innovation: settlement blocks until a TRISA secure envelope is exchanged and screening returns
clean, and the compliance *decision* (not the PII) is committed to the transparency log so a
regulator can verify without seeing customer data. Unchanged: everything above settlement. New:
`travelrule/`, `screening/`, a settlement gate. Fits easily. Strong for a RegTech or enterprise
track; less exciting at ETHGlobal, where "compliance" is not a crowd-pleaser.

### 9. Agent-facing exchange

Existing and crowded: x402 / Circle Nanopayments, AgentKit, Router402, MCPay.fun. The data says the
agent edge is gone at general events — nearly one in seven recent projects is an agent. If you go
here, do *not* build "an agent that trades." The uncrowded angle is the security one: **capability-
scoped, revocable credentials for autonomous traders**, where every market-data call and order is
paid per-request via x402, each agent holds a signed capability (max notional, allowed markets, rate
limit, expiry) that can be revoked on-chain, and misbehaviour is provable from the payment log
because payment and authorization are the same artifact. Unchanged: everything; this is pure
middleware. OSS: the [x402 Go SDK](https://github.com/x402-foundation/x402/tree/main/go). Very easy
to build. Good sponsor-prize fishing, poor odds at overall finalist.

### 10. Non-custodial hybrid CLOB

Off-chain matching, on-chain escrow, EIP-712 signed intents, fraud proofs. Existing: dYdX v3,
Loopring, Renegade, Hyperliquid, DeepBook, and Zebra at HackMoney 2026. The gap is small and the
category is the most cloned in the space — this is the cross-chain-swap trap in a different costume.
Listed for completeness; don't build it.

---

## 6. Recommendation: the top 3

### First choice — Idea 1, Exchange Transparency Log

Build this as the spine. It has the best ratio of novelty to effort, it leaves the matching engine
completely untouched (~85% reuse), and the problem statement survives the "don't invent fake
problems" test better than anything else here: Proof of Reserves demonstrably exists and
demonstrably does not cover execution conduct, and FTX's `allow_negative` flag and Alameda's faster
order placement are court-documented proof that conduct is where the fraud lived.

What makes it stand out against a typical submission: most blockchain hackathon projects demo a
happy path. This one demos a *detection*. You show the system working, then you cheat, and the
verifier catches you with a cryptographic proof — and then you attack the log itself and an
independent witness catches the split view. Two distinct reveals in three minutes, on a topic judges
haven't seen forty times.

### Second choice — Idea 2, Bybit-proof settlement

Best single demo in the list, and the strongest fit for a *cybersecurity* judging panel specifically.
Replaying the actual $1.46B Bybit calldata and watching your pipeline reject it is the kind of moment
that gets a project remembered. The technical claim is precise and defensible: nothing today
cryptographically binds the simulated-and-approved intent to the bytes that get signed, and that gap
is exactly what cost Bybit the money.

It also has a natural story arc with your starting point. Anthony's exchange holds raw private keys
in a Go map and calls `transferETH` with zero checks. "Here is the naive version everyone builds;
here is what happened to the people who shipped it; here is the fix" is a genuinely good three
minutes.

### Third choice — Idea 3, Attested matching engine

Pick this if the event has a confidential-computing or supply-chain sponsor, or if you want the
project that best showcases the stack you're already learning — Docker, Kubernetes, GitHub Actions,
Go, CLI. The differentiation is specific and checkable: TEE exchanges attest the enclave, but the
link from enclave measurement back to an audited source commit is left as an exercise, and Phala's
own documentation lists that Sigstore linkage as a TODO. Closing that loop, and then demoing a
Kubernetes admission controller physically refusing to schedule an unregistered engine build, is a
sharper claim than "our orderbook is private" — which, per Zebra at HackMoney 2026, is already being
built.

### How they fit together

These three aren't alternatives so much as layers of one product: *a centralized exchange you don't
have to trust*. Idea 3 proves which code is running, idea 1 proves that code behaved, idea 2 proves
the money only moves as approved. If you have a strong team, build idea 1 as the core and add idea
2's intent-binding as the second demo beat — they share the event log, so the marginal cost is low.
If you're solo or the team is small, build idea 1 alone and do it thoroughly; a working verifier that
catches a real violation beats three half-integrated modules every time.

### Two warnings

**Avoid the saturation trap.** The evidence on this is unusually clear: cross-chain atomic swaps are
the worst-performing category in 8,200 projects precisely *because* a big sponsor bounty attracted
217 clones. If the event you enter posts a large TEE-privacy or agent bounty, expect a crowd, and
expect to need a sharper claim than the crowd's.

**Fix the baseline honestly.** Anthony's engine uses `float64` for prices and has no persistence.
Judges who trade will notice the floats. Switching to integer minor units is a small change to
`orderbook.go` and removes an easy line of attack in Q&A — do it before the event, not during.

---

## 7. Source index

Hackathon patterns:
[8,200-project analysis](https://simbro.medium.com/what-8-200-hackathon-projects-reveal-about-what-actually-wins-f105346ec97c) ·
[dataset](https://github.com/orbmis/hackathon-analysis) ·
[ETHGlobal Prague 2025 recap](https://ethglobal.medium.com/ethglobal-prague-2025-where-cypherpunks-came-to-build-04d73fa4fc64) ·
[Arc track at Cannes 2026](https://www.arc.io/blog/meet-the-arc-track-winners-from-ethglobal-cannes-hackathon-and-what-we-learned) ·
[Router402](https://github.com/feyyazcigim/router402) ·
[Zebra](https://github.com/joeloffbeat/zebra)

Incidents and research:
[Gary Wang testimony on `allow_negative`](https://www.theverge.com/2023/10/6/23906899/ftx-alameda-sam-bankman-fried-trial-gary-wang-testimony) ·
[Bybit technical analysis (CertiK)](https://www.certik.com/blog/bybit-incident-technical-analysis) ·
[DFNS on the Bybit Safe hack](https://dfns.co/article/the-bybit-safe-hack) ·
[Crypto Wash Trading (NBER 30783)](https://www.nber.org/papers/w30783) ·
[Quantifying the HFT arms race](https://ericbudish.org/files/Quantifying-the-High-Frequency-Trading-Arms-Race.pdf) ·
[BIS WP 955](https://www.bis.org/publ/work955.pdf) ·
[Verifiable sequencing rules](https://arxiv.org/abs/2209.15569)

Existing products:
[Kraken PoR](https://www.kraken.com/proof-of-reserves) ·
[Binance PoR V3](https://blocklr.com/news/binance-proof-reserves-v3-real-time-merkle/) ·
[Chainlink PoR & SecureMint](https://chain.link/proof-of-reserve) ·
[Silhouette TEE architecture](https://docs.silhouette.exchange/architecture/tee) ·
[Ondo Network](https://www.mexc.co/crypto-pulse/article/fast-and-private-like-a-cex-verifiable-like-defi-132271)

Open source to integrate:
[Trillian](https://github.com/google/trillian) ·
[trillian-tessera](https://github.com/transparency-dev/trillian-tessera) ·
[Rekor](https://github.com/sigstore/rekor) ·
[Summa](https://github.com/summa-dev/summa-solvency) ·
[Shutter](https://github.com/shutter-network/rolling-shutter) ·
[Phala dstack](https://github.com/Phala-Network/dstack) ·
[dstack chain of trust](https://docs.phala.com/phala-cloud/attestation/chain-of-trust) ·
[Nitro Enclaves attestation](https://docs.aws.amazon.com/enclaves/latest/user/set-up-attestation.html) ·
[TRISA](https://github.com/trisacrypto/trisa) ·
[yente](https://github.com/opensanctions/yente) ·
[x402 Go SDK](https://github.com/x402-foundation/x402/tree/main/go) ·
[eigensdk-go](https://github.com/Layr-Labs/eigensdk-go) ·
[Hedera Consensus Service](https://hedera.com/service/consensus-service/) ·
[OPA](https://www.openpolicyagent.org)
