'use client'                     // NEED THIS to be able to embed HTML in TSX file
import React from 'react'
import instance from "../aws"
import { useRouter } from 'next/navigation'


export default function DonationCenterDashboard() {
  const [centerName, setCenterName] = React.useState("")
  const [result, setResult] = React.useState("")
  const [redraw, setRedraw] = React.useState(0)
  const router = useRouter()

  // dashboard (Show Dashboard): inventory totals + wishlist
  const [totalItems, setTotalItems] = React.useState(0)
  const [totalValue, setTotalValue] = React.useState(0)
  const [wishItems, setWishItems] = React.useState<any[]>([])
  const [dashboardMessage, setDashboardMessage] = React.useState("")

  // add wishlist item
  const [wishItem, setWishItem] = React.useState("")
  const [wishValue, setWishValue] = React.useState("")
  const [wishMessage, setWishMessage] = React.useState("")

  // inventory (List Inventory)
  const [items, setItems] = React.useState<any[]>([])
  const [page, setPage] = React.useState(0)
  const [totalRows, setTotalRows] = React.useState(0)
  const [inventoryMessage, setInventoryMessage] = React.useState("")
  const pageSize = 10

  // runs once when the page opens: find out which center is logged in, then load its data
  React.useEffect(() => {
    const n = new URLSearchParams(window.location.search).get("name")
    if (!n) {
      router.push('/login')          // nobody logged in
      return
    }
    setCenterName(n)
    loadDashboard(n)
    loadInventory(n, 0)
  }, [])

  const registerCenter = () => {
    instance.post('/registerDonationCenter', {name: centerName}).then((response) => {
      if (response.data.statusCode == 200) {
        setResult(centerName + " is now registered enjoy our services!")
      } else {
        setResult(response.data.error)
      }
    }).catch(function (error) {
      setResult(error.toString())
    })
    setRedraw(redraw+1)
  }

  const removeCenter = () => {
    instance.post('/removeDonationCenter', {name: centerName}).then((response) => {
      if (response.data.statusCode == 200) {
        setResult(centerName + " has been removed")
      } else {
        setResult("✗ " + response.data.error)
      }
    }).catch(function (error) {
      setResult(error.toString())
    })
    setRedraw(redraw+1)
  }

  const loadDashboard = (name: string) => {
    instance.post('/showDashboardDonoCenter', {name: name}).then((response) => {
      if (response.data.statusCode == 200) {
        setTotalItems(response.data.totalItems)
        setTotalValue(response.data.totalValue)
        setWishItems(response.data.wishlist)
        setDashboardMessage("")
      } else {
        setDashboardMessage("✗ " + response.data.error)
      }
    }).catch(function (error) {
      setDashboardMessage(error.toString())
    })
    setRedraw(redraw+1)
  }

  const loadInventory = (name: string, p: number) => {
    instance.post('/listInventory', {name: name, page: p, pageSize: pageSize}).then((response) => {
      if (response.data.statusCode == 200) {
        setItems(response.data.items)
        setPage(response.data.page)
        setTotalRows(response.data.totalRows)
        setInventoryMessage("")
      } else {
        setInventoryMessage("✗ " + response.data.error)
      }
    }).catch(function (error) {
      setInventoryMessage(error.toString())
    })
    setRedraw(redraw+1)
  }

  const addWishlistItem = () => {
    instance.post('/addWishItem', {
      name: centerName,
      item: wishItem.trim(),
      marketValue: wishValue.trim() === "" ? undefined : Number(wishValue)
    }).then((response) => {
      if (response.data.statusCode == 200) {
        setWishMessage("✓ Added \"" + response.data.item + "\" to your wishlist")
        setWishItem("")
        setWishValue("")
        loadDashboard(centerName)        // refresh the wishlist box from the database
      } else {
        setWishMessage("✗ " + response.data.error)
      }
    }).catch(function (error) {
      setWishMessage(error.toString())
    })
    setRedraw(redraw+1)
  }

  const removeWishlistItem = (item: string) => {
    instance.post('/removeWishItem', {name: centerName, item: item}).then((response) => {
      if (response.data.statusCode == 200) {
        setWishMessage("✓ Removed \"" + response.data.item + "\" from your wishlist")
        loadDashboard(centerName)        // refresh the wishlist box from the database
      } else {
        setWishMessage("✗ " + response.data.error)
      }
    }).catch(function (error) {
      setWishMessage(error.toString())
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

  const lastPage = Math.max(0, Math.ceil(totalRows / pageSize) - 1)

  return (
    <div>
      <main>
        <h1 className="title">{centerName}</h1>
        {dashboardMessage && <p>{dashboardMessage}</p>}
        <p>Total items: {totalItems} | Total value: ${totalValue.toFixed(2)}</p>

        <button onClick={() => registerCenter()}>Register Donation Center</button>
        <button onClick={() => removeCenter()}>Remove Donation Center</button>
        <p>{result}</p>

        <h2>Wishlist Items</h2>
        <div style={{ border: "1px solid black", maxHeight: "150px", overflowY: "auto", padding: "8px" }}>
          {wishItems.length === 0 ? (
            <p>Your wishlist is empty.</p>
          ) : (
            <ul>
              {wishItems.map((w) => (
                <li key={w.item_name}>{w.item_name} | ${Number(w.market_value).toFixed(2)}
                <button onClick={() => removeWishlistItem(w.item_name)}>Remove</button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <h3>Item: </h3><input value={wishItem} onChange={(e) => setWishItem(e.target.value)}></input>
        <h3>Market value ($): </h3><input type="number" min="0" step="0.01" value={wishValue} onChange={(e) => setWishValue(e.target.value)}></input>
        <button onClick={() => addWishlistItem()}>Add Wishlist Item</button>
        <p>{wishMessage}</p>

        <h2>Inventory</h2>
        {inventoryMessage && <p>{inventoryMessage}</p>}
        {items.length === 0 ? (
          <p>No inventory items.</p>
        ) : (
          <ul>
            {items.map((item, i) => (
              <li key={item.item_name + "-" + i}>
                {item.item_name} | Value: ${Number(item.market_value).toFixed(2)}
              </li>
            ))}
          </ul>
        )}
        <button onClick={() => loadInventory(centerName, page - 1)} disabled={page === 0}>Previous</button>
        <span> Page {page + 1} of {lastPage + 1} </span>
        <button onClick={() => loadInventory(centerName, page + 1)} disabled={page >= lastPage}>Next</button>
        
      </main>
    </div>
  );
}