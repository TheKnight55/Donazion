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
    // one page of items
    const listItems = (name, limit, offset) => {
        return new Promise((resolve, reject) => {
            const q = "SELECT item_name, market_value, quantity " +
                "FROM donazion.inventory WHERE donation_center_name=? " +
                "ORDER BY item_name, market_value LIMIT ? OFFSET ?";
            pool.query(q, [name, limit, offset], (error, rows) => {
                if (error)
                    reject(new Error("Database error: " + error.message));
                else
                    resolve(rows);
            });
        });
    };
    // totals across ALL pages, for the page count and the dashboard
    const getTotals = (name) => {
        return new Promise((resolve, reject) => {
            const q = "SELECT COUNT(*) AS totalRows, " +
                "COALESCE(SUM(quantity), 0) AS totalItems, " +
                "COALESCE(SUM(quantity * market_value), 0) AS totalValue " +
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
    try {
        const name = event.name;
        if (name === undefined)
            throw new Error("missing name field");
        if (name === "")
            throw new Error("empty name in name field");
        // client input: force whole numbers and cap the page size
        const page = Math.max(0, Math.floor(Number(event.page ?? 0)) || 0);
        const pageSize = Math.min(50, Math.max(1, Math.floor(Number(event.pageSize ?? 10)) || 10));
        if (!(await centerExists(name))) {
            throw new Error("donation center not found");
        }
        const items = await listItems(name, pageSize, page * pageSize);
        const totals = await getTotals(name);
        response.statusCode = 200;
        response.items = items;
        response.page = page;
        response.pageSize = pageSize;
        response.totalRows = Number(totals.totalRows);
        response.totalItems = Number(totals.totalItems);
        response.totalValue = Number(totals.totalValue);
    }
    catch (error) {
        response.error = error.message;
    }
    return response;
};
//# sourceMappingURL=listInventory.mjs.map