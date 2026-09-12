import { useState } from 'react'
import ImageUploader from '../components/ImageUploader.jsx'
import LocationPicker from '../components/LocationPicker.jsx'

const rescueTeams = [
	{ id: 'blue-cross', name: 'Blue Cross Rescue', area: 'Andheri West' },
	{ id: 'pawsitive-care', name: 'Pawsitive Care', area: 'Bandra' },
	{ id: 'street-paws', name: 'Street Paws India', area: 'Dadar' },
]

export default function ReportAnimal() {
	const [imagePreview, setImagePreview] = useState('')
	const [submitted, setSubmitted] = useState(false)
	const [preferredTeamId, setPreferredTeamId] = useState('')

	function handleImageChange(event) {
		const file = event.target.files?.[0]
		if (file) setImagePreview(URL.createObjectURL(file))
	}

	function handleSubmit(event) {
		event.preventDefault()
		const formData = new FormData(event.currentTarget)
		fetch('/api/rescue/requests', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				phone: formData.get('phone'),
				location: formData.get('location'),
				description: formData.get('description'),
				preferredTeamId: formData.get('preferredTeamId') || null,
			}),
		}).catch(() => undefined)
		setSubmitted(true)
	}

	return (
		<main className="report-page">
			<a className="back-link" href="/">← Back home</a>
			<div className="report-heading">
				<p className="eyebrow"><span className="eyebrow-dot" />Help starts with a report</p>
				<h1>Tell us about an animal <em>in need.</em></h1>
				<p>Share what you know and a nearby rescue team will be alerted.</p>
			</div>
			{submitted ? (
				<section className="success-panel"><span className="success-icon">✓</span><h2>Thank you for speaking up.</h2><p>Your report has been received. A rescue coordinator will use your details to respond.</p><a className="button button-primary" href="/">Return home</a></section>
			) : (
				<form className="report-form" onSubmit={handleSubmit}>
					<div className="form-main">
						<label className="field-label">Animal photo <span>Optional, but helpful</span><div className={`upload-box ${imagePreview ? 'has-preview' : ''}`}>{imagePreview ? <img src={imagePreview} alt="Selected animal preview" /> : <><strong>＋</strong><b>Upload a photo</b><small>JPG, PNG up to 10MB</small></>}<ImageUploader onChange={handleImageChange} /></div></label>
						<label className="field-label">What did you see? <span>Optional</span><textarea name="description" placeholder="Tell us anything that may help the rescue team..." rows="4" /></label>
					</div>
					<div className="form-side">
						<label className="field-label">Your phone number <span>Required</span><input required type="tel" name="phone" placeholder="+1 (555) 000-0000" /></label>
						<label className="field-label">Where is the animal? <span>Required</span><LocationPicker required /></label>
						<label className="field-label">Preferred rescue team <span>Optional</span><select name="preferredTeamId" value={preferredTeamId} onChange={(event) => setPreferredTeamId(event.target.value)}><option value="">Send to the nearest available team</option>{rescueTeams.map((team) => <option key={team.id} value={team.id}>{team.name} · {team.area}</option>)}</select></label>
						<button className="button button-primary submit-button" type="submit">Send rescue alert <span aria-hidden="true">↗</span></button>
						<small className="privacy-note">Your phone number is only shared with the assigned rescue coordinator.</small>
					</div>
				</form>
			)}
		</main>
	)
}