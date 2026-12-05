'use client'

import Header from '@/components/Header/Header'
import HeroBanner from '@/components/HeroBanner/HeroBanner'
import SponsorsSlider from '@/components/SponsorsSlider/SponsorsSlider'
import RaceCards from '@/components/RaceCard/RaceCards'
import CatalogSection from '@/components/Catalog/CatalogSection'
import LocationSection from '@/components/Locations/LocationSection'
import ContactSection from '@/components/Contact/ContactSection'
import Footer from '@/components/Footer/Footer'

export default function Home() {
  return (
    <main>
      <Header />
      <HeroBanner />
      {/* <SponsorsSlider /> */}
      <RaceCards />
      <CatalogSection />
      <LocationSection />
      <ContactSection />
      <Footer />
    </main>
  )
}
