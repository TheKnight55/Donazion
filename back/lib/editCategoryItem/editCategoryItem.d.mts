/**
 * Edit Category Item use case
 *
 * If the category does not exist, return 400 error
 * If there is already an item with the same name and category, return 400 error
 * If the minimum price is higher than the maximum price, return 400 error
 * If multiple items are given and one or more failed, but not all, return 207 error
 */
/**
 * Incoming JSON payload:
 *
 * {
 *   "categoryItems" : [{
 *     "category" : "cat1",
 *     "name" : "name1",
 *     "min_price" : 2,
 *     "max_price" : 6,
 *    },
 *    ...]
 *  }
 */
interface RequestPayload {
    category: string;
    oldName: string;
    newName?: string;
    new_min_price?: number;
    new_max_price?: number;
}
export declare const handler: (event: RequestPayload) => Promise<any>;
export {};
//# sourceMappingURL=editCategoryItem.d.mts.map