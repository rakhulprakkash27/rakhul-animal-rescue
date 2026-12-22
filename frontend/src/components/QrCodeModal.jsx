import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Download, QrCode } from 'lucide-react'
import Modal from './Modal.jsx'

export default function QrCodeButton({ url = '', label = 'Share QR' }) {
	const [open, setOpen] = useState(false)
	const [dataUrl, setDataUrl] = useState('')
	const targetUrl = url || (typeof window !== 'undefined' ? window.location.origin : '')

	useEffect(() => {
		if (!open || !targetUrl) return
		QRCode.toDataURL(targetUrl, {
			width: 360,
			margin: 2,
			color: { dark: '#064e3b', light: '#ffffff' },
		})
			.then(setDataUrl)
			.catch(() => setDataUrl(''))
	}, [open, targetUrl])

	return (
		<>
			<button
				type="button"
				onClick={() => setOpen(true)}
				className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-secondary)] hover:border-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors cursor-pointer"
			>
				<QrCode className="h-3.5 w-3.5" />
				{label}
			</button>

			<Modal
				isOpen={open}
				onClose={() => setOpen(false)}
				title="Scan to open Animal Rescue"
				description="Point your phone camera at this QR code to open and install the app."
				maxWidth="max-w-sm"
			>
				<div className="flex flex-col items-center gap-4 text-center">
					{dataUrl ? (
						<img
							src={dataUrl}
							alt={`QR code for ${targetUrl}`}
							className="h-56 w-56 rounded-2xl border border-[var(--border-subtle)] bg-white p-2 shadow-sm"
						/>
					) : (
						<div className="skeleton h-56 w-56 rounded-2xl" />
					)}
					<p className="text-xs font-mono text-[var(--ink-muted)] break-all">{targetUrl}</p>
					{dataUrl && (
						<a
							href={dataUrl}
							download="animal-rescue-qr-code.png"
							className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 transition-colors"
						>
							<Download className="h-4 w-4" /> Download QR PNG
						</a>
					)}
				</div>
			</Modal>
		</>
	)
}
