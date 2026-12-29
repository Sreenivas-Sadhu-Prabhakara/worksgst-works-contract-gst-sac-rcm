"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const W = require("../assets/core.js");

const TODAY = "2026-12-29"; // a current (post-cutover) date

// Vector 1: no stale 12% rate for current works contracts.
test("contractor works contracts are 18%, never 12%, for current supplies", () => {
  for (const kind of Object.keys(W.CONTRACTOR)) {
    const r = W.classifySupply("contractor", kind, TODAY);
    assert.equal(r.rate, 18, kind + " should be 18%");
  }
  // No default rate anywhere in the data is 12% or 28%.
  const all = [...Object.values(W.CONTRACTOR), ...Object.values(W.PROMOTER)].map((e) => e.rate);
  assert.ok(!all.includes(12) && !all.includes(28), "no 12%/28% default rate");
});

// Vector 2: a contractor building affordable housing still charges 18%,
// the 1%/5% concession is the promoter's only.
test("contractor on a residential project charges 18%, promoter gets 1%/5%", () => {
  assert.equal(W.classifySupply("contractor", "residential_for_promoter", TODAY).rate, 18);
  assert.equal(W.classifySupply("promoter", "affordable_resi", TODAY).rate, 1);
  assert.equal(W.classifySupply("promoter", "other_resi", TODAY).rate, 5);
  // The concessional promoter rates carry no input credit.
  assert.equal(W.classifySupply("promoter", "affordable_resi", TODAY).itc, "no");
  assert.equal(W.classifySupply("promoter", "other_resi", TODAY).itc, "no");
  // ...while an REP commercial project is 18% WITH credit.
  const rep = W.classifySupply("promoter", "commercial_rep", TODAY);
  assert.equal(rep.rate, 18);
  assert.equal(rep.itc, "yes");
});

// Vector 3: an unknown RCM selection must shout, never read as "no reverse charge".
test("unknown RCM lookup is flagged, not a reassuring 'no'", () => {
  const r = W.rcmLookup("some_random_thing");
  assert.equal(r.known, false);
  assert.equal(r.rcm, null); // not false — we do NOT assert forward charge either
  assert.match(r.who, /NOT triggered just because the seller is unregistered/);
  const empty = W.rcmLookup("");
  assert.ok(empty.error, "empty selection returns an error, not a verdict");
});

// Vector 3b: known RCM entries classify correctly; the unregistered-landlord entry is RCM,
// but buying materials / a works-contract service from a registered dealer is forward charge.
test("RCM list classifies common contractor procurements", () => {
  assert.equal(W.rcmLookup("gta").rcm, true);
  assert.equal(W.rcmLookup("legal").rcm, true);
  assert.equal(W.rcmLookup("comm_rent_unreg").rcm, true);
  assert.equal(W.rcmLookup("materials").rcm, false);
  assert.equal(W.rcmLookup("works_contract_service").rcm, false);
});

// Vector 4: ITC answer for a contractor supply distinguishes supplier vs recipient,
// and names the Section 17(5) block — it is never a bare "yes".
test("contractor ITC is conditional and names the Section 17(5) block", () => {
  const r = W.classifySupply("contractor", "commercial", TODAY);
  assert.equal(r.itc, "conditional");
  assert.match(r.itcDetail, /17\(5\)/);
  assert.match(r.itcDetail, /blocked/i);
});

// Vector 5: rate is keyed on the date of supply; a pre-cutover supply is stamped historic.
test("date of supply drives the regime", () => {
  assert.equal(W.isCurrent("2026-01-01"), true);
  assert.equal(W.isCurrent("2025-09-22"), true); // cutover day is current
  assert.equal(W.isCurrent("2025-09-21"), false);
  const old = W.classifySupply("contractor", "government", "2024-05-01");
  assert.equal(old.current, false);
  assert.match(old.dateNote, /BEFORE 22 Sep 2025/);
  assert.notEqual(old.dateNote, "");
});

// Vector 5b: a missing/blank date must NOT be treated as a pre-cutover supply.
// Clearing the date field used to assert "dated BEFORE 22 Sep 2025" falsely.
test("a missing date is not stamped as a pre-cutover supply", () => {
  for (const d of ["", null, undefined, "2025-9-2"]) {
    const r = W.classifySupply("contractor", "commercial", d);
    assert.doesNotMatch(r.dateNote || "", /BEFORE 22 Sep 2025/, "date=" + d);
    assert.match(r.dateNote, /Enter the date of supply/);
  }
  // A real pre-cutover date still warns.
  assert.match(W.classifySupply("contractor", "government", "2025-09-21").dateNote, /BEFORE 22 Sep 2025/);
});

// Vector 4b: the GTA reverse-charge note must not tell the recipient they get no input
// credit — the recipient can claim the RCM tax; the no-ITC condition binds the GTA.
test("GTA reverse-charge note does not deny the recipient input credit", () => {
  const r = W.rcmLookup("gta");
  assert.equal(r.rcm, true);
  assert.doesNotMatch(r.who, /no ITC on that/i);
});

// Vector 6: works-contract and construction supplies are forward charge (not RCM).
test("works-contract supply is forward charge", () => {
  const r = W.classifySupply("contractor", "government", TODAY);
  assert.equal(r.charge, "forward");
  assert.match(r.chargeNote, /Reverse charge does not apply/);
});

// Guard: invalid role / kind return an explicit error, never a silent default.
test("invalid inputs return an error, not a default classification", () => {
  assert.ok(W.classifySupply("nobody", "government", TODAY).error);
  assert.ok(W.classifySupply("contractor", "nonsense", TODAY).error);
});

// The CGST/SGST split halves the rate exactly; IGST is the full rate.
test("rate split is exact halves", () => {
  assert.deepEqual(W.splitRate(18), { cgst: 9, sgst: 9, igst: 18 });
  assert.deepEqual(W.splitRate(5), { cgst: 2.5, sgst: 2.5, igst: 5 });
  assert.deepEqual(W.splitRate(1), { cgst: 0.5, sgst: 0.5, igst: 1 });
});
