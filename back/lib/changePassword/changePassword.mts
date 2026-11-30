// Import the Lambda module
import mysql from 'mysql2';
import type { RowDataPacket } from 'mysql2/promise'

interface ChangePwdEvent {
    email?: string;
    new_password?: string;
}

interface ChangePwdResponse {
    statusCode: number;
    email?: string;
    new_password?: string;
    error?: string;
}

interface EmailRow extends RowDataPacket {
    email: string;
}

// specify credentials. Created OUTSIDE handler, so it can be reused 
const pool = mysql.createPool({
    host: process.env.RDS_HOST!,
    user: process.env.RDS_USER!,
    password: process.env.RDS_PASSWORD!,
    database: process.env.RDS_DATABASE!,
    connectionLimit: 2, // keep small per lambda container
});
export const handler = async (event: ChangePwdEvent): Promise<any> => {
    // assume this will fail until proven that it will succeed.
    let response: ChangePwdResponse  = { statusCode: 400 };
    // function that will Insert new ToDo list OR do nothing if already there
    const validateOrgExists = (email: string) => {
        return new Promise((resolve, reject) => {
            // When creating a new list, it only inserts if not already there...
            const selectQuery = "SELECT * from donazion.organization_login where email=?";
            pool.query<EmailRow[]>(selectQuery, [email], (error, rows) => {
                if (error) {
                    reject(new Error("Database error: " + error.message));
                }
                else {
                    resolve(rows && rows.length > 0);
                }
            });
        });
    };

    interface PasswordRow extends RowDataPacket {
        password: string;
    }

    // Note how this adds TYPES to the Promise (it will resolve to an array of string[])
    const setPassword = (email: string, password: string) => {
        return new Promise<boolean>((resolve, reject) => {
            const updateQuery = "UPDATE donazion.organization_login SET password = ? WHERE email = ?";

            pool.query(updateQuery, [password, email], (error, result) => {
                if (error) {
                    reject(new Error("Database error: " + error.message));
                }
                else {
                    resolve((result as any).affectedRows > 0);
                }
            });
        });
    };
    try {
        const email = event.email;
        if (email !== undefined) {
            if (email === "") {
                throw new Error("empty email in email field");
            }
            const password = event.new_password;
            if (password === undefined || password === "") {
                throw new Error("empty password in password field");
            }
            const exists = await validateOrgExists(email); // validate organization exists
            if (exists) {
                console.log("Email exists!");
                const new_password = await setPassword(email, password);
                if (new_password) {
                    response.statusCode = 200; // success!
                    response.email = email;
                    response.new_password = password;
                    console.log("Password changed!");
                }
                else {
                    response.statusCode = 400; // failure
                    response.email = email;
                    response.new_password = password;
                    console.log("Passwords couldn't be changed");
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
//# sourceMappingURL=changePassword.mjs.map