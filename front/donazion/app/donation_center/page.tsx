'use client'                     // NEED THIS to be able to embed HTML in TSX file
import React from 'react'
import instance from "../aws"
import { useRouter } from 'next/navigation'


export default function DonationCenterDashboard() {
  const [centerName, setCenterName] = React.useState("")
  const [result, setResult] = React.useState("")
  const [redraw, setRedraw] = React.useState(0)
  const router = useRouter()

  // inventory (List Inventory)
  const [items, setItems] = React.useState<any[]>([])
  const [page, setPage] = React.useState(0)
  const [totalRows, setTotalRows] = React.useState(0)
  const [inventoryMessage, setInventoryMessage] = React.useState("")
  const pageSize = 10

  // runs once when the page opens: find out which center is logged in, then load its inventory
  React.useEffect(() => {
    const n = new URLSearchParams(window.location.search).get("name")
    if (!n) {
      router.push('/login')          // nobody logged in
      return
    }
    setCenterName(n)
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

        <button onClick={() => registerCenter()}>Register Donation Center</button>
        <button onClick={() => removeCenter()}>Remove Donation Center</button>
        <p>{result}</p>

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