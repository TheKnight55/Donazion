'use client'                     // NEED THIS to be able to embed HTML in TSX file
import React from 'react'
import axios from "axios"
import instance from "../aws"
import { refresh } from "next/cache";
import styles from "../page.module.css";
import { useRouter } from "next/navigation"

interface Item {
    name: string,
    marketPrice: number
}

interface Box {
    items: Item[],
    location: string
}

export default function Home() {
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [result, setResult] = React.useState("")
  const [items, setItems] = React.useState<Item[]>([])
  const [showBox, setShowBox] = React.useState(false);
  const router = useRouter()

  function list_item(i:Item) {
    return (
      <div key={i.name} className='container'>
        <div className='item'>
          <h2>Item:</h2>
          <p id={`item_${i.name}`}>{i.name}</p>
        </div>
        <div className='item'>
          <h2>Market price:</h2>
          <p id={`price_${i.name}`}>{i.marketPrice}</p>
        </div>
        <button onClick={() => removeItem(i.name)}>Remove Item</button>
      </div>
    )
  }

  const addItem = () => {
    const name = document.getElementById("new_name") as HTMLInputElement;
    const price = document.getElementById("new_price") as HTMLInputElement;

    const newItem: Item = {
        name: name.value,
        marketPrice: Number(price.value)
    };

    setItems([...items, newItem]);
  };

  function removeItem(name: string) {
    setItems(prevItems => prevItems.filter(i => i.name !== name));
}

  function display_box() {
    return (
      <div>
        {
          items.map(i => list_item(i))
        }
        <div className='inline'>
          <h2 id='box'>Box to:</h2>
          <input id='target_location'></input>
        </div>
        <h2>Item:</h2>
        <input id='new_name'></input>
        <h2>Market price:</h2>
        <input id='new_price'></input>
        <button onClick={() => addItem()}>Add Item</button>
      </div>
    )
  }

  const complete_donation = () => {
    const location = (document.getElementById("target_location") as HTMLInputElement).value
    let values = location.substring(1, location.length - 1).split(",");
    let lat = Number(values[0]);
    let long = Number(values[1]);
    // just get all values from the response, and use that
    instance.post('/completeDonation', {latitude: lat, longitude: long}).then((response) => {
      let status = response.data.statusCode
      let resultComp = response.data.body
      if (status == 200) {
        setResult(resultComp)
        console.log(email)
        console.log("   ")
        console.log(password)
        console.log(status)
      } else {
        setResult("error:" + resultComp)
        console.log("error:" + resultComp)
      }
    }).catch(function (error) {
      // this is a 500-type error, where there is no such API on the server side
      setResult(error)
    })
  }

  return (
    <main className={styles.main}>
      <h1>Donor Dashboard</h1>
      <div className='system'>
        <div className='left'>
          <h1>Find a drop-off location</h1>
          <div className='container'>
            <button onClick={() =>router.push("/donor/donation-centers-list")}>Find by List</button>
            <button onClick={() =>router.push("/donor/donation-centers-wishlist")}>Find by Wishlist</button>
            <button>Find by Map</button>
          </div>
        </div>
        <div className='right'>
          <h1>Boxes</h1>
          <button onClick={() => setShowBox(true)}>Prepare a box</button>
          {showBox && display_box()}
          <button onClick={() => complete_donation()}>Complete Box Donation</button>
        </div>
      </div>
    </main>
  );
}