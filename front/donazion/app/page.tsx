'use client'                     // NEED THIS to be able to embed HTML in TSX file
import React from 'react'
import axios from "axios"
import instance from "./aws"
import { refresh } from "next/cache";
import { useRouter } from 'next/navigation'
import styles from "./page.module.css";

export default function Home() {
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [result, setResult] = React.useState("")
  const [selected, setSelected] = React.useState("Organization")
  const [redraw, setRedraw] = React.useState(0)
  const router = useRouter()

  interface DashboardItem { // Individual category item
    name: string,
    minPrice: number,
    maxPrice: number
  }
  const login = () => {
    const email = document.getElementById("user") as HTMLInputElement
    const password = document.getElementById("pwd") as HTMLInputElement
    const hashedPwd=simpleHash(password.value)
    let endpoint;
    if (selected == "Organization") {
      console.log("Organization")
      endpoint = "/loginOrganization"
    } else {
      console.log("Donation Center")
      endpoint = "/loginDonationCenter"
    }
    instance.post(endpoint, {email: email.value, password: hashedPwd}).then((response) => {
      let status = response.data.statusCode
      let resultComp = response.data.body
      if (status == 200) {
        sessionStorage.setItem("token", response.data.token);
        setResult(resultComp)
        if (selected == "Organization") {
          router.push('/organization')
        } else {
          router.push('/donation_center?name=' + encodeURIComponent(response.data.name))
        }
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
    setRedraw(redraw+1)
  }

  const changePassword = () => {
    const email = document.getElementById("old_user") as HTMLInputElement
    const new_password = document.getElementById("new_pwd") as HTMLInputElement
    const new_password2 = document.getElementById("new_pwd2") as HTMLInputElement

    if (new_password.value==new_password2.value) {
      const new_hashedPwd=simpleHash(new_password.value)
      let endpoint = "/changePassword"
      instance.post(endpoint, {email: email.value, new_password: new_hashedPwd}).then((response) => {
      let status = response.data.statusCode
      let resultComp = response.data.body
      if (status == 200) {
        sessionStorage.setItem("token", response.data.token);
        setResult(resultComp)
        console.log("status"+status)
        router.push('/organization')
      } else {
        setResult("error:" + resultComp)
        console.log(status)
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
  
  function simpleHash(str: string) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      // Multiply by 31 ((hash << 5) - hash) and add character code
      hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0; 
    }
    // Convert to unsigned 32-bit integer and then base-36 string
    return (hash >>> 0).toString(36);
  }

  return (
    <div>
      <main>
        <h1 className="title">Login</h1>
        <h2>Username: </h2><input id="user" value={email} onChange={(e) => setEmail(e.target.value)}></input>
        <h2>Password: </h2><input id="pwd" type="password" value={password} onChange={(p) => setPassword(p.target.value)}></input>
        <div className="loginContainer"><button onClick={() => login()}>Log In</button><h1>or</h1><button onClick={() => router.push('/donor')}>Continue as donor</button></div>

        <div>
          <label>Log in as: </label>

          <select
              value={selected}
              onChange={(e) => setSelected(e.target.value)}>
              <option value="Organization" className="{styles.option}">Organization</option>
              <option value="Donation center" className={styles.option}>Donation Center</option>
          </select>

          <p>Selected: {selected}</p>
        </div>
        {selected === "Organization" && (
              <div>
                <h2>Username:</h2>
                <input id="old_user"></input>
                <h2>New Password:</h2>
                <input id="new_pwd" type="password"></input>
                <h2>Confirm Password:</h2>
                <input id="new_pwd2" type="password"></input>
                <button onClick={() => changePassword()}>Change Password</button>
              </div>
            )}

      </main>
    </div>
  );
}