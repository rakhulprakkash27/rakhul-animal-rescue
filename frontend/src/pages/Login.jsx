import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useToast } from '../components/ToastProvider.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { authService } from '../services/authService.js'

function getErrorMessage(error) {
	return error.response?.data?.message || 'We could not sign you in. Please try again.'
}

export default function Login() {
	const { signIn } = useAuth()
	const navigate = useNavigate()
	const toast = useToast()
	const [isSubmitting, setIsSubmitting] = useState(false)

	async function handleSubmit(event) {
		event.preventDefault()
		if (isSubmitting) return

		const formData = new FormData(event.currentTarget)
		setIsSubmitting(true)
		try {
			const { data } = await authService.login({
				email: formData.get('email'),
				password: formData.get('password'),
			})
			signIn(data)
			navigate(data.user.role === 'admin' || data.user.role === 'rescue' ? '/admin' : '/dashboard', { replace: true })
		} catch (error) {
			toast(getErrorMessage(error), 'error')
		} finally {
			setIsSubmitting(false)
		}
	}

	return (
		<main className="auth-page">
			<Link className="back-link" to="/">← Back home</Link>
			<section className="auth-card">
				<Link className="auth-brand" to="/"><span className="brand-mark" aria-hidden="true">+</span>Rescue <span>Connection</span></Link>
				<div className="auth-heading"><p className="eyebrow">Your rescue community</p><h1>Good to see you <em>again.</em></h1><p>Sign in to follow reports and help animals in your community.</p></div>
				<form className="auth-form" onSubmit={handleSubmit}>
					<label className="field-label">Email address<input required type="email" name="email" placeholder="you@example.com" autoComplete="email" /></label>
					<label className="field-label">Password<input required type="password" name="password" placeholder="Enter your password" minLength="8" autoComplete="current-password" /></label>
					<button className="button button-primary submit-button" type="submit" disabled={isSubmitting}>
						{isSubmitting ? 'Signing in…' : 'Sign in'} <span aria-hidden="true">↗</span>
					</button>
				</form>
				<p className="auth-switch">New to Rescue Connection? <Link to="/register">Create an account</Link></p>
			</section>
		</main>
	)
}
