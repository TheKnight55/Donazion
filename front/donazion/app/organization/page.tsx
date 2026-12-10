"use client"
import React from 'react'
//import axios from "axios"
import instance from "../aws"
import { refresh } from "next/cache";
import { useRouter } from "next/navigation"
import styles from "../page.module.css";

interface DashboardItem { // Individual category item
    name: string,
    minPrice: number,
    maxPrice: number
}

interface DashboardCategory { // Category
    name: string,
    items: DashboardItem[] // Holds its category items in a list
}

export default function OrganizationDashboard() {
    const [email, setEmail] = React.useState("")
    const [password, setPassword] = React.useState("")
    const [result, setResult] = React.useState("")
    const [redraw, setRedraw] = React.useState(0)
    const router = useRouter()
    const [categories, setCategories] = React.useState<DashboardCategory[]>([]);
    const [changePwd, setChangePwd] = React.useState(0)
    const [items, setItems] = React.useState<DashboardItem[]>([])
    const loadDashboard = () => {
        instance.post('/showDashboardOrg', {})
            .then((response) => {
                if (response.data.statusCode === 200) {
                    setCategories(response.data.categories);
                }
            }).catch(function (error) {
                console.log(error)
            });
    }

    React.useEffect(() => {
        loadDashboard()
    }, []);

    const readCSV = (file: File) => {
    const reader = new FileReader();

    reader.onload = (event) => {
        const csvText = event.target?.result as string;
        const records = parseCSV(csvText);
        // First row contains column names
        const headers = records[0];
        const nameIndex = headers.indexOf("name");
        const minIndex = headers.indexOf("minPrice");
        const maxIndex = headers.indexOf("maxPrice");
        if (nameIndex === -1 || minIndex === -1 || maxIndex === -1) {
            setResult("Invalid CSV headers");
            return;
        }
        const catItems: DashboardItem[] = records.slice(1).map(row => ({
            name: row[nameIndex],
            minPrice: Number(row[minIndex]),
            maxPrice: Number(row[maxIndex])
        }));
        setItems(catItems);
        console.log(catItems);
    };
    reader.readAsText(file);
};

    const parseCSV = (csvText: string): string[][] => {
        return csvText
            .trim()
            .split(/\r?\n/)
            .map(row => row.split(",").map(value => value.trim()));
    };

    const changePassword = () => {
        const email = document.getElementById("old_user") as HTMLInputElement
        const new_password = document.getElementById("new_pwd") as HTMLInputElement
        const new_password2 = document.getElementById("new_pwd2") as HTMLInputElement
        
        if (new_password.value==new_password2.value) {
            const hashedPwd=simpleHash(new_password.value)
            let endpoint = "/changePassword"
            instance.post(endpoint, {email: email.value, new_password: hashedPwd}).then((response) => {
            let status = response.data.statusCode
            let resultComp = response.data.body
            if (status == 200) {
                sessionStorage.setItem("token", response.data.token);
                setResult(resultComp)
                console.log("status"+status)
                router.push('/organization')
                console.log("LOGGED IN")
            } else {
                setResult("error:" + resultComp)
                console.log(status)
                console.log("error:" + resultComp)
                console.log("NOT LOGGED IN")
            }
        }).catch(function (error) {
          // this is a 500-type error, where there is no such API on the server side
          setResult(error)
        })
        } else {
          console.log("Passwords don't match")
        }
        setRedraw(redraw+1)
    }

    const addCategory = () => {
        const token = sessionStorage.getItem("token");
        const category = document.getElementById("category") as HTMLInputElement
        // just get all values from the response, and use that
        instance.post('/addCategory', {name: category.value, token: token}).then((response) => {
        let status = response.data.statusCode
        let resultComp = response.data.body
        if (status == 200) {
            setResult(resultComp)
            loadDashboard()
            console.log("status: "+status)
            console.log(">> "+categories+" <<")

        } else {
            setResult("error: " + resultComp)
            console.log(status)
        }
        }).catch(function (error) {
        // this is a 500-type error, where there is no such API on the server side
        setResult(error)
        })
        category.value = "" // Clears text box
        setRedraw(redraw+1)
    }

    const removeCategory = (c:string) => {
        // just get all values from the response, and use that
        instance.post('/removeCategory', {name: c}).then((response) => {
        let status = response.data.statusCode
        loadDashboard()
        let resultComp = response.data.body
        if (status == 200) {
            setResult(resultComp)
            console.log("status: "+status)
            console.log(">> "+categories+" <<")

        } else {
            setResult("error: " + resultComp)
            console.log(status)
        }
        }).catch(function (error) {
        // this is a 500-type error, where there is no such API on the server side
        setResult(error)
        })
        setRedraw(redraw+1)
    }

    function simpleHash(str: string) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
        // Multiply by 31 ((hash << 5) - hash) and add character code
        hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0; 
        }
        // Convert to unsigned 32-bit integer and then base-36 string
        return (hash >>> 0).toString(36);
    }

    function editCatItem(category: string, item: DashboardItem) {
        // Asks for the new variables of the item
        let newName = prompt("New item name?", item.name)
        if (newName == null) return // Means the user hit cancel, so the function is completely cancelled
        if (newName.trim() == "") newName = item.name // Means the user hit ok, but no input was given
        // In that case, I decided to make the old value equal to the new value
        let tNewMin = prompt("Minimum price?", String(item.minPrice))
        if (tNewMin == null) return // Not an error, the user just changed their mind
        if (!Number.isFinite(Number(tNewMin))) { // For numbers, it also checks if the given input is a valid number
            setResult("error: new minimum number must be a number")
            // Btw, I tried console.log(result), but sometimes it gives the previous result 
            // rather than the current result, which gives the wrong message
            console.log("error: new minimum number must be a number")
            return
        }
        if (tNewMin.trim() == "") tNewMin = String(item.minPrice)
        let tNewMax = prompt("Maximum price?", String(item.maxPrice))
        if (tNewMax == null) return
        if (!Number.isFinite(Number(tNewMax))) { // For numbers, it also checks if the given input is a valid number
            setResult("error: new maximum number must be a number")
            console.log("error: new maximum number must be a number")
            return
        }
        if (tNewMax.trim() == "") tNewMax = String(item.maxPrice)
        const newMin:number = Number(tNewMin) // Since both number inputs were already checked, this should be safe
        const newMax:number = Number(tNewMax)
        
        if (newMin < 0 || newMax < 0) { // Checks if both of the new prices are at least greater than zero
            setResult("error: new prices must be 0 or greater")
            console.log("error: new prices must be 0 or greater")
            return
        }

        if (newMin > newMax) { // Checks if the min price is greater than the max price
            setResult("error: maximum price must be greater than or equal to minimum price")
            console.log("error: maximum price must be greater than or equal to minimum price")
            return
        }

        if (newName === item.name && newMin === item.minPrice && newMax === item.maxPrice) { // No changes need to be made, function cancels
            console.log("no changes were given, function cancelled")
            return
        }

        console.log("Will now post")
        
        instance.post('/editCategoryItem', {
            category: category,
            oldName: item.name,
            newName: newName,
            new_min_price: newMin,
            new_max_price: newMax
        }).then((response) => {
            let status = response.data.statusCode
            loadDashboard()
            if (status === 200) {
                setResult("Category item updated successfully")
                console.log("Category item updated successfully")
            } else {
                setResult("error: " + response.data.error)
                console.log("error: " + response.data.error)
            }
        }).catch(function (error) {
            // this is a 500-type error, where there is no such API on the server side
            setResult(error)
        })
        setRedraw(redraw+1)
    }

    function removeCatItem(category:string, item:DashboardItem) {
        if (!confirm('Remove "' + item.name + '" from ' + category + '?')) return
        instance.post('/removeCategoryItem', {category:category, name:item.name}).then((response) => {
            let status = response.data.statusCode
            loadDashboard()
            if (status === 200) {
                setResult("Category item removed successfully")
                console.log("Category item removed successfully")
            } else {
                setResult("error: " + response.data.error)
                console.log("error: " + response.data.error)
            }
        }).catch(function (error) {
            // this is a 500-type error, where there is no such API on the server side
            setResult(error)
        })
        setRedraw(redraw+1)
    }

    function list_category(c:DashboardCategory) {
        return (
        <div key={c.name}>
            <li className={styles.clerks}>
              <h3>{c.name}</h3>
              <button onClick={() => add_catItems(c.name)}>Add category item</button>
              <button onClick={() => removeCategory(c.name)}>Remove Category</button>
              <ul>
                  {(c.items).map(i => (
                      <li key={i.name}>
                          {i.name}: ${i.minPrice.toFixed(2)} to ${i.maxPrice.toFixed(2)}
                          <button onClick={() => editCatItem(c.name, i)}>Edit</button>
                          <button onClick={() => removeCatItem(c.name, i)}>Remove</button>
                      </li>
                  ))}
              </ul>
              <input type="file" accept=".csv" onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {readCSV(file);}}}></input>
                <button 
                onClick={() => bulkUploadCatItems(c.name, items) }
                >Bulk Upload Items</button>
            </li>
          <br></br>
        </div>
          
        )
    }

    interface categoryItem {
        category: string,
        name: string,
        min_price: number,
        max_price: number
    }

    const add_catItems = (c:string) => {
        let catItems:categoryItem[] = [];
        let loop:boolean = true;
        while (loop) {
            const name = prompt("Item name?")
            if (!name || name.trim() === "") break
            const min = prompt("Minimum price?")
            if (min == null || min.trim() == "") break
            const max = prompt("Maximum price?")
            if (max == null || max.trim() == "") break
            const addAnother = prompt("Add another item? (y/n)")
            if (!addAnother || addAnother[0].toLowerCase() != "y") { // If the first character of the input is y, it accepts
                loop = false // breaks the loop
            }
            // If any of the values are empty, it doesn't even push it to the list
            if (!name || min == null || max == null || Number.isNaN(Number(min)) || Number.isNaN(Number(max))) continue
            catItems.push({category: c, name: name, min_price: Number(min), max_price: Number(max)})
        }
        if (catItems.length == 0) return // If the list is completely empty, it doesn't even do the post
        instance.post('/uploadCategoryItems', {categoryItems: catItems}).then((response) => {
            let status = response.data.statusCode
            if (status == 200) {
                setResult("Item(s) added")
                console.log("status: "+status)
                console.log("Cat item(s) added correctly")
            } else if (status == 207) {
                setResult("Some items failed: " + JSON.stringify(response.data.error))
                console.log("status: " + status)
                console.log("One or more cat items failed")
            } else {
                setResult("error: " + JSON.stringify(response.data.error))
                console.log(status)
                console.log("cat item(s) failed")
            }
            loadDashboard()
        }).catch(function (error) {
            // this is a 500-type error, where there is no such API on the server side
            setResult(error)
        })
        setRedraw(redraw+1)
    }

    // If one item is wrong, the whole function will fail
    function bulkUploadCatItems(category:string, items:DashboardItem[]) {
        interface catItem {
            category: string,
            name: string,
            min_price: number,
            max_price: number
        }

        let catItems:catItem[] = []

        for (let i = 0; i < items.length; i++) {
            const name:string = items[i].name
            const minPrice:number = items[i].minPrice
            const maxPrice:number = items[i].maxPrice
            const testMinPrice:any = items[i].minPrice
            const testMaxPrice:any = items[i].maxPrice

            if (testMinPrice == null || testMinPrice == "") {
                setResult("error: minimum price for item " + i + " is empty")
                console.log("error: minimum price for item " + i + " is empty")
                return
            }

            if (testMaxPrice == null || testMaxPrice == "") {
                setResult("error: maximum price for item " + i + " is empty")
                console.log("error: maximum price for item " + i + " is empty")
                return
            }

            if (!category) {
                setResult("error: category for item " + i + " is empty")
                console.log("error: category for item " + i + " is empty")
                return
            } else if (!(items[i].name)) {
                setResult("error: item name for " + i + " is empty")
                console.log("error: item name for " + i + " is empty")
                return
            } else if (!Number.isFinite(Number(minPrice)) || !Number.isFinite(Number(maxPrice))) {
                setResult("error: give price for item " + i + " is not a number")
                console.log("error: give price for item " + i + " is not a number")
                return
            }
            let item:catItem = {category: category, name:name, min_price: minPrice, max_price: maxPrice}
            catItems.push(item)
        }
        if (catItems.length == 0) {
            setResult("error: list of items is empty")
            console.log("error: list of items is empty")
            return
        }
        instance.post('/uploadCategoryItems', {categoryItems: catItems}).then((response) => {
            let status = response.data.statusCode
            loadDashboard()
            if (status == 200) {
                setResult("All cat item(s) uploaded successfully")
                console.log("All cat item(s) uploaded successfully")
            } else if (status == 207) {
                setResult("One or more cat items failed")
                console.log("One or more cat items failed")
            } else {
                setResult("All cat item(s) failed")
                console.log("All cat item(s) failed")

            }
        })
    }
    const upload_catItems = (category: string) => {
        let loop:boolean = true;
        while (loop) {
            const name = prompt("Item name?")
            if (!name || name.trim() === "") break
            const min = prompt("Minimum price?")
            if (min == null || min.trim() == "") break
            const max = prompt("Maximum price?")
            if (max == null || max.trim() == "") break
            const addAnother = prompt("Add another item? (y/n)")
            if (!addAnother || addAnother[0].toLowerCase() != "y") { // If the first character of the input is y, it accepts
                loop = false // breaks the loop
            }
            // If any of the values are empty, it doesn't even push it to the list
            if (!name || min == null || max == null || Number.isNaN(Number(min)) || Number.isNaN(Number(max))) continue
            items.push({name: name, minPrice: Number(min), maxPrice: Number(max)})
        }
        if (items.length == 0) return // If the list is completely empty, it doesn't even do the post
        instance.post('/bulkUploadItems', {category: category, categoryItems: items}).then((response) => {
            let status = response.data.statusCode
            if (status == 200) {
                setResult("Item(s) added")
                console.log("status: "+status)
                console.log("Cat item(s) added correctly")
            } else if (status == 207) {
                setResult("Some items failed: " + JSON.stringify(response.data.error))
                console.log("status: " + status)
                console.log("One or more cat items failed")
            } else {
                setResult("error: " + JSON.stringify(response.data.error))
                console.log(status)
                console.log("cat item(s) failed")
            }
            loadDashboard()
        }).catch(function (error) {
            // this is a 500-type error, where there is no such API on the server side
            setResult(error)
        })
        setRedraw(redraw+1)
    }

    return (
        <main>
            <header className="org-header">
                <div className="org-title">
                    <span>Organization</span>
                </div>
                <div className="org-navigation">
                    <button onClick={() => router.push("/organization")}>
                        Dashboard
                    </button>
                    <button onClick={() => setChangePwd(1)}>
                        Change Password
                    </button>
                    {changePwd==1 && (
                        <div>
                            <h2>Username:</h2>
                            <input id="old_user"></input>
                            <h2>New Password:</h2>
                            <input id="new_pwd" type="password"></input>
                            <h2>Confirm Password:</h2>
                            <input id="new_pwd2" type="password"></input>
                            <button onClick={() => changePassword()}>Set Password</button>
                            <button onClick={() => setChangePwd(0)}>Close</button>
                        </div>
                    )}
                    <br></br>
                    <button onClick={() => router.push("/organization/donation-centers")}>
                        List Donation Centers
                    </button>
                </div>
            </header>
            <div className="dashboard">
                <h2>Organization Dashboard</h2>
                <div className="dashboard-buttons">
                    <button
                     onClick={() =>router.push("/organization/donation-centers")}
                    >List Donation Centers</button>
                </div>
                <section className="categories">
                    <h2>Categories</h2>
                    <h3 className='error'>{result}</h3>
                    {
                        categories.map(c => 
                            list_category(c) 
                        )
                    }
                    <input id="category"></input>
                    <button className={styles.addCategory} onClick={() => addCategory()}>Add Category</button>
                </section>
            </div>
        </main>
    )
}