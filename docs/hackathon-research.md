# Hackathon Research: Building on Anthony GG's Crypto Exchange

**Track:** Blockchain & Cybersecurity
**Constraint:** ~80% of Anthony GG's "Crypto Exchange in Go" architecture stays intact; ~20% is the innovation.

---

## 1. What is actually winning at hackathons right now

Patterns extracted from recent winner lists (ETHGlobal Cannes/Buenos Aires/HackMoney 2025–26, Chainlink Chromion 2025, Solana Colosseum Cypherpunk 2025, and sponsor-track results):

| Pattern | Evidence |
|---|---|
| **AI agents as primary users of financial infra** | At ETHGlobal Cannes (Arc track), 40% of all submissions used x402/Circle Nanopayments and 4 of 6 winners built their core value prop around agent-to-agent micropayments. Solana Cypherpunk stablecoin track was won by MCPay (MCP + x402). ETHGlobal now runs dedicated "Open Agents" hackathons. |
| **Verifiability as the product** | TEE- and zk-verified execution ("vApps") is the dominant serious-infra theme: KalqiX (zk-proven CLOB via SP1), Aphotic (TEE dark pool on Aleo), Paradex (STARK settlement), zkx402 winning at ETHGlobal BA. Judges reward projects that can state a precise trust model. |
| **Prediction markets keep winning** | Capitola (prediction-market meta-aggregator) won the Solana consumer track; JetLagged (flight-delay markets) won at ETHGlobal Buenos Aires; Fora (chat-based prediction protocol) placed 3rd. |
| **RWA / tokenization with compliance** | Chainlink Chromion paid a dedicated $25k RWA sub-track (Yieldx, Spout Finance); Solana RWA track won by Autonom (RWA oracle). |
| **Developer/infra tooling with great demos** | Seer (transaction debugger) won the Solana infrastructure track — observability and debugging tools win when the demo is visceral. |
| **Live, working deployments over slideware** | Every recap emphasizes mainnet/testnet-deployed, end-to-end working demos. A real matching engine handling real load is itself a differentiator, because most hackathon teams cannot build one in 48h — you'll already have one. |

**The meta-lesson:** the winning formula is *real working system + one precisely-articulated trust/security property + an adversarial live demo* (break the system on stage, catch it live). That maps perfectly onto "reuse Anthony's exchange, add a 20% security innovation."

---

## 2. Baseline: what Anthony GG's exchange gives you

- Go matching engine with price-time priority (limit + market orders)
- In-memory central limit order book (CLOB)
- JSON REST API (Echo)
- User accounts holding Ethereum private keys
- On-chain settlement via `go-ethereum` against a local node (Ganache/Anvil)
- A market-maker bot (reusable as load generator *and* attack bot)

Everything below treats this as the fixed 80%.

---

## 3. Deep dives: the top 3 ideas

### Idea 1 — "Glass-Box Exchange": a tamper-evident, provably fair matching engine

Retrofit a Certificate-Transparency-style append-only log onto the exchange: every order accept, cancel, and match is appended as a canonical event to a Merkle log; signed tree heads are checkpointed on-chain; an independent auditor CLI replays the event stream through the same deterministic engine and verifies (a) inclusion proofs and (b) that price-time priority was actually respected.

