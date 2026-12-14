/**
 * §R54 — TYPE DECLARATIONS for the two ADOPTED open-source SP-API modules.
 *
 * The functions run on Deno, which resolves `npm:` specifiers natively; this
 * repository's own TypeScript project (`tsconfig.functions.json`) does not, so the two
 * modules are declared here — exactly as `edge-runtime.d.ts` declares the remote
 * `deno.land` modules the functions import by URL. These declarations mirror the
 * libraries' OWN published type definitions (their `dist/index.d.ts`); the LIVE proof
 * that they behave as declared is the read-only call recorded for R54.
 */
declare module 'npm:@sp-api-sdk/auth@3.1.6' {
  export interface SellingPartnerAuthParameters {
    clientId?: string;
    clientSecret?: string;
    refreshToken?: string;
    scopes?: string[];
  }
  /** Returns a valid LWA access token, refreshing it if expired. */
  export class SellingPartnerApiAuth {
    constructor(parameters: SellingPartnerAuthParameters);
    getAccessToken(): Promise<string>;
  }
}

declare module 'npm:@sp-api-sdk/vendor-orders-api-v1@4.2.4' {
  export type SellingPartnerRegion = 'na' | 'eu' | 'fe';
  export interface ClientConfiguration {
    auth: unknown;
    region: SellingPartnerRegion;
    restrictedDataToken?: string;
    userAgent?: string;
    sandbox?: boolean;
    rateLimiting?: { retry: boolean; onRetry?: (info: unknown) => void };
    logging?: Record<string, unknown>;
  }
  export interface VendorOrdersApiGetPurchaseOrdersRequest {
    limit?: number;
    createdAfter?: string;
    createdBefore?: string;
    sortOrder?: string;
    nextToken?: string;
    includeDetails?: boolean;
    changedAfter?: string;
    changedBefore?: string;
    orderingVendorCode?: string;
  }
  export interface VendorOrdersApiGetPurchaseOrdersStatusRequest {
    limit?: number;
    sortOrder?: string;
    nextToken?: string;
    createdAfter?: string;
    createdBefore?: string;
    updatedAfter?: string;
    updatedBefore?: string;
    purchaseOrderNumber?: string;
    orderingVendorCode?: string;
    shipToPartyId?: string;
  }
  export interface SpApiSdkResponse<T> {
    data: T;
  }
  export interface GetPurchaseOrdersResponse {
    payload?: { orders?: Array<Record<string, unknown>>; pagination?: { nextToken?: string } };
    errors?: Array<{ code?: string; message?: string }>;
  }
  export interface GetPurchaseOrdersStatusResponse {
    payload?: { ordersStatus?: Array<Record<string, unknown>> };
    errors?: Array<{ code?: string; message?: string }>;
  }
  export class VendorOrdersApiClient {
    constructor(configuration: ClientConfiguration);
    getPurchaseOrders(
      requestParameters?: VendorOrdersApiGetPurchaseOrdersRequest
    ): Promise<SpApiSdkResponse<GetPurchaseOrdersResponse>>;
    getPurchaseOrdersStatus(
      requestParameters?: VendorOrdersApiGetPurchaseOrdersStatusRequest
    ): Promise<SpApiSdkResponse<GetPurchaseOrdersStatusResponse>>;
  }
}
