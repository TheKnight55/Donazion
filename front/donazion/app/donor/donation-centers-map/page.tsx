
'use client'

import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'

const Map = dynamic(() => import('./map'), {
    ssr: false,
    loading: () => <p>Loading map...</p>,
})

export default function DonationCentersMap() {
    const router = useRouter()

    return (
        <main>
            <div>
                <h2>Donation Center Map</h2>

                <button onClick={() => router.push('/donor')}>
                    Return to Donor Dashboard
                </button>

                <Map />
            </div>
        </main>    
    )
}
