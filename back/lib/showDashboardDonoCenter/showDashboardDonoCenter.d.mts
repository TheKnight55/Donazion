/**
 * Show Dashboard use case (donation center)
 *
 * Incoming JSON:  { "name": "Some Center" }
 *
 * Outgoing JSON:
 *   success: statusCode 200, name, totalItems, totalValue, wishlist[{item_name, market_value}]
 *   failure: statusCode 400, error
 */
interface RequestPayload {
    name: string;
}
export declare const handler: (event: RequestPayload) => Promise<any>;
export {};
//# sourceMappingURL=showDashboardDonoCenter.d.mts.map