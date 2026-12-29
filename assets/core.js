/* WorksGST core — pure classification logic + rate data for works-contract GST.
   No DOM, no network. Shared by the browser UI (app.js) and node --test.
   Every rate/flag carries the notification + effective date it comes from.
   This is a GUIDE, not a filing authority: verify against the current notification. */
(function (global) {
  "use strict";

  // The GST rate rationalisation took effect on this date (law_check, 22 Sep 2025).
  // Works-contract rates before it differed (some govt/earthwork works contracts were 12%).
  var CUTOVER = "2025-09-22";

  // --- Rate data. ONE place. Each entry: effective rate, citation, effective date,
  //     and `verified` (false where the exact clause could not be confirmed and the
  //     figure should be re-checked before invoicing). Edit these if the law moves. ---

  // Works-contract SERVICE supplied by a contractor / sub-contractor (SAC heading 9954).
  // Since 22 Sep 2025 all of these are 18% (9% CGST + 9% SGST), forward charge.
  var CONTRACTOR = {
    government: {
      label: "Works contract for Central/State Govt, a local authority or a government entity",
      sac: "9954", rate: 18, verified: true,
      note: "Government works contracts (and their sub-contracts) moved from 12% to 18% on 22 Sep 2025. There is no 12% rate for new supplies."
    },
    commercial: {
      label: "Commercial / industrial building or works for a private client",
      sac: "9954", rate: 18, verified: true,
      note: "Standard works-contract rate. You charge GST and collect it from the client."
    },
    residential_for_promoter: {
      label: "Building a residential project as a contractor engaged by a promoter",
      sac: "9954", rate: 18, verified: true,
      note: "YOU charge 18% as the works contractor. The concessional 1%/5% applies only to the PROMOTER's sale of the finished apartments, not to your works-contract bill."
    },
    repair: {
      label: "Repair, maintenance, renovation, alteration or fitting-out",
      sac: "9954", rate: 18, verified: true,
      note: "Works-contract service for repair/renovation is 18%."
    },
    subcontract: {
      label: "Sub-contract supplied to another works contractor",
      sac: "9954", rate: 18, verified: true,
      note: "A sub-contractor charges 18% too, even on a government project, since 22 Sep 2025. The main contractor can take your GST as input credit (further supply of works contract)."
    }
  };

  // Construction of apartments supplied by a PROMOTER to buyers (SAC 9954, Notn 3/2019).
  // Effective rates are after the deemed 1/3 deduction for land (1.5%->1%, 7.5%->5%).
  var PROMOTER = {
    affordable_resi: {
      label: "Affordable residential apartment (meets the RERA/area-and-price limits)",
      sac: "9954", rate: 1, itc: false, verified: false,
      note: "Effective 1% (1.5% less the deemed one-third land deduction), WITHOUT input tax credit. Conditions apply (e.g. share of inputs from registered suppliers). Confirm the apartment qualifies as affordable and check the current clause."
    },
    other_resi: {
      label: "Other (non-affordable) residential apartment",
      sac: "9954", rate: 5, itc: false, verified: false,
      note: "Effective 5% (7.5% less the deemed one-third land deduction), WITHOUT input tax credit. Conditions apply. Check the current clause."
    },
    commercial_in_rrep: {
      label: "Commercial apartment inside a residential real-estate project (RREP)",
      sac: "9954", rate: 5, itc: false, verified: false,
      note: "Effective 5%, WITHOUT input tax credit, where commercial space is within the RREP carpet-area limit. Check the current clause."
    },
    commercial_rep: {
      label: "Commercial apartment / project that is not an RREP",
      sac: "9954", rate: 18, itc: true, verified: true,
      note: "Standard 18% WITH input tax credit."
    }
  };

  // Reverse-charge (RCM) list a contractor commonly meets. Services: Notn 13/2017-CT(Rate);
  // goods: Notn 4/2017-CT(Rate). `rcm:true` means the RECIPIENT pays the GST. Serial numbers
  // are given only where confirmed; others say "verify serial".
  var RCM = {
    gta: {
      label: "Goods transport agency (road transport of goods), GTA not paying forward at 12%",
      rcm: true, who: "You (the registered recipient) pay GST under reverse charge (typically at 5%). The no-input-credit condition binds the GTA, not you — subject to the usual rules you can claim the RCM tax you pay as input credit.",
      cite: "Notn 13/2017-CT(Rate), serial 1", verified: false
    },
    legal: {
      label: "Legal services from an advocate or a firm of advocates",
      rcm: true, who: "You, the business recipient, pay under reverse charge.",
      cite: "Notn 13/2017-CT(Rate), serial 2", verified: false
    },
    govt_service: {
      label: "A service from Central/State Govt or a local authority (outside the renting / speed-post / transport exceptions)",
      rcm: true, who: "You, the business recipient, pay under reverse charge.",
      cite: "Notn 13/2017-CT(Rate), serial 5", verified: false
    },
    comm_rent_unreg: {
      label: "Renting commercial property from an UNREGISTERED landlord (you are registered and not a composition taxpayer)",
      rcm: true, who: "You, the registered tenant, pay under reverse charge.",
      cite: "Notn 13/2017-CT(Rate), serial 5AB (effective 10 Oct 2024)", verified: true
    },
    director: {
      label: "Services supplied by a director to the company",
      rcm: true, who: "The company pays under reverse charge.",
      cite: "Notn 13/2017-CT(Rate), serial 6", verified: false
    },
    security: {
      label: "Security (manpower) services from a supplier that is not a body corporate",
      rcm: true, who: "You, the registered recipient, pay under reverse charge.",
      cite: "Notn 13/2017-CT(Rate), serial 14", verified: false
    },
    motor_vehicle: {
      label: "Renting a passenger motor vehicle (cost of fuel included) from a non-body-corporate who charges 5%",
      rcm: true, who: "You, the body-corporate recipient, pay under reverse charge. (Entry corrected from 1 Nov 2026.)",
      cite: "Notn 13/2017-CT(Rate), serial 15", verified: false
    },
    scrap_unreg: {
      label: "Buying used cooking oil, or plastic / tyre / electronic scrap, from an UNREGISTERED dealer",
      rcm: true, who: "You, the registered recipient, pay under reverse charge (added 1 Nov 2026).",
      cite: "Notn 4/2017-CT(Rate), headings 1518/3915/4004/8549", verified: false
    },
    works_contract_service: {
      label: "A works-contract or construction service from another (registered) contractor",
      rcm: false, who: "FORWARD charge: the contractor charges you 18% GST and you pay it to them, not to the government. You then claim it as input credit (if used for further works-contract supply).",
      cite: "Not on the reverse-charge list", verified: true
    },
    materials: {
      label: "Cement, steel, bricks or other materials from a registered dealer",
      rcm: false, who: "FORWARD charge: the dealer charges GST on the invoice; you pay it to them.",
      cite: "Not on the reverse-charge list", verified: true
    }
  };

  function isCurrent(dateStr) {
    // Supply on/after the 22 Sep 2025 cutover uses the current (post-rationalisation) rates.
    return typeof dateStr === "string" && dateStr >= CUTOVER;
  }

  // Classify a works-contract / construction supply.
  //   role: "contractor" | "promoter";  kind: a key of CONTRACTOR/PROMOTER;  date: "YYYY-MM-DD".
  // Returns a plain object the UI renders. Unknown inputs return an explicit error result,
  // never a silent default — a wrong classification would mis-rate an invoice.
  function classifySupply(role, kind, date) {
    var table = role === "contractor" ? CONTRACTOR : role === "promoter" ? PROMOTER : null;
    if (!table) return { error: "Choose whether you are the works contractor or the promoter." };
    var e = table[kind];
    if (!e) return { error: "Choose the type of work." };

    // A missing/malformed date is NOT a pre-cutover date: don't stamp it historic.
    var hasDate = typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date);
    var current = hasDate ? isCurrent(date) : true;
    var itc, itcDetail;
    if (role === "contractor") {
      itc = "conditional";
      itcDetail = "You (supplier): claim input credit on your inputs and on any sub-contractor's GST as normal. " +
        "Your customer: can claim this 18% as credit only if they use it to make a further works-contract/construction supply, " +
        "or it is plant & machinery — it is BLOCKED under Section 17(5)(c)/(d) if they are building immovable property for their own account.";
    } else {
      itc = e.itc ? "yes" : "no";
      itcDetail = e.itc
        ? "Input tax credit is available."
        : "NO input tax credit at this concessional rate — you cannot claim credit on cement, steel or sub-contractor GST against it.";
    }

    var cite = role === "contractor"
      ? "Heading 9954, Notn 11/2017-CT(Rate) serial 3, as amended by 15/2025-CT(Rate)"
      : "Heading 9954, Notn 11/2017-CT(Rate) as amended by 3/2019-CT(Rate)";

    return {
      role: role,
      label: e.label,
      sac: e.sac,
      rate: e.rate,
      rateSplit: splitRate(e.rate),
      itc: itc,
      itcDetail: itcDetail,
      charge: "forward", // works-contract & construction supplies are forward charge
      chargeNote: "FORWARD charge: you charge the GST on your invoice and pay it to the government. Reverse charge does not apply to supplying a works contract.",
      note: e.note,
      cite: cite,
      verified: e.verified,
      current: current,
      dateNote: !hasDate
        ? "Enter the date of supply. The rate shown is the one in force since 22 Sep 2025; a supply before that date may be rated differently."
        : current ? "" : "This supply is dated BEFORE 22 Sep 2025 — the old regime applied and some government/earthwork works contracts were 12%. Verify the rate for this date against the notification in force then."
    };
  }

  // CGST + SGST split (equal halves) for intra-state; IGST = full rate for inter-state.
  function splitRate(rate) {
    var half = Math.round(rate * 100 / 2) / 100; // keep 2 decimals exact, no float drift display
    return { cgst: half, sgst: half, igst: rate };
  }

  // Reverse-charge lookup. kind: a key of RCM, or "" / unknown.
  // An unknown selection returns a LOUD "not in this list" result — never a reassuring
  // "no reverse charge", which is the dangerous failure mode (trap 11).
  function rcmLookup(kind) {
    if (!kind) return { error: "Choose what you are paying for." };
    var e = RCM[kind];
    if (e) {
      return {
        label: e.label, rcm: e.rcm, who: e.who, cite: e.cite, verified: e.verified,
        known: true
      };
    }
    return {
      known: false, rcm: null,
      label: "This is not in the tool's reverse-charge list.",
      who: "Reverse charge applies ONLY to specifically notified supplies — it is NOT triggered just because the seller is unregistered. Do not assume forward charge either: check the current notifications before you decide.",
      cite: "Notn 13/2017-CT(Rate) (services) and 4/2017-CT(Rate) (goods), as amended",
      verified: false
    };
  }

  var API = {
    CUTOVER: CUTOVER,
    CONTRACTOR: CONTRACTOR,
    PROMOTER: PROMOTER,
    RCM: RCM,
    isCurrent: isCurrent,
    splitRate: splitRate,
    classifySupply: classifySupply,
    rcmLookup: rcmLookup
  };

  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else global.WorksGST = API;
})(typeof window !== "undefined" ? window : globalThis);
