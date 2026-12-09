/**
 * Find Donation Centers by Wishlist Items
 *
 * This Lambda handles two requests:
 *
 * 1. Initial page load:
 *    Returns all distinct wishlist item names.
 *
 * 2. Search:
 *    Returns registered donation centers that have
 *    at least one of the requested items on their wishlist.
 */
interface ResponsePayload {
    statusCode: number;
    items?: string[];
    donationCenters?: DonationCenter[];
    error?: string;
}
interface DonationCenter {
    name: string;
    email: string;
    street: string;
    city: string;
    state: string;
    zipcode: string;
    latitude: number;
    longitude: number;
}
export declare const handler: (event: any) => Promise<ResponsePayload>;
export {};
//# sourceMappingURL=listDonationCentersWish.d.mts.map