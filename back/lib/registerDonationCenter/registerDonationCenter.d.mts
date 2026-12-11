/**

 Incoming JSON payload (all the fields of a new donation center):

 {
   "name" : "Some Center",
   "email" : "a@b.com",
   "password" : "secret",
   "street" : "100 Institute Rd.",
   "city" : "Worcester",
   "state" : "MA",
   "zipcode" : "01609",
   "latitude" : 42.2767,
   "longitude" : -71.8080
 }
 */
interface RequestPayload {
    name: string;
    email: string;
    password: string;
    street: string;
    city: string;
    state: string;
    zipcode: string;
    latitude: number | string;
    longitude: number | string;
}
/**

 Outgoing JSON payload:

 { "statusCode" : 200 | 400,
   on success:

       will have "name" : "Some Center"

       will have "email" : "a@b.com"

       will have "registered" : true

   on failure:

       will have "error"

 }
 */
interface ResponsePayload {
    statusCode: number;
    name?: string;
    email?: string;
    registered?: boolean;
    error?: string;
}
export declare const handler: (event: RequestPayload) => Promise<ResponsePayload>;
export {};
//# sourceMappingURL=registerDonationCenter.d.mts.map