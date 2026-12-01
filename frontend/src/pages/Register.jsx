import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useToast } from '../components/ToastProvider.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { authService } from '../services/authService.js'

function getErrorMessage(error) {
	return error.response?.data?.message || 'We could not create your account. Please try again.'
}

export default function Register() {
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
			const { data } = await authService.register({
				name: formData.get('name'),
				email: formData.get('email'),
				phone: formData.get('phone'),
				password: formData.get('password'),
			})
			signIn(data)
			navigate('/report', { replace: true })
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
				<div className="auth-heading"><p className="eyebrow">Join your rescue community</p><h1>Every helping hand <em>matters.</em></h1><p>Create an account to submit reports and follow their progress.</p></div>
				<form className="auth-form" onSubmit={handleSubmit}>
					<label className="field-label">Your name<input required name="name" autoComplete="name" maxLength="100" /></label>
					<label className="field-label">Email address<input required type="email" name="email" autoComplete="email" /></label>
					<label className="field-label">Phone number <span>Optional</span><input type="tel" name="phone" autoComplete="tel" maxLength="40" /></label>
					<label className="field-label">Password<input required type="password" name="password" minLength="8" maxLength="128" autoComplete="new-password" /></label>
					<button className="button button-primary submit-button" type="submit" disabled={isSubmitting}>
						{isSubmitting ? 'Creating account…' : 'Create account'} <span aria-hidden="true">↗</span>
					</button>
				</form>
				<p className="auth-switch">Already part of the community? <Link to="/login">Sign in</Link></p>
			</section>
		</main>
	)
}
