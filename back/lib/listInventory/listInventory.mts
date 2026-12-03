import mysql from 'mysql2'
import type { RowDataPacket } from 'mysql2/promise'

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
  name: string
  page?: number
  pageSize?: number
}

interface ItemRow extends RowDataPacket {
  item_name: string
  market_value: number
  quantity: number
}

interface TotalRow extends RowDataPacket {
  totalRows: number
  totalItems: number
  totalValue: number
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
      const q = "SELECT item_name, market_value, quantity " +
                "FROM donazion.inventory WHERE donation_center_name=? " +
                "ORDER BY item_name, market_value LIMIT ? OFFSET ?"
      pool.query<ItemRow[]>(q, [name, limit, offset], (error, rows) => {
        if (error) reject(new Error("Database error: " + error.message))
        else resolve(rows)
      })
    })
  }

  // totals across ALL pages, for the page count and the dashboard
  const getTotals = (name: string) => {
    return new Promise<TotalRow>((resolve, reject) => {
      const q = "SELECT COUNT(*) AS totalRows, " +
                "COALESCE(SUM(quantity), 0) AS totalItems, " +
                "COALESCE(SUM(quantity * market_value), 0) AS totalValue " +
                "FROM donazion.inventory WHERE donation_center_name=?"
      pool.query<TotalRow[]>(q, [name], (error, rows) => {
        if (error) {
          reject(new Error("Database error: " + error.message))
        } else {
          const row = rows[0]
          if (row === undefined) {
            reject(new Error("Database error: no totals returned"))
          } else {
            resolve(row)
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

    const items = await listItems(name, pageSize, page * pageSize)
    const totals = await getTotals(name)

    response.statusCode = 200
    response.items = items
    response.page = page
    response.pageSize = pageSize
    response.totalRows = Number(totals.totalRows)
    response.totalItems = Number(totals.totalItems)
    response.totalValue = Number(totals.totalValue)
  } catch (error) {
    response.error = (error as Error).message
  }

  return response
}