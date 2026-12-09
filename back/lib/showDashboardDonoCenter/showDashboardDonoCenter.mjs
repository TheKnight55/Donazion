import mysql from 'mysql2';
const pool = mysql.createPool({
    host: process.env.RDS_HOST,
    user: process.env.RDS_USER,
    password: process.env.RDS_PASSWORD,
    database: process.env.RDS_DATABASE,
    connectionLimit: 2,
});
export const handler = async (event) => {
    let response = { statusCode: 400 };
    const centerExists = (name) => {
        return new Promise((resolve, reject) => {
            const q = "SELECT name FROM donazion.donation_center WHERE name=?";
            pool.query(q, [name], (error, rows) => {
                if (error)
                    reject(new Error("Database error: " + error.message));
                else
                    resolve(rows && rows.length > 0);
            });
        });
    };
    // total number of items and total $ value of the whole inventory
    const getTotals = (name) => {
        return new Promise((resolve, reject) => {
            const q = "SELECT COUNT(*) AS totalItems, " +
                "COALESCE(SUM(market_value), 0) AS totalValue " +
                "FROM donazion.inventory WHERE donation_center_name=?";
            pool.query(q, [name], (error, rows) => {
                if (error) {
                    reject(new Error("Database error: " + error.message));
                }
                else {
                    const row = rows[0];
                    if (row === undefined) {
                        reject(new Error("Database error: no totals returned"));
                    }
                    else {
                        resolve(row);
                    }
                }
            });
        });
    };
    // the center's whole wishlist
    const getWishlist = (name) => {
        return new Promise((resolve, reject) => {
            const q = "SELECT item_name, market_value " +
                "FROM donazion.wishlist WHERE donation_center_name=? " +
                "ORDER BY item_name";
            pool.query(q, [name], (error, rows) => {
                if (error)
                    reject(new Error("Database error: " + error.message));
                else
                    resolve(rows);
            });
        });
    };
    try {
        const name = event.name;
        if (name === undefined)
            throw new Error("missing name field");
        if (name === "")
            throw new Error("empty name in name field");
        if (!(await centerExists(name))) {
            throw new Error("donation center not found");
        }
        const totals = await getTotals(name);
        const wishlist = await getWishlist(name);
        response.statusCode = 200;
        response.name = name;
        response.totalItems = Number(totals.totalItems);
        response.totalValue = Number(totals.totalValue);
        response.wishlist = wishlist;
    }
    catch (error) {
        response.error = error.message;
    }
    return response;
};
//# sourceMappingURL=showDashboardDonoCenter.mjs.map