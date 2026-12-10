import mysql, { type ResultSetHeader } from 'mysql2'
import type { RowDataPacket } from 'mysql2/promise'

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
  name: string
  item: string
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

  // Resolves to the number of rows deleted (1 = removed, 0 = it wasn't on the wishlist)
  const removeItem = (name: string, item: string) => {
    return new Promise<number>((resolve, reject) => {
      const q = "DELETE FROM donazion.wishlist WHERE donation_center_name=? AND item_name=?"
      pool.query<ResultSetHeader>(q, [name, item], (error, result) => {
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

    if (!(await centerExists(name))) {
      throw new Error("donation center not found")
    }

    const removed = await removeItem(name, item)
    if (removed === 0) {
      throw new Error("item not on wishlist")
    }

    response.statusCode = 200
    response.name = name
    response.item = item
  } catch (error) {
    response.error = (error as Error).message
  }

  return response
}