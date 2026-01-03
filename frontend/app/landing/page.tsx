import { Navbar } from "./components/Navbar"
import { Footer } from "./components/Footer"

export default function LandingPage() {
    return (
        <div className="min-h-screen bg-black">
            <Navbar />

            {/* Hero Section - Add your content here */}
            <main className="pt-32 md:pt-40">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center py-20">
                        <h1 className="text-4xl md:text-6xl font-bold bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent mb-6">
                            Welcome to OS Atlas
                        </h1>
                        <p className="text-lg md:text-xl text-gray-400 max-w-2xl mx-auto">
                            Your comprehensive guide to open-source mentorship programs
                        </p>
                    </div>
                </div>
            </main>
            <Footer />
        </div>
    )
}