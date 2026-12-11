# Placeholder imagery — sources and licences

Every image here is **CC0 or Public Domain Mark**: commercial use permitted,
no attribution legally required. Fetched once by
`scripts/fetch-placeholder-imagery.mjs` from Openverse (openverse.org), then
committed so the live site makes no third-party requests.

**These are placeholders.** Replace a file in place, keeping its name, and no
component needs changing.

| Name | Description | Original | Licence | Source |
|---|---|---|---|---|
| `warehouse-aisle` | Warehouse aisle, racked storage | 768x1024 | CC0 / Public Domain | https://images.rawpixel.com/editor_1024/cHJpdmF0ZS9zdGF0aWMvaW1hZ2Uvd2Vic2l0ZS8yMDIyLTA0L2xyL3B4OTE3Mjc3LWltYWdlLWt3dnV0ZTU5LmpwZw.jpg |
| `warehouse-racks` | Warehouse interior, high bay | 1024x683 | CC0 / Public Domain | https://images.rawpixel.com/editor_1024/czNmcy1wcml2YXRlL3Jhd3BpeGVsX2ltYWdlcy93ZWJzaXRlX2NvbnRlbnQvbHIvdXB3azYyMzAwMDUzLXdpa2ltZWRpYS1pbWFnZS1rb3dpNGJ0dC5qcGc.jpg |
| `port-containers` | Container terminal, stacked boxes | 1023x560 | CC0 / Public Domain | https://live.staticflickr.com/5787/21891290959_fbc5838f8e_b.jpg |
| `port-cranes` | Port cranes, container ship | 1024x683 | CC0 / Public Domain | https://live.staticflickr.com/65535/50699878778_cec3eaffcb_b.jpg |
| `shelves-aisle` | Grocery aisle, stocked shelves | 1024x576 | CC0 / Public Domain | https://live.staticflickr.com/1976/30922785557_8bf5baecee_b.jpg |
| `shelves-grocery` | Retail shelves, packaged goods | 1024x576 | CC0 / Public Domain | https://live.staticflickr.com/4908/45812554802_935a4f422e_b.jpg |
| `shelves-stock` | Shelf replenishment, store floor | 1024x576 | CC0 / Public Domain | https://live.staticflickr.com/4869/31990753548_087ea4b28e_b.jpg |
| `boxes-stacked` | Cardboard boxes, stacked cartons | 1024x576 | CC0 / Public Domain | https://images.rawpixel.com/editor_1024/cHJpdmF0ZS9zdGF0aWMvaW1hZ2Uvd2Vic2l0ZS8yMDIyLTA0L2xyL3B4OTA4ODA4LWltYWdlLWt3dnV1MWp2LmpwZw.jpg |
| `desk-notebook` | Desk, notebook and pen | 960x640 | CC0 / Public Domain | https://cdn.stocksnap.io/img-thumbs/960w/13UNSPJHCZ.jpg |
| `desk-laptop` | Desk, laptop with charts | 960x720 | CC0 / Public Domain | https://cdn.stocksnap.io/img-thumbs/960w/42H3JH8QI5.jpg |
| `desk-tablet` | Desk, tablet showing a dashboard | 960x641 | CC0 / Public Domain | https://cdn.stocksnap.io/img-thumbs/960w/030TCBJQ8C.jpg |
| `desk-phone` | Desk, phone and notebook | 960x640 | CC0 / Public Domain | https://cdn.stocksnap.io/img-thumbs/960w/QK8UF7C718.jpg |

---

## Partner marks — third-party trademarks, and NOT CC0

The two Amazon marks in the homepage's "Who we work with" strip are the **supplier's own brand assets**,
reproduced unaltered. They are **not** CC0 placeholder imagery, so they are recorded separately from the
table above and must never be treated as replaceable-with-any-picture stock.

They are shown because Mercenta Partners Ltd holds the relationship they depict — an **Amazon Freight
approval** (the approval e-mail is addressed to **MERCENTA PARTNERS LTD**, dated **2026-12-11**, and the
account signs in at `freight.amazon.co.uk`) and an **Amazon Vendor** relationship. Neither mark carries a
caption we wrote, and no claim (certified / partner / authorised / endorsed) is added.

| Name | Description | Original | Licence / basis | Source |
|---|---|---|---|---|
| `partners/amazon-freight-badge` | Amazon Freight badge — the badge itself reads "we work with amazon freight" | 1098x319 | Amazon brand asset, used unaltered with no added caption and no added claim; shown on the basis of Mercenta's own Amazon Freight approval (e-mail to MERCENTA PARTNERS LTD, 2026-12-11) | Supplied by the owner — `0. Company Documents/2. Branding/Partners & Network/amazon-freight-badge.png` (sha256 `2ae225636eda58cd4c9b91461cff8d756d49b6e07dfec4bc84dcee3e35b755a2`) |
| `partners/amazon-vendor-central` | Amazon Vendor Central logo | 1003x230 | Amazon brand asset, used unaltered with no added caption and no added claim; shown on the basis of Mercenta's Amazon Vendor relationship | Supplied by the owner — `0. Company Documents/2. Branding/Partners & Network/amazon-vendor-central.png` (sha256 `24db4cf30b0fa56e4475002faabf622140442e20733bd22080b2e40d0b04542e`) |

`scripts/validate-partner-marks.mjs` FAILS if either placed file stops matching the supplied file by
SHA-256 (so nothing is redrawn, resized or substituted), if a caption or a claim is added, or if the
credit limit — or any commercial detail — appears on the page.

