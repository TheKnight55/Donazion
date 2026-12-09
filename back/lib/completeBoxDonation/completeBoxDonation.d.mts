interface Item {
    name: string;
    marketPrice: number;
}
interface DonationEvent {
    don_center?: string;
    items?: Item[];
}
export declare const handler: (event: DonationEvent) => Promise<any>;
export {};
//# sourceMappingURL=completeBoxDonation.d.mts.map