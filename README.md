# KYC Funnel and Experiment Lab (Project 4)

**Problem:** Many applicants start KYC onboarding and do not finish. Teams need to see which step loses the most users, slice drop-offs by phone type and lighting, and test a fix in an A/B experiment without weakening required verification checks.

**Users:**
- A new customer trying to finish KYC
- The compliance team that needs every required check to stay in place
- The support team that handles "I am stuck" tickets

> **Synthetic Data & Regulatory Notice:** This is a synthetic simulation prototype built strictly from the Project 4 specification. It uses **100% synthetic data**, never real user data or real verification services. The five KYC steps here are an example, not a legal checklist. Real KYC steps and rules depend on the product and the regulator (for India, read the RBI Know Your Customer Direction on `rbi.org.in`).

---

## PM Brief

- **User & Problem:** New customers start KYC and drop out before approval; PM, compliance, and support teams need to identify where users drop off and validate an onboarding fix without skipping any required check.
- **User Stories:**
  - As a PM, I want a funnel with the completion of each step, so I know where to focus.
  - As a PM, I want to cut the funnel by phone type and lighting, so I can see who struggles.
  - As compliance, I want proof that the change does not skip a required check.
  - As support, I want fewer "stuck at selfie" tickets.
- **First Version (v1):** A five-step funnel (`otp`, `pan`, `id_check`, `selfie`, `review`), segment cuts (`phone`, `light`), one experiment on the weakest step (`Selfie Lighting Guidance & Auto-Capture`), A/A sanity validation, sample size power calculator, guardrails, and a live decision verdict.
- **Not in Scope:** Real user data, real verification services, and anything that bypasses a required check.
- **Metrics:**
  - **North Star:** Share of users who start KYC and finish within 24 hours (`[Assumption]`).
  - **Inputs:** Completion of each step, number of retries on the selfie step (`[Assumption]`), time to finish (`[Assumption]`).
  - **Guardrails:** Wrong approvals (false accepts, simulated `[Assumption]`), support contacts per 100 starts (`[Assumption]`).
- **Decisions Documented:**
  1. **Which problem to fix first:** `Selfie & Liveness` is the largest funnel drop (`-5,237` users / `36.9%` step drop in control), disproportionately hurting low-end phones and poor lighting.
  2. **How many users to test:** Sized before launch using two-proportion power analysis (`9,041` users/group for a `2.0 pp` MDE from `35%` baseline at `alpha = 0.05`, `80%` power); simulation runs `20,000` users/group.
  3. **Ship / Iterate / Kill rule (written before the test):**
     - **Ship:** Overall lift `>= +1.5 pp`, `p < 0.05`, `95% CI` lower bound `> 0`, no segment drops worse than `-1.0 pp`, and guardrails (simulated false accepts delta `<= +0.10 pp`, support contacts delta `<= 0 / 100`, `0` skipped checks) hold.
     - **Iterate:** `p < 0.05` and false accepts hold, but lift `< +1.5 pp`, support increases, or a segment regresses.
     - **Kill:** A/A test fails, `p >= 0.05`, lift `<= 0`, or false accepts exceed ceiling.
- **Risks:** A fix that raises completion by letting bad users through; a test that looks like a win because of chance or early peeking.
- **Roadmap:**
  - `v1`: 5-step funnel, phone/light segment cuts, selfie guidance & auto-capture experiment, and decision verdict.
  - `v2`: Adds a second experiment (fallback to assisted verification after two failed selfie tries).
  - `v3`: Adds a guardrail monitoring dashboard.

---

## What the App Does

1. **Page 1: Where Users Drop Off** shows 20,000 simulated signups across all 5 KYC steps, highlights the biggest drop (`Selfie & Liveness`), lets you click any step or phone/lighting group to inspect matching users, and includes a collapsible sample user browser.
2. **Page 2: The Fix & Results** explains the exact selfie UI change tested (live lighting guidance and auto-capture framing with 0 skipped checks), provides live experiment controls, and shows before vs after completion across every phone and lighting group.
3. **Page 3: Checks & Final Decision** displays the live `SHIP / ITERATE / KILL` verdict with 6 pass/fail rules, an interactive sample-size calculator, 20 clickable A/A sanity check runs, and 3 one-click failure simulations.

