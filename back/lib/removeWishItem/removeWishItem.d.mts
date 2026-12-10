/**
 * Remove Wishlist Item use case (donation center)
 *
 * Incoming JSON:  { "name": "Some Center", "item": "Car Door" }
 *
 * Outgoing JSON:
 *   success: statusCode 200, name, item
 *   failure: statusCode 400, error
 */
interface RequestPayload {
    name: string;
    item: string;
}
export declare const handler: (event: RequestPayload) => Promise<any>;
export {};
//# sourceMappingURL=removeWishItem.d.mts.map