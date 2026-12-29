# WorksGST — works-contract GST, SAC & reverse-charge finder

A free, single-page decision tool that tells a construction contractor, for one supply, the
**SAC code, the GST rate, whether input tax credit is available, and whether reverse charge
applies** — each shown with the notification it comes from. Part of the **Open MSME** family
of free tools for micro and small businesses in India and the Philippines.

## What it does

Pick your **role** (works contractor / sub-contractor, or promoter selling apartments), the
**type of work**, and the **date of supply**. The tool returns:

- the service accounting code (**9954** for works contracts and construction),
- the **GST rate** with its CGST + SGST split (and the inter-state IGST rate),
- the **input-tax-credit** position, spelling out the Section 17(5) block for immovable property,
- the **charge mechanism** (a works-contract supply is forward charge),
- a plain-language note and the **notification** the figure comes from.

A separate **reverse-charge quick check** covers purchases a contractor commonly makes
(goods transport, legal services, commercial rent from an unregistered landlord, and so on)
and says who pays the GST. A purchase that is not on the list is flagged for you to check —
it never silently reads as "no reverse charge", and reverse charge is **not** triggered just
because a seller is unregistered.

Everything runs in your browser. Nothing you enter leaves the machine; there are no network calls.

## Who it's for

Civil contractors and sub-contractors in India who raise works-contract invoices and want to
get the SAC code, rate, credit position and reverse-charge status right before they bill —
and promoters checking the concessional apartment rates.

## The named rules it implements

Figures reflect the position **after the 22 September 2025 rate rationalisation** and were
checked against public sources on **22 December 2026**. Rates and the reverse-charge list
change; re-check against the current notification before you file. The rates live in one
editable file, `assets/core.js`.

| What | Value | Rule / notification | Source (date) |
|------|-------|---------------------|---------------|
| Works contract — contractor & sub-contractor (SAC 9954) | 18% (9%+9%) | Notn 11/2017-CT(Rate) serial 3, as amended by 15/2025-CT(Rate); 12% slab removed 22 Sep 2025 | [iith.ac.in PDF of 15/2025](https://accounts.iith.ac.in/pdf/GST/15-2025-CTR-eng1758171762.pdf) · [busy.in SAC 9954](https://busy.in/sac-code-9954/) (22 Sep 2025) |
| Govt / earthwork works contract | 18% (was 12%) | moved 12% → 18% on 22 Sep 2025 | [busy.in SAC 9954](https://busy.in/sac-code-9954/) (22 Sep 2025) |
| Promoter — affordable residential apartment | effective 1%, no ITC | Notn 3/2019-CT(Rate), after 1/3 land deduction | [busy.in SAC 9954](https://busy.in/sac-code-9954/) (from 1 Apr 2019) |
| Promoter — other residential apartment | effective 5%, no ITC | Notn 3/2019-CT(Rate), after 1/3 land deduction | [busy.in SAC 9954](https://busy.in/sac-code-9954/) (from 1 Apr 2019) |
| Reverse charge — commercial rent from an unregistered landlord | recipient pays | Notn 13/2017-CT(Rate) serial 5AB | [taxroutine.com RCM services](https://taxroutine.com/repository/gst-notifications/rcm-services/) (from 10 Oct 2024) |
| Reverse charge — GTA, advocate, director, govt, security, motor-vehicle hire | recipient pays | Notn 13/2017-CT(Rate) | [taxroutine.com RCM services](https://taxroutine.com/repository/gst-notifications/rcm-services/) |
| Reverse charge — used cooking oil / plastic / tyre / e-waste scrap from unregistered dealer | recipient pays | Notn 4/2017-CT(Rate), headings 1518/3915/4004/8549 | [Dhruva 57th Council alert](https://www.dhruvaadvisors.com/wp-content/uploads/2026/11/57th-GST-Council-Meeting.pdf) (from 1 Nov 2026) |

The exact sub-clause serial numbers inside notifications 11/2017, 3/2019 and 13/2017 are
marked **unverified** in the tool where they could not be confirmed, and the rate is editable
in `core.js`. Only figures stated with confidence are shown as verified.

## Install and run

It is a static page — no build step, no dependencies, no network. Serve the folder and open it:

```sh
python3 -m http.server 20294
```

Then visit <http://localhost:20294/>. You can also open `index.html` directly in a browser.

Tests (pure logic) run with Node:

```sh
node --test
```

## Scope and accuracy

WorksGST is a **guide to help you invoice correctly — not a filing authority, and not tax
advice**. It covers the common works-contract and construction cases under SAC 9954 and a
short list of reverse-charge situations a contractor meets. It does **not**:

- compute the tax on an invoice amount, or produce a GST return or an e-invoice;
- decide whether a given project qualifies as "affordable", or whether a promoter has met the
  80%-registered-input or other conditions for the concessional rate;
- list every reverse-charge entry, or track composition-scheme or import-of-service rules;
- replace the current notification — rates and the RCM list change, and a few sub-clause
  serials here are marked unverified.

Confirm the SAC code, rate and reverse-charge position against the notification in force on
your date of supply before you raise an invoice or claim input credit.

MIT licensed.
