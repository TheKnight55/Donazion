import mysql, { type ResultSetHeader } from 'mysql2'
import type { RowDataPacket } from 'mysql2/promise'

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
  name: string
  item: string
  marketValue: number
}

interface CenterRow extends RowDataPacket {
  name: string
}

const pool = mysql.createPool({
    host:     process.env.RDS_HOST!,
    user:     process.env.RDS_USER!,
    password: process.env.RDS_PASSWORD!,
    database: process.env.RDS_DATABASE!,
    connectionLimit: 2,
})

export const handler = async (event: RequestPayload): Promise<any> => {
  let response: any = { statusCode: 400 }

  const centerExists = (name: string) => {
    return new Promise<boolean>((resolve, reject) => {
      const q = "SELECT name FROM donazion.donation_center WHERE name=?"
      pool.query<CenterRow[]>(q, [name], (error, rows) => {
        if (error) reject(new Error("Database error: " + error.message))
        else resolve(rows && rows.length > 0)
      })
    })
  }

  // INSERT IGNORE skips a duplicate (center, item) pair instead of failing.
  // affectedRows: 1 = added, 0 = it was already on the wishlist
  const addItem = (name: string, item: string, marketValue: number) => {
    return new Promise<number>((resolve, reject) => {
      const q = "INSERT IGNORE INTO donazion.wishlist (donation_center_name, item_name, market_value) VALUES (?, ?, ?)"
      pool.query<ResultSetHeader>(q, [name, item, marketValue], (error, result) => {
        if (error) reject(new Error("Database error: " + error.message))
        else resolve(result.affectedRows)
      })
    })
  }

  try {
    const name = event.name
    const item = typeof event.item === "string" ? event.item.trim() : event.item

    if (name === undefined) throw new Error("missing name field")
    if (name === "")        throw new Error("empty name in name field")
    if (item === undefined) throw new Error("missing item field")
    if (item === "")        throw new Error("empty item in item field")
    if (event.marketValue === undefined || event.marketValue === null || (event.marketValue as unknown) === "") {
      throw new Error("missing marketValue field")
    }

    const marketValue = Number(event.marketValue)
    if (!Number.isFinite(marketValue) || marketValue < 0) {
      throw new Error("marketValue must be a number that is 0 or more")
    }

    if (!(await centerExists(name))) {
      throw new Error("donation center not found")
    }

    const added = await addItem(name, item, marketValue)
    if (added === 0) {
      throw new Error("item already on wishlist")
    }

    response.statusCode = 200
    response.name = name
    response.item = item
    response.marketValue = marketValue
  } catch (error) {
    response.error = (error as Error).message
  }

  return response
}