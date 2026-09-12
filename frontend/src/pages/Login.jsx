import { useState } from 'react'
import { useAuth } from '../context/AuthContext.jsx'

export default function Login() {
	const { signIn } = useAuth()
	const [signedIn, setSignedIn] = useState(false)

	function handleSubmit(event) {
		event.preventDefault()
		const formData = new FormData(event.currentTarget)
		const email = formData.get('email')
		const name = email.split('@')[0].replace(/[._-]+/g, ' ')
		signIn({ email, name })
		setSignedIn(true)
	}

	return (
		<main className="auth-page">
			<a className="back-link" href="/">← Back home</a>
			<section className="auth-card">
				<a className="auth-brand" href="/"><span className="brand-mark">✦</span>Rescue <span>Connection</span></a>
				{signedIn ? (
					<div className="auth-success"><span className="success-icon">✓</span><h1>Welcome back.</h1><p>You are signed in and ready to help animals in your community.</p><a className="button button-primary" href="/">Go to home <span aria-hidden="true">↗</span></a></div>
				) : (
					<>
						<div className="auth-heading"><p className="eyebrow">Your rescue community</p><h1>Good to see you <em>again.</em></h1><p>Sign in to follow requests, help nearby animals, and stay connected.</p></div>
						<form className="auth-form" onSubmit={handleSubmit}>
							<label className="field-label">Email address<input required type="email" name="email" placeholder="you@example.com" autoComplete="email" /></label>
							<label className="field-label">Password<input required type="password" name="password" placeholder="Enter your password" minLength="6" autoComplete="current-password" /></label>
							<div className="auth-options"><label><input type="checkbox" /> Remember me</label><a href="/login">Forgot password?</a></div>
							<button className="button button-primary submit-button" type="submit">Sign in <span aria-hidden="true">↗</span></button>
						</form>
						<p className="auth-switch">New to Rescue Connection? <a href="/register">Create an account</a></p>
					</>
				)}
			</section>
		</main>
	)
}