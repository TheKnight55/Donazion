"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import instance from "../../aws"
import OrganizationHeader from "../../../components/OrganizationHeader"


interface DonationCenter {
    name: string
    email: string
    street: string
    city: string
    state: string
    zipcode: string
    latitude: number
    longitude: number
    totalItems: number
    totalValue: number
}

interface DonationCenterResponse {
    statusCode: number
    donationCenters?: DonationCenter[]
    error?: string
}

export default function ListDonationCenters() {
    const router = useRouter()

    const [centers, setCenters] =
        useState<DonationCenter[]>([])

    const [loading, setLoading] =
        useState(true)

    const [error, setError] =
        useState("")

    const [currentPage, setCurrentPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)

    const startIndex = (currentPage - 1) * pageSize

    const displayedCenters = centers.slice(
        startIndex,
        startIndex + pageSize
    )

const totalPages = Math.ceil(centers.length / pageSize)

    /*
     * Load donation centers from the Lambda.
     */
    useEffect(() => {
        async function loadDonationCenters() {
            try {
                const response = await instance.post(
                    "/listDonationCentersOrg",
                    {}
                )

                const data: DonationCenterResponse =
                    response.data

                if (data.statusCode !== 200) {
                    setError(
                        data.error || "Unable to load donation centers."
                    )
                    return
                }

                setCenters(
                    data.donationCenters || []
                )
            }
            catch (error) {
                console.error("Error loading donation centers:", error)

                setError(
                    "Unable to connect to the server."
                )
            }
            finally {
                setLoading(false)
            }
        }

        loadDonationCenters()
    }, [])


    return (
        <main>
            <OrganizationHeader />

            <div className="donation-centers-page">

                <div className="page-title">
                    <h2>
                        List of Donation Centers
                    </h2>

                    <button
                        onClick={() =>
                            router.push("/organization")
                        }
                    >
                        Return to Dashboard
                    </button>
                </div>

                {loading && (
                    <p>
                        Loading donation centers...
                    </p>
                )}

                {error && (
                    <div className="error">
                        <p>
                            {error}
                        </p>
                    </div>
                )}

                {!loading && !error && (
                    <div className="donation-center-list">

                        {centers.length === 0 ? (
                            <p>
                                No registered donation centers found.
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
                                            <th style={{ padding: "14px", backgroundColor: "#f2f2f2" }}>
                                                Total Items
                                            </th>
                                            <th style={{ padding: "14px", backgroundColor: "#f2f2f2" }}>
                                                Inventory Value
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

                                                <td style={{ padding: "14px", borderBottom: "1px solid #ddd" }}>
                                                    {center.totalItems}
                                                </td>

                                                <td style={{ padding: "14px", borderBottom: "1px solid #ddd" }}>
                                                    ${Number(center.totalValue).toFixed(2)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                    </div>
                )}

                <div className="pagination">

                    <button
                        onClick={() => setCurrentPage(currentPage - 1)}
                        disabled={currentPage === 1}
                    >
                        &lt;
                    </button>

                    <span>
                        Page {currentPage} of {totalPages || 1}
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
                        <option value="3">3</option>
                        <option value="7">7</option>
                        <option value="10">10</option>
                    </select>

                </div>

            </div>
        </main>
    )
}