1. **Problem it solves.** CEX matching engines are black boxes. This is not a fake problem: FTX's engine had a hidden `allow_negative` exemption for Alameda (documented in court filings); exchanges are routinely accused of preferential access and front-running user flow, and users have no way to verify that the published trade feed reflects fair matching. Today's answer is "trust us" plus, at best, a monthly reserves attestation.
2. **What exists.** Production attempts all build *entirely new venues*: KalqiX (zk-proves matching batches with SP1), Aphotic/Unyfy (TEE dark pools with remote attestation), Paradex (off-chain engine + STARK settlement). In the transparency-log world: Trillian/Trillian-Tessera, Sigstore Rekor, Certificate Transparency — proven at internet scale but never applied as a *retrofit layer* to an order-matching engine.
3. **The gap.** zk-proving a full matching engine is expensive (Summa's analysis puts Binance's PoR-style circuit at ~$1,000 of machine time per run; proving a live engine is harder still) and TEEs require hardware trust. Nobody ships the pragmatic middle: a CT-style tamper-evident log + deterministic replay that runs at line rate and detects misbehavior after the fact. That is exactly how the web fixed rogue certificate authorities — misissuance wasn't prevented, it was made *detectable*, which changed CA behavior. Applying that model to matching engines is a genuinely fresh angle.
4. **Why judges care.** It transplants a proven cybersecurity primitive (CT logs) into finance; the trust model is honest and precisely stated ("tamper-evident, not tamper-proof"); and the demo is adversarial and live. Judges are tired of "trustless" claims; a team that says "here is exactly what an evil operator can and cannot get away with" stands out.
5. **OSS to integrate.** Trillian-Tessera (or a ~300-line Merkle tree in Go — defensible either way), Sigstore-style signed tree heads, `go-ethereum` (already in the stack) to checkpoint roots on Anvil, OpenTelemetry for engine instrumentation.
6. **Unchanged (~85%).** Order book, matching engine, REST API, users, settlement, market-maker bot.
7. **New modules.** (a) Event-sourcing hook emitting canonical signed events from the engine; (b) Merkle log service + inclusion/consistency proof API; (c) on-chain checkpoint publisher; (d) auditor CLI that replays the log through the engine binary and diffs outcomes; (e) an `--evil` engine flag (queue-jump a favored account) for the demo.
8. **Difficulty (24–48h).** Moderate. The Merkle log is a day of work. The real risk is replay determinism (Go map iteration order, timestamps) — solvable by making the event log the single source of ordering. No zk, no TEE, no external infra needed.
9. **Live demo.** Split screen: exchange under bot load; auditor CLI streaming green "verified" checks with on-chain root checkpoints. Flip `--evil` — the engine silently gives one account queue priority. Within seconds the auditor turns red and prints the exact order pair proving the violation, with a Merkle proof anyone can check against the on-chain root. The exchange cannot rewrite history without breaking log consistency.
10. **Likely Q&A.** *"What stops you logging fake events?"* — The log is a public commitment; users hold signed order receipts with inclusion proofs, so omission and reordering are detectable by replay. *"Why not zk?"* — Cost and 48h feasibility; CT-style detection changed CA behavior without prevention, same theory here; zk is the stated roadmap. *"Privacy?"* — Log commitments/hashes, not plaintext orders.

### Idea 2 — Open-source real-time trade surveillance sidecar ("SMARTS for the rest of us")

Stream every order/cancel/trade into Redpanda; a Go detection service runs published wash-trading and spoofing detectors in real time; Grafana dashboard + alert API; attack bots demonstrate detection live.

