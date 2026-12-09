import mysql from 'mysql2'
import type { RowDataPacket } from 'mysql2/promise'

/**
 * List Inventory use case (donation center)
 *
 * Incoming JSON:  { "name": "Some Center", "page": 0, "pageSize": 10 }   (page, pageSize optional)
 *
 * Outgoing JSON:
 *   success: statusCode 200, items[], page, pageSize, totalRows (for pagination only)
 *   failure: statusCode 400, error
 */
interface RequestPayload {
  name: string
  page?: number
  pageSize?: number
}

interface ItemRow extends RowDataPacket {
  item_name: string
  market_value: number
}

interface CountRow extends RowDataPacket {
  totalRows: number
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

  // one page of items
  const listItems = (name: string, limit: number, offset: number) => {
    return new Promise<ItemRow[]>((resolve, reject) => {
      const q = "SELECT item_name, market_value " +
                "FROM donazion.inventory WHERE donation_center_name=? " +
                "ORDER BY item_name, market_value LIMIT ? OFFSET ?"
      pool.query<ItemRow[]>(q, [name, limit, offset], (error, rows) => {
        if (error) reject(new Error("Database error: " + error.message))
        else resolve(rows)
      })
    })
  }

  // how many rows exist in total, so the page can work out the number of pages
  const countItems = (name: string) => {
    return new Promise<number>((resolve, reject) => {
      const q = "SELECT COUNT(*) AS totalRows FROM donazion.inventory WHERE donation_center_name=?"
      pool.query<CountRow[]>(q, [name], (error, rows) => {
        if (error) {
          reject(new Error("Database error: " + error.message))
        } else {
          const row = rows[0]
          if (row === undefined) {
            reject(new Error("Database error: no count returned"))
          } else {
            resolve(Number(row.totalRows))
          }
        }
      })
    })
  }

  try {
    const name = event.name
    if (name === undefined) throw new Error("missing name field")
    if (name === "")        throw new Error("empty name in name field")

    // client input: force whole numbers and cap the page size
    const page = Math.max(0, Math.floor(Number(event.page ?? 0)) || 0)
    const pageSize = Math.min(50, Math.max(1, Math.floor(Number(event.pageSize ?? 10)) || 10))

    if (!(await centerExists(name))) {
      throw new Error("donation center not found")
    }

    response.items = await listItems(name, pageSize, page * pageSize)
    response.totalRows = await countItems(name)
    response.page = page
    response.pageSize = pageSize
    response.statusCode = 200
  } catch (error) {
    response.error = (error as Error).message
  }

  return response
}