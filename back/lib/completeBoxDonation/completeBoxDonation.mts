// Import the Lambda module
import mysql, { type ResultSetHeader, type QueryError } from 'mysql2'
import type { RowDataPacket } from 'mysql2/promise'

interface Item {
    name: string,
    marketPrice: number
}

interface DonationEvent {
    don_center?: string;
    items?: Item[];
}

interface DonationResponse {
    statusCode: number;
    error?: string;
}

// specify credentials. Created OUTSIDE handler, so it can be reused 
const pool = mysql.createPool({
    host: process.env.RDS_HOST!,
    user: process.env.RDS_USER!,
    password: process.env.RDS_PASSWORD!,
    database: process.env.RDS_DATABASE!,
    connectionLimit: 2, // keep small per lambda container
});
export const handler = async (event: DonationEvent): Promise<any> => {
    // assume this will fail until proven that it will succeed.
    let response: DonationResponse = { statusCode: 400 };
    // function that will Insert new ToDo list OR do nothing if already there
    const validateDCExists = (don_center: string) => {
        return new Promise((resolve, reject) => {
            // When creating a new list, it only inserts if not already there...
            const selectQuery = "SELECT * from donazion.donation_center where name=?";
            pool.query(selectQuery, [don_center], (error, rows) => {
                if (error) {
                    reject(new Error("Database error: " + error.message));
                }
                else {
                    resolve(rows);
                }
            });
        });
    };

    const exists = (dc_name: string, item_name: string) => {
        return new Promise<boolean>((resolve, reject) => {
            const insertQuery = "SELECT * from donazion.inventory where donation_center_name=? and item_name=?"
            pool.query<RowDataPacket[]>(insertQuery, [dc_name, item_name], (error, rows) => {
                if (error) {
                    reject(new Error("Database error: " + error.message));
                }
                else {
                    resolve(rows.length>0);
                }
            });
        });
    };

    // Note how this adds TYPES to the Promise (it will resolve to an array of string[])
    const insertItems = async (don_center: string, items: Item[]) => {
        for (let i=0; i<items.length; i++) {
            try {
                const entry_exists = await exists(don_center, items[i]!.name)
                if (!entry_exists) {
                    const insertQuery = "INSERT INTO donazion.inventory (donation_center_name, item_name, market_value) VALUES (?, ?, ?)"
                    await new Promise<ResultSetHeader>((resolve, reject) => {
                        pool.query<ResultSetHeader>(insertQuery, [don_center, items[i]?.name, items[i]?.marketPrice], (error, results) => {
                            if (error) {
                                reject(new Error("Database error: " + error.message));
                            } else {
                                resolve(results as ResultSetHeader)
                            }
                        });
                    })
                }
            } catch(error) {
                    console.error(error);
                    throw error;
            }
        }
    };
    let failed:number = 0
    for (let i = 0; i < event.items!.length; i++) {
    const currentItem:Item = event.items![i]!
    try {
      if (!currentItem.name || currentItem.name=="") {
        throw new Error("empty item name")
      }
      if (currentItem.marketPrice<=0) {
        throw new Error("invalid price")
      }
    } catch (error) {
      console.error(error)
      failed++
    }
  }
    try {
        const dc_name = event.don_center;
        if (dc_name !== undefined) {
            if (dc_name === "") {
                throw new Error("empty name in location field");
            }
            const new_items = event.items;
            if (new_items === undefined || new_items.length==0) {
                throw new Error("no items provided");
            }
            const dc_exists = await validateDCExists(dc_name); // validate dc exists
            if (dc_exists) {
                console.log("DC exists!");
                try {
                    await insertItems(dc_name, new_items);
                    if (failed == 0) {
                        response.statusCode = 200
                    } else if (failed < event.items!.length) {
                        response.statusCode = 207
                    }
                    console.log("Items successfully inserted!");
                } catch (error) {
                    throw error;
                }
            }
        }
        else {
            throw new Error("missing email field");
        }
    }
    catch (error) {
        console.error(error);
        response.statusCode = 400;
        response.error = error instanceof Error ? error.message : String(error);
    }
    // Since pool is defined OUTSIDE of lambda function, no need to end() or close()
    return response;
};