1. **Problem it solves.** Fake volume and manipulation are endemic — the 2019 Bitwise report to the SEC found ~95% of reported BTC volume on unregulated exchanges was fake; Forbes (2022) found more than half of reported volume was wash-traded. Meanwhile MiCA (Title VI market-abuse provisions) now legally obliges venues operating in the EU to have detection arrangements. Small and mid-size venues have no affordable option.
2. **What exists.** Nasdaq SMARTS (50+ exchanges, 190+ banks/regulators) and Solidus Labs HALO — enterprise, closed-source, expensive. Open source: Wash-Trade-Scanner (on-chain DEX data only, post-hoc), Orbix (Uniswap pools). Nothing open source operates *venue-side* on private order flow in real time.
3. **The gap.** The enterprise tools' entire advantage is access to private data — account IDs, cancels, full order-book context. An exchange operator has that data natively. There is no open-source engine that consumes it. You'd be building the missing category: an embeddable surveillance sidecar any venue can run.
4. **Why judges care.** It is cybersecurity-track native (detection engineering, alerting, adversarial testing); it has a regulatory tailwind you can cite chapter-and-verse; and the demo is you attacking your own exchange and catching yourself in real time — the most memorable demo format that exists.
5. **OSS to integrate.** Redpanda (Kafka-API-compatible, single binary — ideal for a hackathon) for the event stream; OpenTelemetry + Prometheus + Grafana for dashboards; detectors implemented from published research: position-neutral cycle detection (Victor & Weintraud, WWW '21), order-to-trade-ratio and cancel-near-touch spoofing heuristics, self-match detection.
6. **Unchanged (~85–90%).** Everything. Surveillance is a pure sidecar; the only engine change is an event-producer hook (shared with Idea 1).
7. **New modules.** Event producer → Redpanda topics; detection service with 3–4 windowed detectors; alert API; Grafana dashboard; two attack bots (a 4-account wash-trading ring and a spoofer) — both are small mutations of Anthony's market-maker bot.
8. **Difficulty (24–48h).** Low-to-moderate — the highest "fully working demo" confidence of any idea here. Detectors are windowed aggregations over a stream; extremely Go-friendly; no chain dependencies beyond what the exchange already has.
9. **Live demo.** Organic bot traffic flowing green. Launch the wash ring: the trade-graph visualization lights up the 4-account cycle with near-zero net position and the alert fires with an evidence bundle. Launch the spoofer: cancel-rate detector fires. Optional flourish: anchor each evidence bundle's hash on-chain so the alert itself is non-repudiable.
10. **Likely Q&A.** *"False-positive rate?"* — show thresholds and the labeled attack traffic; acknowledge calibration is production work. *"Where's the blockchain?"* — settlement is on-chain and evidence is anchored on-chain; also this is the cybersecurity half of the track. *"Why would venues adopt?"* — MiCA obligations plus the long tail of venues that can't afford Solidus/SMARTS.

### Idea 3 — Agent-native exchange: x402 pay-per-call API with cryptographic spending guardrails

Replace API keys entirely: every market-data and order-placement endpoint is gated by HTTP 402 micropayments (x402), and agent authority is bounded by a policy engine (per-agent spend caps, notional limits, instrument allowlists, kill switch) enforced cryptographically rather than by revocable bearer secrets.

1. **Problem it solves.** Two real ones. (a) Exchange API keys are long-lived bearer secrets and they leak with real losses — the 3Commas breach (Dec 2022) exposed ~100k user API keys and drained accounts across Binance/Coinbase/KuCoin. (b) AI trading agents can't autonomously acquire data/execution access without a human creating accounts and subscriptions — the exact problem x402 was created to solve.
2. **What exists.** x402 (Coinbase → x402 Foundation; Cloudflare integrating; CDP hosted facilitator with a free tier); MCPay won the Solana stablecoin track; agent-swarm trading demos won across ETHGlobal 2025–26. But existing x402 demos monetize *data APIs*; no one has shipped an order-matching venue whose full trading API is agent-native.
3. **The gap.** "x402-gated CLOB with per-request payment + scoped agent authority" doesn't exist. The security story is the differentiator: per-request signed payments are sybil- and DoS-resistant by construction, self-monetizing, and eliminate the all-or-nothing bearer-key model.
4. **Why judges care.** Maximum alignment with the single strongest current winning trend (agentic payments), while everyone else demos toy data APIs — you demo autonomous agents trading against a real matching engine with zero API keys. Sponsor-prize surface area (Coinbase/CDP, Base, Circle tracks) is the largest of any idea here.
5. **OSS to integrate.** x402 spec + reference implementations (the 402 flow is plain HTTP and easy to implement in Go middleware for Echo); CDP facilitator, or local EIP-3009 signature verification against Anvil to stay self-contained; an MCP server so any LLM agent can discover and use the exchange as a tool.
6. **Unchanged (~85%).** Matching engine, order book, settlement, users, market maker.
7. **New modules.** 402 middleware + payment verification; policy engine (spend/notional caps per agent identity); MCP tool server; three demo agents — market maker, arbitrageur, and a "rogue" agent that tries to exceed its mandate and is blocked.
8. **Difficulty (24–48h).** Moderate. The 402 handshake is simple; the risk is facilitator/testnet plumbing — mitigated by verifying signed payment authorizations locally against Anvil and settling in batches.
9. **Live demo.** Agents with no accounts and no API keys start trading; a live counter shows sub-cent payments per order; the order book moves from pure agent activity. Then the rogue agent attempts a position 10× its cap and the policy engine rejects it with a signed refusal. Finale: invite judges to point their own agent/LLM at the endpoint via MCP.
10. **Likely Q&A.** *"Why not API keys + rate limits?"* — keys are bearer secrets that leak and grant all-or-nothing authority; payments are unforgeable per-request and price out abuse. *"On-chain latency per request?"* — payment authorizations are verified off-chain in microseconds and settled in batches (standard x402 design). *"What if the facilitator is down?"* — local verification fallback; show it.

---

## 4. The other seven ideas (compact treatment)

### Idea 4 — Continuous proof-of-solvency exchange
- **Problem:** Proof-of-reserves is a point-in-time snapshot; exchanges can borrow funds to pass an audit and hidden liabilities are invisible between snapshots (criticisms documented by The Block, Vitalik's "safe CEX" post, and Summa's V2 design notes — including the "exclude non-verifying users" attack). Vitalik explicitly calls for proofs "updated after every block."
- **Exists:** Binance's open-source zk Merkle PoR (gnark/Groth16), Summa (PSE/Halo2), Kraken/OKX attestations — all periodic.
- **Gap:** Nobody wires solvency proving into the live trading/settlement loop. A Merkle *sum* tree of liabilities updated on every settlement, published with an on-chain asset attestation every few seconds, turns monthly window-dressing into a per-block problem for an attacker.
- **OSS:** Merkle sum tree in plain Go (zk via gnark is the stated roadmap, not the hackathon scope); `go-ethereum` reads hot-wallet balances on Anvil directly.
- **Unchanged:** ~85% (engine, book, API untouched; hook into settlement).
- **New:** liability sum tree, root publisher, user verification CLI, solvency dashboard.
- **Difficulty:** moderate; well-specified data structure, no exotic deps.
- **Demo:** assets-vs-liabilities gauge updating every 5s under load; simulate an insider draining the hot wallet; solvency ratio breaks within one interval and every user's CLI alarm fires.
- **Q&A:** balance privacy without zk (salted commitments; cite Summa as the production path); fiat/off-chain liabilities honestly out of scope.
- **Note:** shares the Merkle infrastructure with Idea 1 — the two combine naturally into one "provable exchange."

### Idea 5 — Frequent batch auction (FBA) engine: kill latency arbitrage
- **Problem:** Continuous order books reward pure speed; Budish, Cramton & Shim (QJE 2015) showed latency arbitrage taxes liquidity and proposed frequent batch auctions. In crypto this is the front-running/MEV story.
- **Exists:** CoW Swap batch auctions (AMM world), Archer placed 4th in the Solana DeFi track with "dual-flow batch auctions," academic literature. No clean open-source sealed-bid FBA engine benchmarked head-to-head against a CLOB.
- **Gap/innovation:** commit-reveal order intake + uniform-price batch clearing every ~500ms, run side-by-side with Anthony's continuous engine.
- **OSS:** none required; optional on-chain commitment anchoring; OTel for latency metrics.
- **Unchanged:** ~70–75% (order book structures, API, users, settlement reused; the matching loop itself is replaced — this idea pushes the 80/20 boundary).
- **New:** commit-reveal intake, auction ticker, uniform-price clearing, a sniper bot for the demo.
- **Difficulty:** moderate-high (clearing-algorithm correctness under time pressure).
- **Demo:** identical bot war on both engines; the sniper's P&L is positive on the CLOB and ~zero on the FBA; single clearing-price chart.
- **Q&A:** thin-market price discovery; why 500ms; operator peeking at sealed orders (commit-reveal now, TEE roadmap).

### Idea 6 — Prediction-market clearinghouse on the CLOB
- **Problem/exists:** Polymarket is literally an off-chain CLOB settling on-chain conditional tokens; prediction markets keep winning (Capitola, JetLagged, Fora). Most open-source prediction-market code is AMM/LMSR-based.
- **Gap:** a self-hostable, order-book-based prediction market backend.
- **OSS:** Chainlink Functions (or a simple attestor) for resolution.
- **Unchanged:** ~80% — each market is a YES/NO share pair on the existing book; matching is untouched.
- **New:** market creation/lifecycle, oracle resolution, payout settlement.
- **Difficulty:** moderate.
- **Demo:** create a market on something resolving during the hackathon, trade it live, resolve via oracle, settle on-chain.
- **Q&A:** oracle trust and dispute; regulatory status (be ready with "demo/testnet" framing). Main risk: crowded category — the innovation is infrastructure reuse, not the concept.

### Idea 7 — Compliance-gated RWA secondary market
- **Problem:** Tokenized securities (ERC-3643 style) need venues that enforce transfer restrictions at *matching time*; today restrictions revert at settlement, which breaks CLOBs (a matched trade that can't settle corrupts the book).
- **Exists:** ERC-3643/Tokeny identity registries, Securitize (closed); Chainlink Chromion paid a dedicated RWA sub-track (Yieldx, Spout).
- **Gap/innovation:** the matching engine consults a compliance engine (KYC tier, jurisdiction) *before* crossing orders; every trade carries a compliance certificate.
- **OSS:** ERC-3643 reference contracts; Chainlink for NAV/price feeds.
- **Unchanged:** ~80%.
- **New:** compliance engine + identity registry integration + pre-match hook.
- **Difficulty:** moderate; the risk is judges probing legal realism — keep claims narrow.
- **Demo:** a non-accredited account's order sits in the book but never crosses with the restricted asset; an accredited one matches instantly; show the certificate on the trade.
- **Q&A:** "who attests identity?", "which jurisdiction's rules?" — answer with the registry model, not hand-waving.

### Idea 8 — "Damn Vulnerable Exchange": a security training range
- **Problem:** Security training targets exist for web (DVWA), cloud (CloudGoat), and smart contracts (Damn Vulnerable DeFi) — there is **no equivalent for exchange/trading backends**, despite exchanges being among the most attacked systems in crypto.
- **Gap/innovation:** ship the exchange with N embedded vulnerability scenarios — leaked API key, settlement race enabling double-withdrawal, wash-trading blind spot, market-maker oracle manipulation, concealed insolvency — plus a scoring server and reference attack scripts.
- **OSS:** none required; optionally CTFd for scoring.
- **Unchanged:** ~90% (the highest reuse of any idea).
- **New:** vulnerability scenario flags, scoring server, attack scripts, writeups.
- **Difficulty:** low-moderate; mostly deliberate misconfiguration plus documentation.
- **Demo:** live CTF — exploit the double-withdrawal race on stage, then flip the "patched" flag and show the exploit fail.
- **Q&A:** "who maintains challenges?"; "is this a product?" — position as public-good/education (note: Solana's public-good award went to an OSS project; this category gets judged kindly but rarely wins grand prizes).

### Idea 9 — TEE-attested dark pool mode
- **Problem:** Large orders leak intent on lit books; off-exchange venues handle roughly 40% of US equity volume for this reason; institutional crypto has the same need.
- **Exists:** Aphotic (TEE dark pool on Aleo), Unyfy, Paradex RFQ; Stellar's engineering blog literally walks through a TEE dark pool with an off-chain engine + on-chain vault — the design maps 1:1 onto Anthony's architecture.
- **Gap:** open-source Go implementation of an attested hidden order book with on-chain settlement.
- **OSS:** AWS Nitro Enclaves (or simulated attestation as fallback), `go-ethereum` vault contract.
- **Unchanged:** ~75%.
- **New:** encrypted order intake, enclave packaging, attestation verification, hidden-book mode.
- **Difficulty:** **high** — TEE plumbing in 24–48h is the riskiest bet on this list; if attestation is mocked, the core claim collapses in Q&A.
- **Demo:** operator's own shell cannot read the order book; attestation document verified on-chain; fills publish with proofs.
- **Q&A:** SGX/Nitro trust assumptions; side channels. High depth, high variance — only attempt with prior enclave experience or provided cloud credits.

### Idea 10 — Chaos-proof settlement: Temporal workflows + OpenTelemetry
- **Problem:** Settlement is where exchanges actually break — stuck withdrawals, double credits during outages, reconciliation drift. Real reliability engineering, real incidents at every major venue.
- **Exists:** Temporal is production-standard for durable financial workflows (used by Coinbase, Stripe adjacent ecosystems); no open-source exchange demonstrates saga-based on-chain settlement.
- **Gap/innovation:** settlement as a durable workflow (match → reserve → submit tx → confirm → compensate), surviving process kills mid-flight.
- **OSS:** Temporal, OpenTelemetry, Grafana.
- **Unchanged:** ~80%.
- **New:** settlement workflow + activities, compensation logic, chaos scripts.
- **Difficulty:** moderate.
- **Demo:** `kill -9` the settlement worker and the Ethereum node mid-settlement; Temporal resumes exactly where it stopped; OTel trace shows the full recovery; zero lost or doubled funds.
- **Q&A:** "where's the blockchain innovation?" — the honest answer is "reliability, not novelty," which is why this ranks lower at a *blockchain* hackathon despite being excellent engineering. Best used as a supporting layer inside another idea.

---

## 5. Ranking table

Reuse % = share of Anthony GG's code left unchanged. Scores: ★☆☆ low → ★★★ high. Effort = for a 2–3 person team in 24–48h (S = comfortably done, M = done with focus, L = tight, XL = risky).

| # | Idea | Existing solutions | Our innovation | OSS integrations | Reuse | Novelty | Demo quality | Technical depth | Effort | Winning potential |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | **Glass-Box Exchange** (transparency-log-verified matching) | KalqiX (zk), Aphotic/Unyfy (TEE), Paradex — all new venues; CT/Trillian in web PKI only | CT-style tamper-evident log + deterministic replay as a *retrofit* on a CEX-style engine; catch an evil engine live | Trillian-Tessera or own Merkle log, Sigstore-style signed heads, go-ethereum checkpoints, OTel | ~85% | ★★★ | ★★★ | ★★★ | M | **★★★** |
| 2 | **Trade-surveillance sidecar** (open-source SMARTS) | Nasdaq SMARTS, Solidus HALO (closed, enterprise); OSS tools are on-chain/post-hoc only | First open-source *venue-side* real-time detector on private order flow (wash rings, spoofing) | Redpanda, OTel, Prometheus/Grafana; Victor & Weintraud WWW'21 algorithm | ~85–90% | ★★☆ | ★★★ | ★★☆ | S–M | **★★★** |
| 3 | **Agent-native x402 exchange** with spend-policy guardrails | x402 data-API demos, MCPay; exchanges use static bearer API keys | First x402-gated CLOB: keyless per-request-paid trading + cryptographic agent mandates | x402 spec/SDKs, CDP facilitator or local EIP-3009, MCP server | ~85% | ★★☆ | ★★★ | ★★☆ | M | **★★★** |
| 4 | **Continuous proof-of-solvency** | Binance zk PoR, Summa, Kraken — all periodic snapshots | Per-settlement liability sum tree + per-block asset attestation; insolvency detected in seconds | Merkle sum tree (Go), gnark as roadmap, go-ethereum | ~85% | ★★☆ | ★★★ | ★★☆ | M | ★★☆ |
| 5 | **Frequent batch auction engine** | CoW Swap (AMM), Archer (Solana), QJE 2015 theory | Sealed-bid commit-reveal FBA vs CLOB, benchmarked head-to-head with a sniper bot | None required; optional on-chain commitments, OTel | ~70–75% | ★★★ | ★★☆ | ★★★ | M–L | ★★☆ |
| 6 | **Prediction-market clearinghouse** | Polymarket (closed backend), AMM-based OSS (LMSR) | Self-hostable order-book prediction market with oracle resolution | Chainlink Functions/attestor | ~80% | ★☆☆ | ★★★ | ★★☆ | M | ★★☆ |
| 7 | **Compliance-gated RWA market** | ERC-3643/Tokeny, Securitize (closed) | Compliance checked at matching time, not settlement failure; certificates per trade | ERC-3643 contracts, Chainlink feeds | ~80% | ★★☆ | ★★☆ | ★★☆ | M | ★★☆ (strong for RWA sponsor tracks) |
| 8 | **"Damn Vulnerable Exchange"** training range | DVWA, CloudGoat, Damn Vulnerable DeFi — none for exchange backends | First trading-infrastructure cyber range with scored attack scenarios | Optional CTFd | ~90% | ★★☆ | ★★☆ | ★☆☆ | S | ★☆☆ (public-good prize, rarely grand prize) |
| 9 | **TEE-attested dark pool** | Aphotic, Unyfy, Paradex RFQ; Stellar's reference design | Open-source Go attested hidden book + on-chain vault settlement | AWS Nitro Enclaves, go-ethereum | ~75% | ★★★ | ★★☆ | ★★★ | XL | ★★☆ (high variance) |
| 10 | **Temporal chaos-proof settlement** | Temporal used in fintech; no OSS exchange reference | Saga-based on-chain settlement surviving kill -9 mid-flight | Temporal, OTel, Grafana | ~80% | ★☆☆ | ★★☆ | ★★☆ | M | ★☆☆ at blockchain events (great supporting layer) |

---

## 6. Top 3 recommendation

### 🥇 1. Glass-Box Exchange — ideally with the Idea-4 liability tree folded in ("The Provable Exchange")

The single best fit for a Blockchain & Cybersecurity track. It attacks a documented, named problem (FTX's hidden engine exemptions; black-box CEX matching) with the one cryptographic technique that already fixed an analogous trust failure at internet scale (Certificate Transparency vs rogue CAs) — and that technique has, as far as the research shows, *never been retrofitted onto a matching engine*. Serious production attempts (KalqiX, Aphotic, Paradex) all conclude you must build a new venue with zk or TEEs; you'll be demonstrating the pragmatic third way that works on *existing* exchange architecture, which is a sharper thesis than "we built another verifiable DEX." Reuse is ~85%, there are no exotic dependencies that can fail on demo day, and the demo is the strongest of any idea here: flip `--evil`, watch the auditor catch the engine cheating with a cryptographic proof, live. Because Idea 4's Merkle sum tree drops into the same event/Merkle infrastructure, you can add continuous solvency proofs for one extra evening of work and present a single coherent story: *an exchange that can prove it matched fairly and prove it's solvent, every few seconds.*

### 🥈 2. Open-source trade-surveillance sidecar

The safest ship: pure Go stream processing, zero fragile dependencies, and the exchange itself is untouched (~90% reuse). It fills a real market hole you can cite precisely — surveillance is legally mandatory under MiCA, the incumbents (Nasdaq SMARTS, Solidus) are closed and enterprise-priced, and existing open-source tools only see public on-chain data, not the private order flow where the signal lives. The adversarial demo (run a wash-trading ring against your own exchange, watch the trade-graph cycle light up) is the kind judges remember at 11pm after forty pitches. Its ceiling is slightly lower than #1 because detection heuristics are less technically novel than a transparency-log retrofit — but its floor is far higher.

### 🥉 3. Agent-native x402 exchange

The momentum play. Agentic payments are demonstrably the strongest current at these events — 40% of ETHGlobal Cannes Arc-track submissions and 4 of 6 winners were nanopayment-core, and MCPay won Solana's stablecoin track — but nearly everyone demos toy data APIs. You'd show autonomous agents trading on a *real matching engine* with zero API keys, plus a genuine security thesis: replacing leakable bearer secrets (see the 3Commas breach) with unforgeable per-request payments and cryptographically enforced agent mandates. It also has the widest sponsor-prize surface (Coinbase/CDP, Base, Circle). It ranks third only because the category is crowded, so novelty depends on execution quality rather than concept.

### Why these three beat typical submissions

Typical blockchain-hackathon submissions are a forked DEX/AMM, a token with a deck, or an agent demo glued to someone else's API — usually with a happy-path video demo. All three picks differ in the same four ways: **(1)** a real, working matching engine at the core, which most teams cannot build in 48 hours and you get from Anthony's project; **(2)** a documented problem with named incumbents and a citable gap, not an invented one; **(3)** an *adversarial* live demo — you attack your own system on stage and catch it cryptographically, which is categorically more memorable than a walkthrough; and **(4)** an honestly stated trust model ("tamper-evident, not tamper-proof"; "detection, not prevention"; "payment-bounded authority, not trustlessness"), which is exactly where judges dismantle weaker teams in Q&A.

---

## 7. Key sources

- ETHGlobal Cannes Arc-track recap (agentic payments, 40% x402 adoption): arc.io blog
- ETHGlobal Buenos Aires 2025 top-10 winners recap
- Chainlink Chromion Hackathon winners (chain.link/blog)
- Solana Cypherpunk Hackathon winners (blog.colosseum.com), 1,576 projects
- Vitalik Buterin, "Having a safe CEX: proof of solvency and beyond" (2022)
- Binance `zkmerkle-proof-of-solvency` (GitHub), Summa docs + V2/V3 design notes (PSE)
- The Block, "Proof of Reserves: What It Means for Exchange Trust" (limitations of snapshot PoR)
- Stellar Dev Blog, "Building a Dark Pool on Stellar: MPC, FHE, and TEEs Compared"
- KalqiX architecture blog (SP1 zk-proven CLOB); Aphotic (TEE dark pool on Aleo); Paradex architecture (A1 Research)
- Nasdaq SMARTS & Solidus Labs product pages; Yog-Sotho/Wash-Trade-Scanner (Victor & Weintraud WWW'21 implementation)
- x402 whitepaper (x402.org), Coinbase CDP x402 docs, x402 Foundation repo
- Trillian / transparency.dev, Sigstore Rekor docs
- Budish, Cramton & Shim, "The High-Frequency Trading Arms Race" (QJE 2015)
