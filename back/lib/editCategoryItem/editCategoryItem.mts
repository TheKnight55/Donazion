import mysql, { type ResultSetHeader} from 'mysql2'
import type { RowDataPacket } from 'mysql2/promise'

/**
 * Edit Category Item use case
 * 
 * If the category does not exist, return 400 error
 * If there is no item with the that name and category, return 400 error
 * If the minimum price is higher than the maximum price, return 400 error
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
    oldName: string,
    newName?: string,
    new_min_price?: number,
    new_max_price?: number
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

  const getCurrentCatItem = (category:string, name:string) => { // Checks if the cat item currently exists and returns it's information
    return new Promise<CategoryItem>((resolve, reject) => {
      const getQuery = "SELECT * FROM donazion.category_item WHERE category=? AND name=?"
      pool.query<CategoryItem[]>(getQuery, [category, name], (error, rows) => {
        if (error) {
          reject(new Error("Database error: " + error.message))
        } else if (rows[0]) {
          resolve(rows[0])
        } else {
          reject(new Error("category item does not exist"))
        }
      })
    })
  }

  const editCatItem = (category: string, oldName: string, newItem: CategoryItem) => {
    return new Promise<boolean>((resolve, reject) => {
      const updateQuery = "UPDATE donazion.category_item SET name = ?, min_price = ?, max_price = ? WHERE category = ? AND name = ?"
      pool.query<ResultSetHeader>(updateQuery, [newItem.name, newItem.min_price, newItem.max_price, category, oldName], (error, result) => {
        if (error) {
          reject(new Error("Database error: " + error.message)) // If getCurrentCatItem ran first, this shouldn't happen
        } else {
          resolve(result.affectedRows > 0) // If it exists, which is should because we checked if it exists in getCurrentCatItem, then it will return true, else false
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
    const category:string = event.category
    if (!category) throw new Error("empty category") // Both of these are needed to find the correct category item
    if (!event.oldName) throw new Error("empty old name")
    const currentItem:CategoryItem = await getCurrentCatItem(category, event.oldName)
    let newItem:CategoryItem = {...currentItem} // Copies every value from current item to new item
    // By default, new item is the same as old item, 
    // but if new data was given, then it will replace that old data with the new data

    if (event.newName) { // If new name exists
      newItem.name = event.newName // replace new item name with the new name
    }
    if (event.new_min_price != null) {
      const min = Number(event.new_min_price)
      if (String(event.new_min_price).trim() === "" || !Number.isFinite(min)) throw new Error("minimum price must be a number")
      if (min < 0) throw new Error("minimum price must be 0 or greater")
      newItem.min_price = min
    }
    if (event.new_max_price != null) {
      const max = Number(event.new_max_price)
      if (String(event.new_max_price).trim() === "" || !Number.isFinite(max)) throw new Error("maximum price must be a number")
      if (max < 0) throw new Error("maximum price must be 0 or greater")
      newItem.max_price = max
    }
    if (newItem.max_price < newItem.min_price) throw new Error("maximum price must be greater than or equal to the minimum price")
    const result:boolean = await editCatItem(category, currentItem.name, newItem)

    if (result) {
      response.statusCode = 200
    } else {
      throw new Error("During update, the category item was not found")
    }
    
  } catch (error) {
    console.error(error)
    response.statusCode = 400
    response.error = error instanceof Error ? error.message : String(error)
  }

  // No matter what, this will always return the current category items
  // the status code and error determine whether it worked or not
  try { 
    response.categoryItems = await allCategoryItems()
  } catch (error) {
    console.error(error)
  }

  return response
}