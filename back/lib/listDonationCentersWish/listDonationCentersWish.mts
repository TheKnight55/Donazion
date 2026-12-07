import mysql from 'mysql2'
import type { RowDataPacket } from 'mysql2/promise'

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
    statusCode: number,
    items?: string[],
    donationCenters?: DonationCenter[],
    error?: string
}

interface DonationCenter {
    name: string,
    email: string,
    street: string,
    city: string,
    state: string,
    zipcode: string,
    latitude: number,
    longitude: number
}

interface WishlistItemRow extends RowDataPacket {
    item_name: string
}

interface DonationCenterRow extends RowDataPacket {
    name: string,
    email: string,
    street: string,
    city: string,
    state: string,
    zipcode: string,
    latitude: number,
    longitude: number
}

// Specify credentials. Created OUTSIDE handler, so it can be reused.
const pool = mysql.createPool({
    host: process.env.RDS_HOST!,
    user: process.env.RDS_USER!,
    password: process.env.RDS_PASSWORD!,
    database: process.env.RDS_DATABASE!,
    connectionLimit: 2,
})

export const handler = async (event: any): Promise<ResponsePayload> => {

    try {

        // Get the request data.
        // Supports both direct event data and API Gateway body data.
        if (typeof event.body === "string") {
            event = JSON.parse(event.body)
        }

        /*
         * REQUEST 1:
         * Page initially loads.
         * Return all available wishlist item names.
         */
        if (event.items === undefined) {

            const selectQuery = `
                SELECT DISTINCT w.item_name

                FROM donazion.wishlist w

                INNER JOIN donazion.donation_center dc
                    ON w.donation_center_name = dc.name

                WHERE dc.registered = 1

                ORDER BY w.item_name
            `

            const [rows] = await pool.promise().query<WishlistItemRow[]>(
                selectQuery
            )

            const items = rows.map((row) => row.item_name)

            return {
                statusCode: 200,
                items: items
            }
        }

        /*
         * REQUEST 2:
         * Donor selected wishlist items and clicked Search.
         * Validate the selected items before querying.
         */
        if (
            !Array.isArray(event.items) ||
            event.items.length === 0 ||
            !event.items.every(
                (item: any) => typeof item === "string" && item.trim().length > 0
            )
        ) {
            return {
                statusCode: 400,
                error: "Please select at least one valid wishlist item."
            }
        }

        const selectQuery = `
            SELECT DISTINCT
                dc.name,
                dc.email,
                l.street,
                l.city,
                l.state,
                l.zipcode,
                l.latitude,
                l.longitude

            FROM donazion.donation_center dc

            LEFT JOIN donazion.location l
                ON dc.name = l.donation_center_name

            INNER JOIN donazion.wishlist w
                ON dc.name = w.donation_center_name

            WHERE dc.registered = 1
                AND w.item_name IN (?)

            ORDER BY dc.name
        `

        const [rows] = await pool.promise().query<DonationCenterRow[]>(
            selectQuery,
            [event.items]
        )

        const donationCenters: DonationCenter[] = rows.map((row) => ({
            name: row.name,
            email: row.email,
            street: row.street,
            city: row.city,
            state: row.state,
            zipcode: row.zipcode,
            latitude: row.latitude,
            longitude: row.longitude
        }))

        return {
            statusCode: 200,
            donationCenters: donationCenters
        }

    } catch (error) {

        console.error("Database error:", error)

        return {
            statusCode: 500,
            error: error instanceof Error
                ? error.message
                : String(error)
        }
    }
}