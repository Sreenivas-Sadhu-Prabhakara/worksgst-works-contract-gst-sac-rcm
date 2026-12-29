/* WorksGST UI glue. Logic + data live in core.js (window.WorksGST). No network. */
(function () {
  "use strict";
  var W = window.WorksGST;
  if (!W) return;

  var $ = function (id) { return document.getElementById(id); };

  function opt(value, text) {
    var o = document.createElement("option");
    o.value = value;            // always explicit (trap 12)
    o.textContent = text;
    return o;
  }

  // --- supply classifier ---
  var roleEl = $("role"), kindEl = $("kind"), dateEl = $("supplydate");

  function fillKinds() {
    var table = roleEl.value === "promoter" ? W.PROMOTER : W.CONTRACTOR;
    kindEl.innerHTML = "";
    Object.keys(table).forEach(function (k) { kindEl.appendChild(opt(k, table[k].label)); });
    kindEl.selectedIndex = 0; // role changed -> drop the stale selection (trap 21)
  }

  function pct(n) { return (Math.round(n * 100) / 100) + "%"; }

  function renderSupply() {
    var r = W.classifySupply(roleEl.value, kindEl.value, dateEl.value);
    if (r.error) {
      $("r-rate").textContent = "—"; $("r-sac").textContent = "—";
      $("r-split").textContent = r.error;
      $("r-label").textContent = $("r-charge").textContent = $("r-itc").textContent = "—";
      $("r-note").textContent = $("r-datenote").textContent = $("r-itcdetail").textContent = $("r-cite").textContent = "";
      $("r-unverified").hidden = true;
      return;
    }
    $("r-sac").textContent = r.sac;
    $("r-rate").textContent = pct(r.rate);
    $("r-split").textContent = "CGST " + pct(r.rateSplit.cgst) + " + SGST " + pct(r.rateSplit.sgst) +
      "  ·  IGST " + pct(r.rateSplit.igst) + " (inter-state)";
    $("r-label").textContent = r.label;
    $("r-charge").textContent = "Forward charge — you charge & collect the GST";
    $("r-itc").textContent = r.itc === "conditional" ? "Conditional (see below)" :
      r.itc === "yes" ? "Available" : "Not available";
    $("r-note").textContent = r.note;
    $("r-datenote").textContent = r.dateNote || "";
    $("r-itcdetail").textContent = r.itcDetail || "";
    $("r-cite").textContent = "Basis: " + r.cite;
    $("r-unverified").hidden = r.verified !== false;
  }

  function onRoleChange() { fillKinds(); renderSupply(); }

  roleEl.addEventListener("change", onRoleChange);
  kindEl.addEventListener("change", renderSupply);
  dateEl.addEventListener("change", renderSupply);
  dateEl.addEventListener("input", renderSupply);

  var printBtn = $("print");
  if (printBtn) printBtn.addEventListener("click", function () { window.print(); });

  // --- reverse-charge quick check ---
  var rcmEl = $("rcmkind");
  Object.keys(W.RCM).forEach(function (k) { rcmEl.appendChild(opt(k, W.RCM[k].label)); });
  rcmEl.appendChild(opt("other", "Something else / not sure"));

  function renderRcm() {
    var r = W.rcmLookup(rcmEl.value === "other" ? "__unknown__" : rcmEl.value);
    if (r.error) { $("rcm-verdict").textContent = r.error; return; }
    $("rcm-verdict").textContent = r.rcm === true ? "You pay (reverse charge)"
      : r.rcm === false ? "The supplier charges you (forward charge)"
      : "Check — not in this list";
    $("rcm-label").textContent = r.label;
    $("rcm-who").textContent = r.who;
    $("rcm-cite").textContent = "Basis: " + r.cite;
    $("rcm-unverified").hidden = r.verified !== false;
  }
  rcmEl.addEventListener("change", renderRcm);

  // --- init: today captured at load (trap 21), first render ---
  var now = new Date();
  var mm = String(now.getMonth() + 1).padStart(2, "0");
  var dd = String(now.getDate()).padStart(2, "0");
  dateEl.value = now.getFullYear() + "-" + mm + "-" + dd;

  fillKinds();
  renderSupply();
  renderRcm();
})();
