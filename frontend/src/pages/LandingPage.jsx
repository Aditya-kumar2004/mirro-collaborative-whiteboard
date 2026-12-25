import Navbar from '../components/landing/Navbar'
import Hero from '../components/landing/Hero'
import Features from '../components/landing/Features'
import AIFacilitator from '../components/landing/AIFacilitator'
import HowItWorks from '../components/landing/HowItWorks'
import Footer from '../components/landing/Footer'

function LandingPage() {
  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#222222]">
      <Navbar />
      <main>
        <Hero />
        <Features />
        <AIFacilitator />
        <HowItWorks />
      </main>
      <Footer />
    </div>
  )
}

export default LandingPage
