import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import ImageUploader from '../components/ImageUploader.jsx'
import LocationPicker from '../components/LocationPicker.jsx'
import { useToast } from '../components/ToastProvider.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { rescueService } from '../services/rescueService.js'

const rescueTeams = [
	{ id: 'blue-cross', name: 'Blue Cross Rescue', area: 'Andheri West' },
	{ id: 'pawsitive-care', name: 'Pawsitive Care', area: 'Bandra' },
	{ id: 'street-paws', name: 'Street Paws India', area: 'Dadar' },
]

const successMessage = 'Your animal rescue report has been submitted successfully.'

function getErrorMessage(error) {
	return error.response?.data?.message || 'We could not submit your report. Check your connection and try again.'
}

function imageToDataUrl(file) {
	return new Promise((resolve, reject) => {
		const reader = new FileReader()
		reader.onload = () => resolve(reader.result)
		reader.onerror = () => reject(new Error('The selected image could not be read. Please choose it again.'))
		reader.readAsDataURL(file)
	})
}

export default function ReportAnimal() {
	const { user } = useAuth()
	const toast = useToast()
	const [imageFile, setImageFile] = useState(null)
	const [imagePreview, setImagePreview] = useState('')
	const [submittedReport, setSubmittedReport] = useState(null)
	const [isSubmitting, setIsSubmitting] = useState(false)
	const idempotencyKey = useRef(crypto.randomUUID())

	useEffect(() => () => {
		if (imagePreview) URL.revokeObjectURL(imagePreview)
	}, [imagePreview])

	function handleFormChange() {
		idempotencyKey.current = crypto.randomUUID()
	}

	function handleImageChange(event) {
		const file = event.target.files?.[0]
		if (!file) return
		if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
			toast('Choose a JPG, PNG, or WebP image.', 'error')
			event.target.value = ''
			return
		}
		if (file.size > 10 * 1024 * 1024) {
			toast('Animal images must be 10 MB or smaller.', 'error')
			event.target.value = ''
			return
		}
		setImageFile(file)
		setImagePreview(URL.createObjectURL(file))
		handleFormChange()
	}

	async function handleSubmit(event) {
		event.preventDefault()
		if (isSubmitting) return

		const formData = new FormData(event.currentTarget)
		setIsSubmitting(true)
		try {
			const imageDataUrl = imageFile ? await imageToDataUrl(imageFile) : ''
			const { data } = await rescueService.createRequest(
				{
					animalType: formData.get('animalType'),
					phone: formData.get('phone'),
					location: formData.get('location'),
					description: formData.get('description'),
					animalCondition: formData.get('animalCondition'),
					emergencyLevel: formData.get('emergencyLevel'),
					preferredTeamId: formData.get('preferredTeamId') || '',
					imageDataUrl,
				},
				idempotencyKey.current,
			)

			setSubmittedReport(data.report)
			toast(
				data.report.verificationStatus === 'Verified'
					? `${successMessage} Report ID: ${data.report.id}`
					: `Report ${data.report.id} is waiting for image verification.`,
				data.report.verificationStatus === 'Verified' ? 'success' : 'warning',
			)
			if (data.notifications && (
				data.notifications.inApp === false
				|| data.notifications.email?.user !== 'sent'
				|| data.notifications.email?.team !== 'sent'
			)) {
				toast('Your report is saved, but one or more notifications could not be delivered. Please contact the rescue team if you need urgent follow-up.', 'warning')
			}
		} catch (error) {
			toast(getErrorMessage(error), 'error')
		} finally {
			setIsSubmitting(false)
		}
	}

	return (
		<main className="report-page">
			<Link className="back-link" to="/">← Back home</Link>
			<div className="report-heading">
				<p className="eyebrow"><span className="eyebrow-dot" />Help starts with a report</p>
				<h1>Tell us about an animal <em>in need.</em></h1>
				<p>Share what you know and a nearby rescue team will be alerted.</p>
			</div>
			{submittedReport ? (
				<section className="success-panel" role="status">
					<span className="success-icon">✓</span>
					<h2>Thank you for speaking up.</h2>
					<p>{successMessage}</p>
					<p className="report-reference">Report {submittedReport.id} · Status: {submittedReport.status}</p>
					{submittedReport.verificationStatus !== 'Verified'
						? <p className="verification-note">Image verification is pending. A rescue alert will not be sent until the review is complete.</p>
						: null}
					<div className="success-actions">
						<Link className="button button-primary" to="/my-reports">View My Reports</Link>
						<Link className="button button-secondary" to="/">Return home</Link>
					</div>
				</section>
			) : (
				<form className="report-form" onSubmit={handleSubmit} onChange={handleFormChange}>
					<div className="form-main">
						<label className="field-label">Animal photo <span>Optional · JPG, PNG, or WebP up to 10 MB</span>
							<div className={`upload-box ${imagePreview ? 'has-preview' : ''}`}>
								{imagePreview ? <img src={imagePreview} alt="Selected animal preview" /> : <><strong>＋</strong><b>Upload a photo</b><small>JPG, PNG, or WebP up to 10 MB</small></>}
								<ImageUploader onChange={handleImageChange} />
							</div>
						</label>
						<label className="field-label">Describe the animal's condition <span>Optional</span>
							<textarea name="description" placeholder="Tell us what you noticed and any urgent concerns..." rows="4" maxLength="2000" />
						</label>
					</div>
					<div className="form-side">
						<label className="field-label">Animal type <span>Required</span>
							<select required name="animalType" defaultValue="">
								<option value="" disabled>Select animal</option>
								{['Dog', 'Cat', 'Bird', 'Cow', 'Other'].map((animal) => <option key={animal} value={animal}>{animal}</option>)}
							</select>
						</label>
						<label className="field-label">Animal condition <span>Required</span>
							<select required name="animalCondition" defaultValue="">
								<option value="" disabled>Select condition</option>
								{['Injured', 'Critical', 'Sick', 'Trapped', 'Abandoned', 'Stray', 'Other'].map((condition) => <option key={condition} value={condition}>{condition}</option>)}
							</select>
						</label>
						<label className="field-label">Emergency level <span>Required</span>
							<select required name="emergencyLevel" defaultValue="Medium">
								{['Low', 'Medium', 'High', 'Critical'].map((level) => <option key={level} value={level}>{level}</option>)}
							</select>
						</label>
						<label className="field-label">Your phone number <span>Required</span>
							<input required type="tel" name="phone" placeholder="+1 (555) 000-0000" defaultValue={user?.phone || ''} maxLength="40" />
						</label>
						<label className="field-label">Where is the animal? <span>Required</span><LocationPicker required /></label>
						<label className="field-label">Preferred rescue team <span>Optional</span>
							<select name="preferredTeamId" defaultValue="">
								<option value="">Send to the nearest available team</option>
								{rescueTeams.map((team) => <option key={team.id} value={team.id}>{team.name} · {team.area}</option>)}
							</select>
						</label>
						<button className="button button-primary submit-button" type="submit" disabled={isSubmitting}>
							{isSubmitting ? 'Submitting report…' : 'Send rescue alert'} <span aria-hidden="true">{isSubmitting ? '…' : '↗'}</span>
						</button>
						<small className="privacy-note">Your contact information is shared only with the rescue team handling this report.</small>
					</div>
				</form>
			)}
		</main>
	)
}
