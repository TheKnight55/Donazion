"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import instance from "../../aws"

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

interface WishlistResponse {
    statusCode: number
    items?: string[]
    donationCenters?: DonationCenter[]
    error?: string
}

export default function ListDonationCenters() {

    const router = useRouter()

    // All available wishlist items returned by the Lambda
    const [wishlistItems, setWishlistItems] = useState<string[]>([])

    // Items selected by the donor
    const [selectedItems, setSelectedItems] = useState<string[]>([])

    // Text currently being typed into the autocomplete
    const [searchInput, setSearchInput] = useState("")

    // Donation center search results
    const [centers, setCenters] = useState<DonationCenter[]>([])

    const [loading, setLoading] = useState(true)
    const [searchLoading, setSearchLoading] = useState(false)
    const [searched, setSearched] = useState(false)

    const [error, setError] = useState("")

    // Pagination
    const [currentPage, setCurrentPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)

    const startIndex = (currentPage - 1) * pageSize

    const displayedCenters = centers.slice(
        startIndex,
        startIndex + pageSize
    )

    const totalPages = Math.ceil(centers.length / pageSize)

    // Filter wishlist items as the donor types
    const suggestions = wishlistItems.filter((item) =>
        item.toLowerCase().includes(searchInput.toLowerCase()) &&
        !selectedItems.includes(item)
    )

    /*
     * Load available wishlist items from the Lambda.
     * This runs once when the page loads.
     */
    useEffect(() => {

        async function loadWishlistItems() {

            try {

                const response = await instance.post(
                    "/listDonationCentersWish",
                    {}
                )

                const data: WishlistResponse = response.data

                if (data.statusCode !== 200) {
                    setError(
                        data.error || "Unable to load wishlist items."
                    )
                    return
                }

                setWishlistItems(data.items || [])

            } catch (error) {

                console.error("Error loading wishlist items:", error)

                setError("Unable to connect to the server.")

            } finally {

                setLoading(false)

            }
        }

        loadWishlistItems()

    }, [])

    /*
     * Add an item to the selected items.
     */
    function selectItem(item: string) {

        setSelectedItems((previousItems) => [
            ...previousItems,
            item
        ])

        setSearchInput("")
    }

    /*
     * Remove an item from the selected items.
     */
    function removeItem(item: string) {

        setSelectedItems((previousItems) =>
            previousItems.filter((selected) => selected !== item)
        )
    }

    /*
     * Search for donation centers using the selected wishlist items.
     */
    async function searchDonationCenters() {

        if (selectedItems.length === 0) {
            return
        }

        setSearchLoading(true)
        setError("")

        try {

            const response = await instance.post(
                "/listDonationCentersWish",
                {
                    items: selectedItems
                }
            )

            const data: WishlistResponse = response.data

            if (data.statusCode !== 200) {
                setError(
                    data.error || "Unable to search donation centers."
                )
                return
            }

            setCenters(data.donationCenters || [])

            setCurrentPage(1)
            setSearched(true)

        } catch (error) {

            console.error("Error searching donation centers:", error)

            setError("Unable to connect to the server.")

        } finally {

            setSearchLoading(false)

        }
    }

    return (
        <main>

            <div className="donation-centers-page">

                <div className="page-title">

                    <h2>
                        Find Donation Centers by Wishlist
                    </h2>

                    <button
                        onClick={() => router.push("/donor")}
                    >
                        Return to Donor Page
                    </button>

                </div>

                {/* Wishlist item autocomplete */}
                {!loading && !error && (

                    <div style={{ marginTop: "20px" }}>

                        <h3>
                            Select Wishlist Items
                        </h3>

                        <p>
                            Type an item name and select it from the suggestions.
                        </p>

                        {/* Selected items */}
                        <div
                            style={{
                                display: "flex",
                                flexWrap: "wrap",
                                gap: "8px",
                                marginBottom: "10px"
                            }}
                        >

                            {selectedItems.map((item) => (

                                <div
                                    key={item}
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: "8px",
                                        padding: "6px 10px",
                                        backgroundColor: "#e6e6e6",
                                        borderRadius: "6px"
                                    }}
                                >

                                    <span>{item}</span>

                                    <button
                                        type="button"
                                        onClick={() => removeItem(item)}
                                    >
                                        X
                                    </button>

                                </div>

                            ))}

                        </div>

                        {/* Autocomplete input */}
                        <div
                            style={{
                                position: "relative",
                                maxWidth: "400px"
                            }}
                        >

                            <input
                                type="text"
                                value={searchInput}
                                onChange={(e) =>
                                    setSearchInput(e.target.value)
                                }
                                placeholder="Search wishlist items..."
                                style={{
                                    width: "100%",
                                    padding: "10px",
                                    boxSizing: "border-box"
                                }}
                            />

                            {/* Suggestions dropdown */}
                            {searchInput.trim() !== "" && (

                                <div
                                    style={{
                                        position: "absolute",
                                        top: "100%",
                                        left: 0,
                                        right: 0,
                                        backgroundColor: "white",
                                        border: "1px solid #ccc",
                                        borderRadius: "4px",
                                        zIndex: 10,
                                        maxHeight: "200px",
                                        overflowY: "auto"
                                    }}
                                >

                                    {suggestions.length > 0 ? (

                                        suggestions.map((item) => (

                                            <button
                                                key={item}
                                                type="button"
                                                onClick={() => selectItem(item)}
                                                style={{
                                                    display: "block",
                                                    width: "100%",
                                                    padding: "10px",
                                                    textAlign: "left",
                                                    backgroundColor: "white",
                                                    border: "none",
                                                    borderBottom: "1px solid #eee",
                                                    cursor: "pointer"
                                                }}
                                            >
                                                {item}
                                            </button>

                                        ))

                                    ) : (

                                        <p style={{ padding: "10px" }}>
                                            No matching wishlist items found.
                                        </p>

                                    )}

                                </div>

                            )}

                        </div>

                        {/* Search button */}
                        <button
                            onClick={searchDonationCenters}
                            disabled={
                                selectedItems.length === 0 ||
                                searchLoading
                            }
                            style={{ marginTop: "15px" }}
                        >
                            {searchLoading ? "Searching..." : "Search"}
                        </button>

                    </div>

                )}

                {loading && (
                    <p>
                        Loading available wishlist items...
                    </p>
                )}

                {error && (
                    <div className="error">
                        <p>{error}</p>
                    </div>
                )}

                {/* Search results */}
                {searched && !error && (

                    <div className="donation-center-list">

                        <h3>
                            Search Results
                        </h3>

                        {centers.length === 0 ? (

                            <p>
                                No donation centers found matching those items.
                            </p>

                        ) : (

                            <div
                                style={{
                                    width: "100%",
                                    overflowX: "auto",
                                    marginTop: "20px"
                                }}
                            >

                                <table
                                    style={{
                                        width: "100%",
                                        borderCollapse: "collapse",
                                        textAlign: "left",
                                        backgroundColor: "white"
                                    }}
                                >

                                    <thead>

                                        <tr>

                                            <th style={{ padding: "14px", backgroundColor: "#f2f2f2" }}>
                                                Name
                                            </th>

                                            <th style={{ padding: "14px", backgroundColor: "#f2f2f2" }}>
                                                Address
                                            </th>

                                            <th style={{ padding: "14px", backgroundColor: "#f2f2f2" }}>
                                                Email
                                            </th>

                                        </tr>

                                    </thead>

                                    <tbody>

                                        {displayedCenters.map((center) => (

                                            <tr key={center.name}>

                                                <td style={{ padding: "14px", borderBottom: "1px solid #ddd" }}>
                                                    {center.name}
                                                </td>

                                                <td style={{ padding: "14px", borderBottom: "1px solid #ddd" }}>
                                                    {center.street}, {center.city},{" "}
                                                    {center.state} {center.zipcode}
                                                </td>

                                                <td style={{ padding: "14px", borderBottom: "1px solid #ddd" }}>
                                                    {center.email}
                                                </td>

                                            </tr>

                                        ))}

                                    </tbody>

                                </table>

                            </div>

                        )}

                    </div>

                )}

                {/* Pagination */}
                {searched && centers.length > 0 && (

                    <div className="pagination">

                        <button
                            onClick={() => setCurrentPage(currentPage - 1)}
                            disabled={currentPage === 1}
                        >
                            &lt;
                        </button>

                        <span>
                            Page {currentPage} of {totalPages}
                        </span>

                        <button
                            onClick={() => setCurrentPage(currentPage + 1)}
                            disabled={currentPage >= totalPages}
                        >
                            &gt;
                        </button>

                        <select
                            value={pageSize}
                            onChange={(e) => {
                                setPageSize(Number(e.target.value))
                                setCurrentPage(1)
                            }}
                        >
                            <option value="1">1</option>
                            <option value="3">3</option>
                            <option value="7">7</option>
                            <option value="10">10</option>
                        </select>

                    </div>

                )}

            </div>

        </main>
    )
}