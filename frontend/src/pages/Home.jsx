import { useEffect, useState } from 'react'
import Navbar from '../components/Navbar.jsx'
import Footer from '../components/Footer.jsx'
import { rescueService } from '../services/rescueService.js'

export default function Home() {
  const [showRescues, setShowRescues] = useState(false)
  const [teams, setTeams] = useState([])
  const [teamsLoading, setTeamsLoading] = useState(true)
  const [selectedTeam, setSelectedTeam] = useState(null)

  useEffect(() => {
    rescueService.listTeams()
      .then(({ data }) => setTeams(Array.isArray(data) ? data : []))
      .catch(() => setTeams([]))
      .finally(() => setTeamsLoading(false))
  }, [])

  const availableTeams = teams.filter((team) => team.available)

  function openAssistant(event) {
    event.preventDefault()
    window.dispatchEvent(new Event('open-rescue-assistant'))
  }

  function toggleRescues() {
    setShowRescues((isOpen) => !isOpen)
    setSelectedTeam(null)
  }

  return (
    <div className="site-shell">
      <Navbar />
      <main>
        <section className="hero-section">
          <div className="hero-copy">
            <p className="eyebrow"><span className="eyebrow-dot" />Community-powered animal rescue</p>
            <h1>Every life deserves a <em>second chance.</em></h1>
            <p className="hero-text">Report an animal in need and connect with nearby rescuers who can make a difference.</p>
            <div className="hero-actions">
              <a className="button button-primary" href="/report">＋ Report an animal</a>
              <a className="button button-link" href="#how-it-works">Learn how it works <span aria-hidden="true">→</span></a>
            </div>
            <div className="trust-line">
              <div className="avatar-stack" aria-hidden="true"><span>🐕</span><span>🐈</span><span>🐾</span></div>
              <span><strong>Every report matters.</strong> Be part of the rescue.</span>
            </div>
          </div>
          <div className="hero-visual">
            <div className="image-frame" aria-hidden="true" />
            <div className="floating-note note-top"><span className="note-icon" aria-hidden="true">✦</span><div><strong>Help is nearby</strong><small>Rescuers are ready</small></div></div>
            <button className="floating-note note-bottom rescue-toggle" type="button" onClick={toggleRescues} aria-expanded={showRescues} aria-controls="active-rescue-list">
              <span className="pulse-dot" />
              <div><strong>{teamsLoading ? 'Loading rescue teams' : `${availableTeams.length} available rescue ${availableTeams.length === 1 ? 'team' : 'teams'}`}</strong><small>in your rescue network</small></div>
              <span className="chevron" aria-hidden="true">⌄</span>
            </button>
            {showRescues && <div className="rescue-dropdown" id="active-rescue-list">
              <div className="dropdown-heading"><strong>Available rescue teams</strong><span>{teamsLoading ? 'LOADING' : 'LIVE'}</span></div>
              {teamsLoading ? <p className="rescue-empty">Loading teams...</p> : availableTeams.length ? <>
                {availableTeams.map((team) => <button className="rescue-row rescue-team-option" type="button" key={team.id} onClick={() => setSelectedTeam(team)} aria-pressed={selectedTeam?.id === team.id}>
                  <span className="rescue-avatar">{team.name?.charAt(0) || 'R'}</span>
                  <span className="rescue-team-summary"><strong>{team.name}</strong><small>{team.area || 'Location not provided'}</small></span>
                  <i>Available</i>
                </button>)}
                {selectedTeam && <section className="rescue-team-details" aria-live="polite">
                  <p className="team-details-label">Team details</p><h3>{selectedTeam.name}</h3>
                  <dl><div><dt>Service area</dt><dd>{selectedTeam.area || 'Not listed'}</dd></div><div><dt>Availability</dt><dd>{selectedTeam.available ? 'Available for rescue requests' : 'Currently unavailable'}</dd></div></dl>
                  <a href="/report">Report an animal <span aria-hidden="true">↗</span></a>
                </section>}
              </> : <p className="rescue-empty">No teams are currently available.</p>}
            </div>}
          </div>
        </section>

        <section className="impact-strip" id="impact" aria-label="Community impact">
          <div><strong>24/7</strong><span>Community response</span></div>
          <div><strong>86%</strong><span>Successful connections</span></div>
          <div><strong>38</strong><span>Local rescue teams</span></div>
          <p>Small actions create<br /><em>big second chances.</em></p>
        </section>

        <section className="steps-section" id="how-it-works">
          <div className="section-heading"><p className="eyebrow">A little help goes a long way</p><h2>From concern to care,<br /><em>one step at a time.</em></h2></div>
          <div className="steps-grid">
            <article><span className="step-number" aria-hidden="true">＋</span><h3>Report an animal</h3><p>Share a photo and location so rescuers know where to start.</p><a href="/report">Make a report <span aria-hidden="true">↗</span></a></article>
            <article><span className="step-number" aria-hidden="true">⌖</span><h3>Get matched</h3><p>We connect your report with a nearby rescue team.</p><a href="/report">Find nearby help <span aria-hidden="true">↗</span></a></article>
            <article><span className="step-number" aria-hidden="true">♡</span><h3>Rescue in action</h3><p>Rescuers coordinate care and keep your community informed.</p><a href="/login">Join the community <span aria-hidden="true">↗</span></a></article>
            <article><span className="step-number" aria-hidden="true">✓</span><h3>A fresh start</h3><p>Every connection brings an animal closer to safety.</p><a href="/login">See how you can help <span aria-hidden="true">↗</span></a></article>
          </div>
        </section>

        <section className="community-feature">
          <img src="https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=720&q=85" alt="A rescued cat looking for a safe home" />
          <div><p className="eyebrow">Be someone’s second chance</p><h2>Small actions.<br /><em>A big difference.</em></h2><p>Whether you report an animal, volunteer, or simply share a story, you can help make your community a safer place for every animal.</p><a className="button button-primary" href="/report">Get involved <span aria-hidden="true">↗</span></a><a className="button feature-assistant-link" href="#assistant" onClick={openAssistant}>Ask how you can help <span aria-hidden="true">→</span></a></div>
          <span className="feature-paw" aria-hidden="true">🐾</span>
        </section>
      </main>
      <Footer />
    </div>
  )
}
