import { Navbar } from "./components/Navbar"
import { Footer } from "./components/Footer"
import { HeroSection } from "./components/HeroSection"
import { Programs } from "./components/Programs"
import Timeline from "./components/Timeline"
import { Features } from "./components/Features"
import { CTASection } from "./components/CTASection"

// import { Newsletter } from "./components/Newsletter"

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-black relative overflow-hidden selection:bg-cyan-500/30">
      {/* Background Elements */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px]" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] bg-cyan-500/10 blur-[120px] rounded-full opacity-50" />
        <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-purple-500/5 blur-[100px] rounded-full opacity-30" />
      </div>

      {/* Content */}
      <div className="relative z-10">
        <Navbar />
        <HeroSection />
        <Features />
        <Programs />
        <Timeline />
        <CTASection />
        {/* <Newsletter /> */}
        <Footer />
      </div>
    </div>
  )
}
