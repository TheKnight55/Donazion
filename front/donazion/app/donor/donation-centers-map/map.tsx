
'use client'

import React from 'react'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'

// Fix for default marker icons missing in Next.js builds
import L from 'leaflet'
import type { LatLngExpression } from 'leaflet'
import type { Map as LeafletMap } from 'leaflet'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'

import instance from '../../aws'

// Configure the default marker icon
const DefaultIcon = L.icon({
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
})

L.Marker.prototype.options.icon = DefaultIcon


// Donation center information returned by the Lambda
interface DonationCenter {
    name: string
    email: string
    street: string
    city: string
    state: string
    zipcode: string
    latitude: number
    longitude: number
}

interface DonationCenterResponse {
    statusCode: number
    donationCenters?: DonationCenter[]
    error?: string
}


// Convert latitude and longitude into a Leaflet position
function toLatLng(lat: number, lon: number): LatLngExpression {
    return [lat, lon]
}


export default function Map() {

    const [zip, setZip] = React.useState("")

    const [locations, setLocations] =
        React.useState<DonationCenter[]>([])

    const [activeLocation, setActiveLocation] =
        React.useState("")

    const [loading, setLoading] = React.useState(true)

    const [error, setError] = React.useState("")

    const [searchError, setSearchError] = React.useState("")

    // Reference to the Leaflet map
    const mapRef = React.useRef<LeafletMap | null>(null)


    /*
     * Load donation centers from the Lambda.
     * This runs once when the map loads.
     */
    React.useEffect(() => {

        async function loadDonationCenters() {

            try {

                const response = await instance.post(
                    "/mapDonationCenters",
                    {}
                )

                const data: DonationCenterResponse = response.data

                if (data.statusCode !== 200) {
                    setError(
                        data.error || "Unable to load donation centers."
                    )
                    return
                }

                setLocations(data.donationCenters || [])

            }
            catch (error) {

                console.error("Error loading donation centers:", error)

                setError("Unable to connect to the server.")

            }
            finally {

                setLoading(false)

            }
        }

        loadDonationCenters()

    }, [])


    /*
     * Search for a ZIP code using OpenStreetMap Nominatim.
     * Move the map to the returned coordinates.
     */
    const adjustMap = async () => {

        setSearchError("")

        if (!/^\d{5}$/.test(zip)) {
            setSearchError("Please enter a valid 5-digit ZIP code.")
            return
        }

        const url =
            `https://nominatim.openstreetmap.org/search?postalcode=${zip}&country=US&format=json&limit=1`

        try {

            const response = await fetch(url)

            if (!response.ok) {
                throw new Error("ZIP code lookup failed.")
            }

            const data = await response.json()

            if (data.length === 0) {
                setSearchError("ZIP code not found.")
                return
            }

            const { lat, lon } = data[0]

            const coords = [
                parseFloat(lat),
                parseFloat(lon)
            ]

            if (mapRef.current) {

                mapRef.current.setView(
                    toLatLng(coords[0], coords[1]),
                    13
                )

            }

        }
        catch (error) {

            console.error("Error fetching ZIP coordinates:", error)

            setSearchError("Failed to search ZIP code.")

        }
    }


    return (

        <div style={{
            display: "flex",
            flexDirection: "column",
            width: "100%",
            gap: "12px"
        }}>

            {/* ZIP code search */}
            <div>

                <label htmlFor="zip">
                    Enter ZIP Code:
                </label>

                <div style={{
                    display: "flex",
                    gap: "8px",
                    marginTop: "5px"
                }}>

                    <input
                        id="zip"
                        value={zip}
                        placeholder="e.g. 01609"
                        maxLength={5}
                        onChange={(e) => setZip(e.target.value)}
                    />

                    <button onClick={adjustMap}>
                        Search
                    </button>

                </div>

                {searchError && (
                    <p style={{ color: "red" }}>
                        {searchError}
                    </p>
                )}

            </div>


            {/* Selected donation center */}
            <p>
                {activeLocation
                    ? `Selected: ${activeLocation}`
                    : "Click a marker to view donation center information."}
            </p>


            {/* Loading and error messages */}
            {loading && (
                <p>Loading donation centers...</p>
            )}

            {error && (
                <p style={{ color: "red" }}>
                    {error}
                </p>
            )}


            {!loading && !error && locations.length === 0 && (
                <p>No donation centers with valid coordinates were found.</p>
            )}


            {/* Leaflet map */}
            <MapContainer
                center={[39.8283, -98.5795]}
                ref={mapRef}
                zoom={4}
                style={{
                    height: "550px",
                    width: "100%"
                }}
            >

                <TileLayer
                    attribution='&copy; <a href="https://openstreetmap.org">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />


                {/* Display a marker for every donation center */}
                {locations.map((loc) => (

                    <Marker
                        key={loc.name}
                        position={toLatLng(
                            loc.latitude,
                            loc.longitude
                        )}
                        eventHandlers={{
                            click: () => setActiveLocation(loc.name)
                        }}
                    >

                        <Popup>

                            <strong>{loc.name}</strong>

                            <br />

                            {loc.street}

                            <br />

                            {loc.city}, {loc.state} {loc.zipcode}

                            <br />

                            {loc.email}

                        </Popup>

                    </Marker>

                ))}

            </MapContainer>

        </div>
    )
}
