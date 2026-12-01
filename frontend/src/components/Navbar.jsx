import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

function getInitials(user) {
	const name = user?.name || user?.email || ''
	const words = name.trim().replace(/[._-]+/g, ' ').split(/\s+/).filter(Boolean)
	return words.slice(0, 2).map((word) => word[0].toUpperCase()).join('') || 'U'
}

export default function Navbar() {
	const { user, signOut } = useAuth()
	const isRescueUser = user?.role === 'admin' || user?.role === 'rescue'

	return (
		<header className="navbar">
			<Link className="brand" to="/"><span className="brand-mark" aria-hidden="true">+</span><span>Rescue <span>Connection</span></span></Link>
			<nav aria-label="Main navigation">
				<Link to="/#how-it-works">How it works</Link>
				<Link to="/#impact">Our impact</Link>
				{user ? (
					<>
						{isRescueUser ? <Link to="/admin">Manage reports</Link> : <Link to="/my-reports">My Reports</Link>}
						<span className="user-avatar" title={user.name || user.email} aria-label={`Signed in as ${user.name || user.email}`}>{getInitials(user)}</span>
						<button className="sign-out-button" type="button" onClick={signOut}>Sign out</button>
					</>
				) : <Link to="/login">Sign in</Link>}
				<Link className="nav-cta" to="/report">Report an animal <span aria-hidden="true">↗</span></Link>
			</nav>
		</header>
	)
}
