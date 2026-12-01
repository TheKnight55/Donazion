import mysql, { type ResultSetHeader} from 'mysql2'
import type { RowDataPacket } from 'mysql2/promise'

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
  category: string,
  name: string
}

/**
 * Outgoing JSON payload:
 * 
 * { "statusCode" : 200 | 207 | 400,
 *   on 200:
 *      will have the current list of "categoryItems" : {{category: "cat1", name: "name1", min_price: 5, max_price: 10}, 
 *                  {category: "cat2", name: "name2", min_price: 2, max_price: 6}, ...}
 *   on 207:
 *      will have the current list of "categoryItems" : {{category: "cat1", name: "name1", min_price: 5, max_price: 10}, 
 *                  {category: "cat2", name: "name2", min_price: 2, max_price: 6}, ...}
 *      but also a list of "error" that shows which items failed and for what : [{index: 1, error: "this item already exists in this category"}, ...]
 *   on 400:
 *      will still give a list of the current "categoryItems" from the database, but no changes were made
 *      also have a list of "error" that shows why each item failed
 * }
 */

interface CategoryItem extends RowDataPacket {
    category: string,
    name: string,
    min_price: number,
    max_price: number
  }

interface ResponsePayload {
  statusCode: number,        // always exists
  categoryItems?: CategoryItem[],
  error?: string
}

// specify credentials. Created OUTSIDE handler, so it can be reused 
const pool = mysql.createPool({
    host: process.env.RDS_HOST!,
    user: process.env.RDS_USER!,
    password: process.env.RDS_PASSWORD!,
    database: process.env.RDS_DATABASE!,
    connectionLimit: 2, // keep small per lambda container
    decimalNumbers: true // makes decimals not strings when sql returns them
})

export const handler = async (event: RequestPayload): Promise<any> => {
  // assume this will fail until proven that it will succeed
  let response:ResponsePayload = {statusCode: 400}

  const removeCatItem = (category: string, name: string) => {
    return new Promise<boolean>((resolve,reject) => {
      const removeQuery = "DELETE FROM donazion.category_item WHERE category=? AND name=?" // Because of the schema, should always give only 1 result
      pool.query<ResultSetHeader>(removeQuery, [category, name], (error, result) => {
        if (error) {
          reject("Database error: " + error.message)
        } else if (result.affectedRows == 1) {
          resolve(true)
        } else {
          reject("category item does not exist")
        }
      })
    })
  }

  const allCategoryItems = () => {
    return new Promise<CategoryItem[]>((resolve, reject) => {
      const selectQuery = "SELECT * FROM donazion.category_item"
      pool.query<CategoryItem[]>(selectQuery, (error, rows) => {
        if (error) {
          reject("Database error: " + error.message) // Should never happen
        } else {
          resolve(rows)
        }
      })
    })
  }

  try {
    const category = event.category
    const name = event.name
    if (!category) throw new Error("empty category") // If either category or name is empty, just give an error
    if (!name) throw new Error("empty item name")
    const result:boolean = await removeCatItem(category, name) // The database deals with the rest
    if (result) {
      response.statusCode = 200
    }
  } catch (error) {
    console.error(error)
    response.statusCode = 400
    response.error = error instanceof Error ? error.message : String(error)
  }

  try {
    response.categoryItems = await allCategoryItems()
  } catch (error) {
    console.error(error)
  }

  return response
}