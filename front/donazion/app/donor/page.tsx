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

interface CategoryItem {
    name: string,
    minPrice: number,
    maxPrice: number
}

interface Category {
    name: string,
    items: CategoryItem[]
}

export default function Home() {
  const router = useRouter()
  const [result, setResult] = React.useState("")
  const [items, setItems] = React.useState<Item[]>([])
  const [showBox, setShowBox] = React.useState(false);
  const [boxSent, setBox] = React.useState(false);
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [catItems, setCatIems] = React.useState<string[]>([]);
  const [showCatItems, setShowCatItems] = React.useState(false);
  const [categoryItem, setCategoryItem] = React.useState("");
  React.useEffect(() => {getCategories();}, []);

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
          <input id='target_dc'></input>
        </div>
        <div className='inline'><h2>Category Item:</h2>
          <input id='category_item' value={categoryItem} onChange={(e) => setCategoryItem(e.target.value)}></input>
          <button onClick={() => setShowCatItems(true)}>See available category items</button>
        </div>
        <div>
          {showCatItems && catItems.map(ci => list_catItem(ci))}
          <button onClick={() => setShowCatItems(false)}>Close list of category items</button>
        </div>
        {display_item_form()}
        <br />
        <button onClick={() => complete_donation()}>Complete Box Donation</button>
      </div>
    )
  }

  function display_item_form() {
    const found = find_cat_item(categoryItem);
    return (
      <div>
        {found && (
          <div>
            <h2>Item:</h2>
            <input id='new_name'></input>
            <h2>Market price (must be between ${find_cat_item((document.getElementById("category_item") as HTMLInputElement).value)?.minPrice} and ${find_cat_item((document.getElementById("category_item") as HTMLInputElement).value)?.maxPrice}):</h2>
            <input id='new_price'></input>
            <button onClick={() => addItem()}>Add Item</button>
          </div>
        )}
      </div>
    )
  }

  const totalPrice = () => {
    var sum=0
    for (let i=0; i<items.length; i++) {
      sum+=items[i].marketPrice
    }
    return sum
  }

  function display_summary() {
    return (
      <div>
        <h3>Box sent to {(document.getElementById("target_dc") as HTMLInputElement).value}</h3>
        <div className='inline'>
          <h2 id='box'>Total value: ${totalPrice()}</h2>
        </div>
      </div>
    )
  }

  const getCategories = () => {
    const catItems:string[]=[]
    instance.post('/showDashboardOrg', {})
      .then((response) => {
          if (response.data.statusCode === 200) {
              setCategories(response.data.categories);
              for (let i=0; i<response.data.categories.length; i++) {
                for (let j=0; j<response.data.categories[i].items.length; j++) {
                  catItems.push(response.data.categories[i].items[j].name)
                }
              }
              setCatIems(catItems)
          }
      }).catch(function (error) {
          console.log(error)
      });
  }

  const find_cat_item = (name:string) => {
    for (const category of categories) {
      for (let i=0; i<category.items.length; i++) {
        if (category.items[i].name == name) {
          return category.items[i]
        }
      }
    }
    return
  }

  function list_catItem(catItem:string) {
    return (
      <li key={catItem}>{catItem}</li>
    )
  }

  const complete_donation = () => {
    const location = (document.getElementById("target_dc") as HTMLInputElement)
    // just get all values from the response, and use that
    instance.post('/completeBoxDonation', {don_center: location.value, items: items}).then((response) => {
      let status = response.data.statusCode
      let resultComp = response.data.body
      if (status == 200) {
        setResult(resultComp)
        console.log(status)
        setBox(true)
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
            <button onClick={() =>router.push("/donor/donation-centers-map")}>Find by Map</button>
          </div>
        </div>
        <div className='right'>
          <h1>Boxes</h1>
          <button onClick={() => {setShowBox(true), setBox(false)}}>Prepare a box</button>
          {!boxSent && showBox && display_box()}
          {boxSent && display_summary()}
        </div>
      </div>
    </main>
  );
}