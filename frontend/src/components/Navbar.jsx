import { useAuth } from '../context/AuthContext.jsx'

function getInitials(user) {
  const name = user?.name || user?.fullName || user?.username || user?.email || ''
  const words = name.trim().replace(/[._-]+/g, ' ').split(/\s+/).filter(Boolean)
  return words.slice(0, 2).map((word) => word[0].toUpperCase()).join('') || 'U'
}

export default function Navbar() {
  const { user, signOut } = useAuth()
  const initials = getInitials(user)

  return <header className="navbar"><a className="brand" href="/"><span className="brand-mark">✦</span><span>Rescue <span>Connection</span></span></a><nav aria-label="Main navigation"><a href="#how-it-works">How it works</a><a href="#impact">Our impact</a>{user ? <><span className="user-avatar" title={user.name || user.email} aria-label={`Signed in as ${user.name || user.email}`}>{initials}</span><button className="sign-out-button" type="button" onClick={signOut}>Sign out</button></> : <a href="/login">Sign in</a>}<a className="nav-cta" href="/report">Report an animal <span aria-hidden="true">↗</span></a></nav></header>
}