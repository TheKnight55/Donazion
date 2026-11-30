'use client'                     // NEED THIS to be able to embed HTML in TSX file
import React from 'react'
import instance from "../aws"
import { useRouter } from 'next/navigation'
import styles from "../page.module.css";


export default function DonationCenters() {
  const [centerName, setCenterName] = React.useState("")
  const [removeName, setRemoveName] = React.useState("")
  const [result, setResult] = React.useState("")
  const [redraw, setRedraw] = React.useState(0)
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

        <button onClick={() => router.push('/organization')}>Back to Dashboard</button>
      </main>
    </div>
  );
}