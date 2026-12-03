/**
 * List Inventory use case (donation center)
 *
 * Incoming JSON:  { "name": "Some Center", "page": 0, "pageSize": 10 }   (page, pageSize optional)
 *
 * Outgoing JSON:
 *   success: statusCode 200, items[], page, pageSize, totalRows, totalItems, totalValue
 *   failure: statusCode 400, error
 */
interface RequestPayload {
    name: string;
    page?: number;
    pageSize?: number;
}
export declare const handler: (event: RequestPayload) => Promise<any>;
export {};
//# sourceMappingURL=listInventory.d.mts.map