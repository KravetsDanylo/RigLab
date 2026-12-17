---
name: pc-engines
description: >-
  Guides development and verification of PCForge's pure algorithmic and mathematical core:
  CompatibilityEngine (8 rules), PowerCalculator, AutoBuildEngine (multi-criteria linear
  scalarization), and BalanceAnalyzer. Use whenever implementing or modifying server/src/engines/.
---

# PCForge Algorithmic & Mathematical Engines Workflow

## 1. Architectural Invariants
- All engine modules live in `server/src/engines/`:
  - `powerCalculator.ts`
  - `compatibilityEngine.ts`
  - `balanceAnalyzer.ts`
  - `autoBuildEngine.ts`
- **Pure functions only:** zero imports from `express`, `@prisma/client` runtime, or environment variables. Accept plain typed product objects from `shared` so every engine is 100% deterministic and testable with Vitest in milliseconds.
- All issue messages and recommendations returned to the client MUST be in clear Ukrainian.

## 2. Exact Mathematical Specifications (Match `SPEC.md` & Coursework Section 2.2)
1. **PowerCalculator:**
   - $P_{\text{total}} = \sum P_i + 50\text{ Вт}$ (base system overhead).
   - $P_{\text{req}} = \lceil P_{\text{total}} \cdot 1.3 \rceil_{50}$ (rounded up to nearest 50 W).
   - Load percentage when PSU is selected: `Math.round((P_total / psuWattage) * 100)`.
2. **CompatibilityEngine (8 Rules):**
   - `R1_CPU_MB_SOCKET` (`ERROR`): CPU socket matches Motherboard socket.
   - `R2_RAM_MB_TYPE` (`ERROR`): RAM `memoryType` matches Motherboard `memoryType`.
   - `R3_RAM_SLOTS_CAPACITY` (`ERROR`): RAM `modules <= ramSlots` and `capacityGb <= maxRamGb`.
   - `R4_MB_CASE_FORM_FACTOR` (`ERROR`): Case `supportedFormFactors` includes Motherboard `formFactor`.
   - `R5_GPU_CASE_LENGTH` (`ERROR`): GPU `lengthMm <= case.maxGpuLengthMm`.
   - `R6_COOLER_COMPATIBILITY` (`ERROR` for socket/height/radiator, `WARNING` if `cooler.maxTdpWatts < cpu.tdpWatts`).
   - `R7_STORAGE_MB_INTERFACE` (`ERROR`): `NVMe_M2` needs `m2Slots >= 1`; `SATA` needs `sataPorts >= 1`.
   - `R8_PSU_WATTAGE` (`ERROR` if `wattage < P_total`, `WARNING` if `wattage < P_req`) + `WARNING` if CPU lacks iGPU and no GPU is chosen.
3. **AutoBuildEngine:**
   - Filter to active in-stock products (`stock > 0`).
   - Compute normalized score per candidate:
     $$S(c) = w_{\text{perf}} \cdot \hat{P}(c) + w_{\text{price}} \cdot (1 - \hat{C}(c)) + w_{\text{rating}} \cdot \hat{R}(c)$$
     using scenario budget shares and weights from `SPEC.md` (`GAMING`, `WORKSTATION`, `OFFICE`).
   - Guard against division by zero when `max === min` (return `1` for performance, `0` for price).
   - Enforce compatibility at each selection step, perform budget rebalance/upgrade pass, and validate final output with `CompatibilityEngine` (`errors.length === 0`).
4. **BalanceAnalyzer:**
   - Compute $\Delta = |P_{\text{cpu}} - P_{\text{gpu}}| / \max(P_{\text{cpu}}, P_{\text{gpu}})$.
   - Classify as `BALANCED` ($\le 0.20$), `SLIGHT_BOTTLENECK` ($0.20 < \Delta \le 0.35$), or `BOTTLENECK` ($> 0.35$).

## 3. Validation Steps
1. Run `npm --workspace=server test -- engines` and verify:
   - Each of the 8 rules has both passing and failing unit tests.
   - `PowerCalculator` tests exact rounding and load %.
   - `AutoBuildEngine` produces 0-error builds within budget for `GAMING`, `WORKSTATION`, and `OFFICE`, and gracefully returns a structured error if budget is unrealistically low.
   - `BalanceAnalyzer` covers all 3 thresholds.
2. Run `npm run typecheck`.
