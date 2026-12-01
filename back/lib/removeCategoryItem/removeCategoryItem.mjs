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
    const removeCatItem = (category, name) => {
        return new Promise((resolve, reject) => {
            const removeQuery = "DELETE FROM donazion.category_item WHERE category=? AND name=?"; // Because of the schema, should always give only 1 result
            pool.query(removeQuery, [category, name], (error, result) => {
                if (error) {
                    reject("Database error: " + error.message);
                }
                else if (result.affectedRows == 1) {
                    resolve(true);
                }
                else {
                    reject("category item does not exist");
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
        const category = event.category;
        const name = event.name;
        if (!category)
            throw new Error("empty category"); // If either category or name is empty, just give an error
        if (!name)
            throw new Error("empty item name");
        const result = await removeCatItem(category, name); // The database deals with the rest
        if (result) {
            response.statusCode = 200;
        }
    }
    catch (error) {
        console.error(error);
        response.statusCode = 400;
        response.error = error instanceof Error ? error.message : String(error);
    }
    try {
        response.categoryItems = await allCategoryItems();
    }
    catch (error) {
        console.error(error);
    }
    return response;
};
//# sourceMappingURL=removeCategoryItem.mjs.map