---

## Rules & Labeled Assumptions (`config/kyc-experiment.config.json`)

All rules, probabilities, penalties, and thresholds live in `config/kyc-experiment.config.json` rather than hardcoded logic. Every invented number below is an **assumption**:

| Parameter | Value `[Assumption]` | Config Path |
| --- | --- | --- |
| Default PRNG seed & sample size | `seed = 11`, `n = 20,000` per arm | `simulation.defaultSeed`, `defaultSampleSizePerGroup` |
| Baseline step pass rates | `otp: 0.93`, `pan: 0.90`, `id_check: 0.85`, `selfie: 0.70`, `review: 0.95` | `simulation.steps` |
| Phone distribution & selfie penalty | `low: 0.35 (-0.10)`, `mid: 0.45 (0)`, `high: 0.20 (0)` | `simulation.segments.phone` |
| Lighting distribution & selfie penalty | `poor: 0.30 (-0.12)`, `good: 0.70 (0)` | `simulation.segments.light` |
| Treatment selfie boost | `+0.06` (`+6.0 pp` at selfie step) | `experiment.selfieBoost` |
| 24h finish probability (North Star) | `0.985` base when `review` passed (with light/phone penalties) | `metricsAssumptions.finishWithin24hProbability` |
| Selfie retries & time to finish | `1.45` base retries, step minutes + `1.6m` per extra retry | `metricsAssumptions.selfieRetries`, `timeToFinishMinutes` |
| Wrong approvals (false accepts) | `2.5%` synthetic bad actor share, max delta `<= +0.10 pp` | `metricsAssumptions.falseAccepts` |
| Support contacts per 100 starts | `19%` ticket rate on selfie drop (`-32%` in treatment) | `metricsAssumptions.supportContactsPer100Starts` |

---

## Observed Results (Default Seed `#11`, `n = 20,000` per arm)

| Check / Metric | Control | Treatment | Lift / Result |
| --- | --- | --- | --- |
| A/A Pipeline Check (`selfieBoost = 0`) | n/a | n/a | `p = 0.3519` (`PASS`, `0/20` false positives in seed audit) |
| Overall 5-Step Completion (`review`) | `42.49%` (`8,498`) | `46.20%` (`9,241`) | `+3.72 pp` (`95% CI [+2.74, +4.69] pp`, `p = 7.62e-14`) |
| North Star: Finish within 24h `[Assumption]` | `41.43%` | `45.49%` | `+4.06 pp` |
| Weakest Step: Selfie & Liveness | `63.1%` step conv | `68.6%` step conv | Biggest drop in baseline (`-5,237` users) |
| False Accepts (Simulated) `[Assumption]` | `0.135%` | `0.145%` | `+0.010 pp` (`PASS`, `<= +0.10 pp`) |
| Support Contacts / 100 Starts `[Assumption]` | `8.06` | `4.87` | `-3.20 / 100` (`PASS`) |
| Sample Size Check (`35%` + `2.0 pp`, alpha=0.05, 80%) | n/a | n/a | `9,041` users/group |
| **Decision Verdict** | n/a | n/a | **SHIP** |

---

## Where It Fails (3 Observed Failure Cases)

1. **Underpowered Sample Size (`n = 800` per arm, `+3.0 pp` selfie boost):** Observed overall lift `+1.12 pp` with `p = 0.652`, so a real improvement looks statistically inconclusive (`KILL`).
2. **Compliance Guardrail Breach (Weakened Liveness Stress Test):** Raising completion by `+8.18 pp` (`p < 0.001`) while allowing `+0.54 pp` extra simulated false accepts triggers an automatic **KILL** verdict.
3. **Early Peeking on a Null Change (A/A Stream):** Checking `p`-values repeatedly at `n = 250` on a true null difference produces a spurious `p = 0.011 (< 0.05)` false win that disappears by `n = 5,000`.

---

## Run It

```bash
npm install
npm test
npm run dev
```

*Windows PowerShell note:* If PowerShell blocks `npm.ps1`, use `npm.cmd` (`npm.cmd install`, `npm.cmd test`, `npm.cmd run dev`).

Open `http://localhost:3000`. To run a production build check:

```bash
npm run build
```
