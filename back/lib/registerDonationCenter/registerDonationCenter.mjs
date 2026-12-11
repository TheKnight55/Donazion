import mysql, {} from 'mysql2';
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
    // Does a donation center with this name already exist?
    const nameTaken = (name) => {
        return new Promise((resolve, reject) => {
            const selectQuery = "SELECT name FROM donazion.donation_center WHERE name=?";
            pool.query(selectQuery, [name], (error, rows) => {
                if (error) {
                    reject(new Error("Database error: " + error.message));
                }
                else {
                    resolve(rows && rows.length > 0);
                }
            });
        });
    };
    // Does a donation center with this email already exist?
    const emailTaken = (email) => {
        return new Promise((resolve, reject) => {
            const selectQuery = "SELECT name FROM donazion.donation_center WHERE email=?";
            pool.query(selectQuery, [email], (error, rows) => {
                if (error) {
                    reject(new Error("Database error: " + error.message));
                }
                else {
                    resolve(rows && rows.length > 0);
                }
            });
        });
    };
    // Insert the new donation center. A new center is always registered.
    // Resolves to the number of rows added (1 = success)
    const createCenter = (name, email, password) => {
        return new Promise((resolve, reject) => {
            const insertQuery = "INSERT INTO donazion.donation_center (name, email, password, registered) VALUES (?, ?, ?, TRUE)";
            pool.query(insertQuery, [name, email, password], (error, insertResult) => {
                if (error) {
                    // two requests can pass the checks above at the same time, the database still refuses the duplicate
                    if (error.code === "ER_DUP_ENTRY") {
                        reject(new Error("name or email already in use"));
                    }
                    else {
                        reject(new Error("Database error: " + error.message));
                    }
                }
                else {
                    resolve(insertResult.affectedRows);
                }
            });
        });
    };
    // Insert the location of the new donation center.
    // Resolves to the number of rows added (1 = success)
    const createLocation = (name, street, city, state, zipcode, latitude, longitude) => {
        return new Promise((resolve, reject) => {
            const insertQuery = "INSERT INTO donazion.location (donation_center_name, street, city, state, zipcode, latitude, longitude) VALUES (?, ?, ?, ?, ?, ?, ?)";
            pool.query(insertQuery, [name, street, city, state, zipcode, latitude, longitude], (error, insertResult) => {
                if (error) {
                    // the location table only allows one center per address and one per coordinate
                    if (error.code === "ER_DUP_ENTRY") {
                        reject(new Error("a donation center already exists at that address or those coordinates"));
                    }
                    else {
                        reject(new Error("Database error: " + error.message));
                    }
                }
                else {
                    resolve(insertResult.affectedRows);
                }
            });
        });
    };
    // Undo createCenter if the location could not be added.
    // The location, wishlist and inventory rows are removed by the cascade.
    const deleteCenter = (name) => {
        return new Promise((resolve, reject) => {
            const deleteQuery = "DELETE FROM donazion.donation_center WHERE name=?";
            pool.query(deleteQuery, [name], (error, deleteResult) => {
                if (error) {
                    reject(new Error("Database error: " + error.message));
                }
                else {
                    resolve(deleteResult.affectedRows);
                }
            });
        });
    };
    try {
        const name = typeof event.name === "string" ? event.name.trim() : event.name;
        const email = typeof event.email === "string" ? event.email.trim() : event.email;
        const password = event.password;
        const street = typeof event.street === "string" ? event.street.trim() : event.street;
        const city = typeof event.city === "string" ? event.city.trim() : event.city;
        const state = typeof event.state === "string" ? event.state.trim() : event.state;
        const zipcode = typeof event.zipcode === "string" ? event.zipcode.trim() : event.zipcode;
        // every field must exist and not be empty
        if (name === undefined)
            throw new Error("missing name field");
        if (name === "")
            throw new Error("empty name in name field");
        if (email === undefined)
            throw new Error("missing email field");
        if (email === "")
            throw new Error("empty email in email field");
        if (password === undefined)
            throw new Error("missing password field");
        if (password === "")
            throw new Error("empty password in password field");
        if (street === undefined)
            throw new Error("missing street field");
        if (street === "")
            throw new Error("empty street in street field");
        if (city === undefined)
            throw new Error("missing city field");
        if (city === "")
            throw new Error("empty city in city field");
        if (state === undefined)
            throw new Error("missing state field");
        if (state === "")
            throw new Error("empty state in state field");
        if (zipcode === undefined)
            throw new Error("missing zipcode field");
        if (zipcode === "")
            throw new Error("empty zipcode in zipcode field");
        if (event.latitude === undefined)
            throw new Error("missing latitude field");
        if (event.latitude === "")
            throw new Error("empty latitude in latitude field");
        if (event.longitude === undefined)
            throw new Error("missing longitude field");
        if (event.longitude === "")
            throw new Error("empty longitude in longitude field");
        // sizes from the database schema
        if (name.length > 50)
            throw new Error("name must be 50 characters or fewer");
        if (email.length > 50)
            throw new Error("email must be 50 characters or fewer");
        if (password.length > 60)
            throw new Error("password must be 60 characters or fewer");
        if (street.length > 50)
            throw new Error("street must be 50 characters or fewer");
        if (city.length > 50)
            throw new Error("city must be 50 characters or fewer");
        if (state.length > 50)
            throw new Error("state must be 50 characters or fewer");
        // zipcode is char(5)
        if (!/^\d{5}$/.test(zipcode))
            throw new Error("zipcode must be exactly 5 digits, like 01609");
        // latitude is between -90 and 90, longitude is between -180 and 180
        const latitude = Number(event.latitude);
        const longitude = Number(event.longitude);
        if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
            throw new Error("latitude must be a number between -90 and 90");
        }
        if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
            throw new Error("longitude must be a number between -180 and 180");
        }
        if (await nameTaken(name)) { // validate the name is free
            throw new Error("a donation center with that name already exists");
        }
        if (await emailTaken(email)) { // validate the email is free
            throw new Error("a donation center with that email already exists");
        }
        await createCenter(name, email, password); // add the center
        try {
            await createLocation(name, street, city, state, zipcode, latitude, longitude); // add its location
        }
        catch (locationError) {
            await deleteCenter(name); // no location, so no center
            throw locationError;
        }
        response.statusCode = 200;
        response.name = name;
        response.email = email;
        response.registered = true; // new centers always start registered
    }
    catch (error) {
        response.error = error.message; // pass back the reason it failed
    }
    // Since pool is defined OUTSIDE of lambda function, no need to end() or close()
    return response;
};
//# sourceMappingURL=registerDonationCenter.mjs.map