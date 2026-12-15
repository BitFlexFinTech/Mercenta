# DHL SUPPORT PACK — API booking refused with error 8008 (account 238152931)

> **What this is.** A one-page pack to send to DHL Express support (or to your DHL account manager), written so
> they can act on it without a phone call. Every value below is **measured against DHL's own sandbox** with the
> credentials DHL issued to Mercenta Partners Ltd — nothing here is assumed. **The API key and secret are NOT in
> this document and must never be** (account numbers are identifiers, not secrets; keys are secrets).
>
> **Written 2026-12-15.** Tracker row **R71**. The block is DHL-side and only DHL can lift it.

---

## 1. What we are asking DHL to do

**Enable API booking (`POST /shipments`) on Mercenta Partners Ltd's account `238152931`**, or issue a
booking-enabled account for the same business. Today the account can **rate** and **pick up**, but every booking
attempt is refused with **error 8008**.

## 2. The accounts on the MyBill message (for DHL to identify us)

| Number | What it is | What we measured |
|---|---|---|
| **238152931** | our outbound / domestic shipping account | **rates 200 OK**, **pickup 201 OK**, **booking refused 8008** |
| **1005267648** | our **Accounts Receivable Group** (billing group — *contains* accounts) | **not a shipping account**; using it to book returns **801 "not found or invalid"** |

MyBill message received: *"You have been granted Accounts Receivable Manager permissions for Accounts Receivable
Group: 1005267648. The billing accounts in this Accounts Receivable Group are: 238152931, 1005267648."*
MyBill: `https://mybill.dhl.com/login/` · Support: `+44 (0)3442 480 777`.

## 3. The failing request (real values, keys omitted)

```
POST https://express.api.dhl.com/mydhlapi/test/shipments
Authorization: Basic <key>:<secret>          # DHL-issued test credentials (never printed)
Content-Type: application/json

{
  "plannedShippingDateAndTime": "<a future date>T12:00:00GMT+00:00",
  "pickup": { "isRequested": false },
  "productCode": "N",
  "accounts": [ { "typeCode": "shipper", "number": "238152931" } ],
  "customerDetails": {
    "shipperDetails":    { "postalAddress": { "postalCode": "...", "cityName": "...", "countryCode": "GB" },
                           "contactInformation": { "companyName": "...", "fullName": "...", "phone": "...", "email": "..." } },
    "receiverDetails":   { "postalAddress": { "postalCode": "...", "cityName": "...", "countryCode": "GB" },
                           "contactInformation": { "companyName": "...", "fullName": "...", "phone": "...", "email": "..." } }
  },
  "content": { "packages": [ { "weight": 1, "dimensions": { "length": 10, "width": 10, "height": 10 } } ],
               "isCustomsDeclarable": false, "description": "goods", "unitOfMeasurement": "metric" }
}
```

## 4. DHL's response

```
HTTP 400
{ "title": "Bad Request", "status": 400,
  "detail": "Source of the request is not authorized to request Shipper Account of type C (Cash) or Q (Free of Charge)",
  "reasons": [ { "code": "8008" } ] }
```

## 5. Why we are confident this is an ACCOUNT setting, not our request

We ran five checks. Each isolates the cause:

1. **DHL's OWN sample booking body** (the "Domestic excl Northern Ireland" example from DHL's own API docs), with
   only the date moved into the future, using account `238152931` → the **identical 8008**. Our payload is not the
   problem; DHL's own example fails the same way.
2. **Every product code** tried (`N`, `P`, `C`) → **8008**. The product is not the problem.
3. **A deliberately mistyped account** (`0238152931`) → **801 "not found or invalid"**, while the true
   `238152931` returns **8008**. So DHL **does** find the account and **does** accept our key; it is the account's
   **classification** (Cash / Free of Charge) that refuses booking.
4. `accounts[].typeCode = "payer"` → **8006**, naming a missing **NETWORK** account number (`ShprNtwAccNo`). There
   is **no client-side field** that reclassifies a Cash/Free-of-Charge account — it must be changed by DHL.
5. The **production host** (`https://express.api.dhl.com/mydhlapi`, no `/test`) answers **401** to these
   credentials → they are **test-environment only**.

## 6. The questions we need DHL to answer

1. **Reclassify account `238152931`** from Cash / Free of Charge to a **credit (invoiced) account that is enabled
   for API booking** — or issue us a booking-enabled account. *(This is the one that unblocks us.)*
2. **Enable the API user (our key/secret pair) for that account** for the booking service.
3. **Does the DHL test (sandbox) environment require a SEPARATE account** for API booking, or will `238152931`
   book in the sandbox once reclassified?
4. **Which product codes** are we permitted to book on this account (we need domestic UK Express, e.g. product
   `N`), so we do not test codes that are not entitled.
5. If a **NETWORK account number** (`ShprNtwAccNo`) is genuinely required for `typeCode: "payer"`, please issue it.

## 7. What is already working (so DHL does not re-test these)

- **Address validation** — `GET /mydhlapi/test/address-validate` → **200 OK**.
- **Rates / quotes** — `GET /mydhlapi/test/rates?accountNumber=238152931` → **200 OK**, GBP 59.02, product C
  (MEDICAL EXPRESS), `isCustomerAgreement: true`.
- **Pickup** — `POST /mydhlapi/test/pickups` → **201 Created**, dispatch confirmation `PRG261216000801`.
- **Tracking** — `GET /mydhlapi/test/tracking?shipmentTrackingNumber=<10–11 chars>` → **404 "No Shipments Found"**
  for an unknown waybill (i.e. the route and auth work).

## 8. After DHL responds

Run the one-command re-test in this repository:

```
node scripts/dhl-recheck.mjs
```

It prints PASS/FAIL for address, rates, tracking, pickup and **booking** (the last is the one that should flip to
PASS when DHL enables it) and exits non-zero while booking is still refused. Nothing is booked live from the app:
the real-booking switch stays **off** (`src/config/dhlAccounts.ts → isDhlRealBookingEnabled()`), pinned by
`scripts/validate-dhl-booking-switch.mjs` (**19/19 PASS**).
