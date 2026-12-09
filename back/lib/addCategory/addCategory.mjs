// Import the Lambda module
import mysql from 'mysql2';
// specify credentials. Created OUTSIDE handler, so it can be reused 
const pool = mysql.createPool({
    host: process.env.RDS_HOST,
    user: process.env.RDS_USER,
    password: process.env.RDS_PASSWORD,
    database: process.env.RDS_DATABASE,
    connectionLimit: 2, // keep small per lambda container
});
export const handler = async (event) => {
    // assume this will fail until proven that it will succeed.
    let response = { statusCode: 400 };
    const appendCategory = (name) => {
        return new Promise((resolve, reject) => {
            // When creating a new list, it only inserts if not already there...
            const insertQuery = "INSERT INTO donazion.category (name) VALUES (?)";
            pool.query(insertQuery, [name], (error, insertResult) => {
                if (error) {
                    reject(new Error("Database error: " + error.message));
                }
                else {
                    resolve(insertResult);
                }
            });
        });
    };
    const getCategories = () => {
        return new Promise((resolve, reject) => {
            const selectQuery = "SELECT name FROM donazion.category ORDER BY name";
            pool.query(selectQuery, (error, rows) => {
                if (error) {
                    reject(new Error("Database error: " + error.message));
                }
                else {
                    // extract out the entries into string[] array (in case any actually exist)
                    let justNames = rows.map((row) => (row.name));
                    resolve(justNames || []);
                }
            });
        });
    };
    const getPassword = () => {
        return new Promise((resolve, reject) => {
            const selectQuery = "SELECT password FROM donazion.organization_login";
            pool.query(selectQuery, [], (error, rows) => {
                if (error) {
                    reject(new Error("Database error: " + error.message));
                }
                else {
                    if (rows.length > 0 && rows[0]?.password !== undefined) {
                        resolve(rows[0]?.password ?? null);
                    }
                    else {
                        resolve(null);
                    }
                }
            });
        });
    };
    try {
        const hash = await getPassword();
        console.log("Token received:", event.token);
        console.log("Database hash:", hash);
        console.log("Match:", event.token === hash);
        if (event.token != hash) {
            console.log("Token received:", event.token);
            console.log("Database hash:", hash);
            console.log("Match:", event.token === hash);
            throw new Error("Invalid authentication token");
        }
        const name = event.name;
        if (name === undefined) {
            throw new Error("missing name field");
        }
        if (name === "") {
            throw new Error("empty name in category field");
        }
        if (name === "retrieve") {
            const names = await getCategories();
            response.statusCode = 200;
            response.names = names;
        }
        else {
            await appendCategory(name);
            const names = await getCategories();
            response.statusCode = 200;
            console.log("Added " + name + " to categories");
            response.names = names;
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
//# sourceMappingURL=addCategory.mjs.map
//# sourceMappingURL=addCategory.mjs.map