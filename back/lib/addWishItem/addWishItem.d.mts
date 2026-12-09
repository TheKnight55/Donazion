/**
 * Add Wishlist Item use case (donation center)
 *
 * Incoming JSON:  { "name": "Some Center", "item": "Car Door", "marketValue": 200 }
 *
 * Outgoing JSON:
 *   success: statusCode 200, name, item, marketValue
 *   failure: statusCode 400, error
 */
interface RequestPayload {
    name: string;
    item: string;
    marketValue: number;
}
export declare const handler: (event: RequestPayload) => Promise<any>;
export {};
//# sourceMappingURL=addWishItem.d.mts.map