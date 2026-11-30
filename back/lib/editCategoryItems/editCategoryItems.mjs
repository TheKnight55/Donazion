import mysql, {} from 'mysql2';
// specify credentials. Created OUTSIDE handler, so it can be reused 
const pool = mysql.createPool({
    host: process.env.RDS_HOST,
    user: process.env.RDS_USER,
    password: process.env.RDS_PASSWORD,
    database: process.env.RDS_DATABASE,
    connectionLimit: 2, // keep small per lambda container
    decimalNumbers: true // makes decimals not strings when sql returns them
});
export const handler = async (event) => {
    // assume this will fail until proven that it will succeed
    let response = { statusCode: 400 };
    const editCatItem = (item) => {
        return new Promise((resolve, reject) => {
            const updateQuery = "UPDATE donazion.category_item SET min_price = ?, max_price = ? WHERE category = ?, name = ?";
            pool.query(updateQuery, [item.min_price, item.max_price, item.category, item.name], (error, result) => {
                if (error) {
                    reject(new Error("Database error: " + error.message));
                }
                else {
                    resolve(result);
                }
            });
        });
    };
    const allCategoryItems = () => {
        return new Promise((resolve, reject) => {
            const selectQuery = "SELECT * FROM donazion.category_item";
            pool.query(selectQuery, (error, rows) => {
                if (error) {
                    reject("Database error: " + error.message); // Should never happen
                }
                else {
                    resolve(rows);
                }
            });
        });
    };
    try {
        if (!event.categoryItem.category) {
            throw new Error("empty category");
        }
        if (!event.categoryItem.name) {
            throw new Error("empty item name");
        }
        if (Number(event.categoryItem.min_price) < 0) {
            throw new Error("minimum price is less than zero");
        }
        if (Number.isNaN(Number(event.categoryItem.min_price)) || Number.isNaN(Number(event.categoryItem.max_price))) { // Checks if the given min and max prices are numbers
            throw new Error("prices must be numbers");
        }
        if (Number(event.categoryItem.min_price) > Number(event.categoryItem.max_price)) {
            throw new Error("minimum price is greater than the maximum price");
        }
        await editCatItem(event.categoryItem);
        response.categoryItems = await allCategoryItems();
    }
    catch (error) {
        console.error(error);
        response.statusCode = 400;
        response.error = error instanceof Error ? error.message : String(error);
    }
    return response;
};
//# sourceMappingURL=editCategoryItems.mjs.map