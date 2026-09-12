import { useState } from 'react'
import Navbar from '../components/Navbar.jsx'
import Footer from '../components/Footer.jsx'

export default function Home() {
  const [showRescues, setShowRescues] = useState(false)

  return (
    <div className="site-shell">
      <Navbar />
      <main>
        <section className="hero-section">
          <div className="hero-copy">
            <p className="eyebrow"><span className="eyebrow-dot" />Community-powered animal rescue</p>
            <h1>Every animal deserves a <em>way home.</em></h1>
            <p className="hero-text">A faster, kinder way to report animals in need and connect them with the people ready to help.</p>
            <div className="hero-actions"><a className="button button-primary" href="/report">Report an animal <span aria-hidden="true">↗</span></a><a className="button button-link" href="/login">I want to help <span aria-hidden="true">→</span></a></div>
            <div className="trust-line"><div className="avatar-stack" aria-hidden="true"><span>🐕</span><span>🐈</span><span>🐾</span></div><span><strong>1,240+</strong> animals helped by our community</span></div>
          </div>
          <div className="hero-visual"><div className="image-frame"><img src="https://upload.wikimedia.org/wikipedia/commons/9/9e/Indian_pariah_dog.jpg" alt="Indian pariah dog" /></div><div className="floating-note note-top"><span className="note-icon">✦</span><div><strong>Help is nearby</strong><small>Rescuers are ready</small></div></div><button className="floating-note note-bottom rescue-toggle" type="button" onClick={() => setShowRescues((isOpen) => !isOpen)} aria-expanded={showRescues} aria-controls="active-rescue-list"><span className="pulse-dot" /><div><strong>12 active rescues</strong><small>in your community today</small></div><span className="chevron" aria-hidden="true">⌄</span></button>{showRescues && <div className="rescue-dropdown" id="active-rescue-list"><div className="dropdown-heading"><strong>Nearby connections</strong><span>LIVE</span></div><div className="rescue-row"><span className="rescue-avatar">P</span><div><strong>Pawsitive Care</strong><small>Andheri West · 0.8 km</small></div><i>Available</i></div><div className="rescue-row"><span className="rescue-avatar rescue-avatar-alt">H</span><div><strong>Happy Tails Mumbai</strong><small>Bandra · 2.1 km</small></div><i>On the way</i></div><div className="rescue-row"><span className="rescue-avatar rescue-avatar-third">S</span><div><strong>Street Paws India</strong><small>Dadar · 3.4 km</small></div><i>Available</i></div></div>}<div className="sun-shape" aria-hidden="true" /></div>
        </section>
        <section className="impact-strip" id="impact" aria-label="Community impact"><div><strong>24/7</strong><span>community response</span></div><div><strong>86%</strong><span>successful connections</span></div><div><strong>38</strong><span>local rescue teams</span></div><p>Small actions create<br /><em>big second chances.</em></p></section>
        <section className="steps-section" id="how-it-works"><div className="section-heading"><p className="eyebrow">Simple by design</p><h2>From concern to care,<br /><em>together.</em></h2></div><div className="steps-grid"><article><span className="step-number">01</span><h3>Spot & report</h3><p>Share a photo and location in under two minutes. Every detail helps.</p><a href="/report">Start a report <span aria-hidden="true">↗</span></a></article><article><span className="step-number">02</span><h3>We connect</h3><p>Our matching system finds the closest available rescue team.</p><a href="/login">See how it works <span aria-hidden="true">↗</span></a></article><article><span className="step-number">03</span><h3>Care arrives</h3><p>Follow the rescue in real time and know your report made a difference.</p><a href="/login">Join the network <span aria-hidden="true">↗</span></a></article></div></section>
      </main>
      <Footer />
    </div>
  )
}