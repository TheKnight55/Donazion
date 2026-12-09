'use client'                     // NEED THIS to be able to embed HTML in TSX file
import React from 'react'
import instance from "../aws"
import { useRouter } from 'next/navigation'
import styles from "../page.module.css";


export default function DonationCenters() {
  const [centerName, setCenterName] = React.useState("")
  const [removeName, setRemoveName] = React.useState("")
  const [inventoryName, setInventoryName] = React.useState("")
  const [result, setResult] = React.useState("")
  const [redraw, setRedraw] = React.useState(0)

  // list inventory state
  const [items, setItems] = React.useState<any[]>([])
  const [loadedName, setLoadedName] = React.useState("")     // the center the table below belongs to
  const [page, setPage] = React.useState(0)
  const [totalRows, setTotalRows] = React.useState(0)
  const [totalItems, setTotalItems] = React.useState(0)
  const [totalValue, setTotalValue] = React.useState(0)
  const [inventoryLoaded, setInventoryLoaded] = React.useState(false)
  const [inventoryMessage, setInventoryMessage] = React.useState("")
  const pageSize = 10                                         // set to 2 to test paging with a small table
  const router = useRouter()

  const registerCenter = () => {
    const name = document.getElementById("centerName") as HTMLInputElement

    console.log("Registering:", name.value)
    instance.post('/registerDonationCenter', {name: name.value}).then((response) => {
      let status = response.data.statusCode
      let resultComp = response.data.body
      if (status == 200) {
        setResult(resultComp)
        console.log("status" + status)
        console.log("CENTER REGISTERED")
        setCenterName("")
      } else {
        setResult("error:" + resultComp)
        console.log(status)
        console.log("error:" + resultComp)
        console.log("CENTER NOT REGISTERED")
      }
    }).catch(function (error) {
      // this is a 500-type error, where there is no such API on the server side
      setResult(error.toString())
    })
    setRedraw(redraw+1)
  }

  const removeCenter = () => {
    const name = document.getElementById("removeName") as HTMLInputElement

    console.log("Removing:", name.value)
    instance.post('/removeDonationCenter', {name: name.value}).then((response) => {
      let status = response.data.statusCode
      let resultComp = response.data.body
      if (status == 200) {
        setResult(resultComp)
        console.log("status" + status)
        console.log("CENTER REMOVED")
        setRemoveName("")
      } else {
        setResult("error:" + resultComp)
        console.log(status)
        console.log("error:" + resultComp)
        console.log("CENTER NOT REMOVED")
      }
    }).catch(function (error) {
      // this is a 500-type error, where there is no such API on the server side
      setResult(error.toString())
    })
    setRedraw(redraw+1)
  }

  // load one page of inventory for a center. p is the 0-based page number
  const loadInventory = (name: string, p: number) => {
    if (name.trim() === "") {
      setInventoryMessage("error: enter a donation center name")
      return
    }
    console.log("Listing inventory:", name, "page", p)
    instance.post('/listInventory', {name: name.trim(), page: p, pageSize: pageSize}).then((response) => {
      let status = response.data.statusCode
      if (status == 200) {
        setItems(response.data.items)
        setPage(response.data.page)
        setTotalRows(response.data.totalRows)
        setTotalItems(response.data.totalItems)
        setLoadedName(name.trim())
        setInventoryLoaded(true)
        setInventoryMessage("")
        console.log("INVENTORY LOADED")
      } else {
        setInventoryLoaded(false)
        setInventoryMessage("error: " + response.data.error)
        console.log("error:" + response.data.error)
      }
    }).catch(function (error) {
      // this is a 500-type error, where there is no such API on the server side
      setInventoryLoaded(false)
      setInventoryMessage(error.toString())
    })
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

  const lastPage = Math.max(0, Math.ceil(totalRows / pageSize) - 1)

  return (
    <div>
      <main>
        <h1 className="title">Donation Centers</h1>

        <h2>Register Donation Center</h2>
        <h3>Name: </h3><input id="centerName" value={centerName} onChange={(e) => setCenterName(e.target.value)}></input>
        <button onClick={() => registerCenter()}>Register Donation Center</button>

        <h2>Remove Donation Center</h2>
        <h3>Name: </h3><input id="removeName" value={removeName} onChange={(e) => setRemoveName(e.target.value)}></input>
        <button onClick={() => removeCenter()}>Remove Donation Center</button>

        <p>{result}</p>

        <h2>List Inventory</h2>
        <h3>Name: </h3><input id="inventoryName" value={inventoryName} onChange={(e) => setInventoryName(e.target.value)}></input>
        <button onClick={() => loadInventory(inventoryName, 0)}>List Inventory</button>

        {inventoryMessage && <p>{inventoryMessage}</p>}

        {inventoryLoaded && (
          <div>
            <h3>{loadedName}</h3>
            <p>Total items: {totalItems}</p>
            {items.length === 0 ? (
              <p>No inventory items.</p>
            ) : (
              <ul>
                {items.map((item, i) => (
                  <li key={item.item_name + "-" + i}>
                    {item.item_name} | Qty: {item.quantity} | Value: ${Number(item.market_value).toFixed(2)}
                  </li>
                ))}
              </ul>
            )}

            <button onClick={() => loadInventory(loadedName, page - 1)} disabled={page === 0}>Previous</button>
            <span> Page {page + 1} of {lastPage + 1} </span>
            <button onClick={() => loadInventory(loadedName, page + 1)} disabled={page >= lastPage}>Next</button>
          </div>
        )}

        <button onClick={() => router.push('/login')}>Back to Dashboard</button>
      </main>
    </div>
  );
}