import { useState } from 'react'
import { ImagePlus, Trash2, UploadCloud } from 'lucide-react'

export default function ImageUploader({ previewUrl = '', onFileSelect, onClear }) {
	const [dragging, setDragging] = useState(false)

	function handleDrop(event) {
		event.preventDefault()
		setDragging(false)
		const file = event.dataTransfer.files?.[0]
		if (file) onFileSelect?.(file)
	}

	function handleInputChange(event) {
		const file = event.target.files?.[0]
		if (file) onFileSelect?.(file)
		event.target.value = ''
	}

	return (
		<div
			onDragOver={(e) => {
				e.preventDefault()
				setDragging(true)
			}}
			onDragLeave={() => setDragging(false)}
			onDrop={handleDrop}
			className={`relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed transition-all overflow-hidden min-h-[240px] ${
				dragging
					? 'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/50 scale-[1.01]'
					: previewUrl
						? 'border-emerald-300 dark:border-emerald-800 bg-[var(--bg-soft)]'
						: 'border-[var(--border-subtle)] bg-[var(--bg-soft)]/70 hover:border-emerald-400'
			}`}
		>
			{previewUrl ? (
				<>
					<img src={previewUrl} alt="Selected animal preview" className="h-64 w-full object-cover" />
					<div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/70 via-black/40 to-transparent px-4 py-3">
						<label className="inline-flex items-center gap-1.5 rounded-xl bg-white/95 px-3 py-1.5 text-xs font-semibold text-[#0f2920] hover:bg-white cursor-pointer transition-colors">
							<ImagePlus className="h-3.5 w-3.5 text-emerald-600" />
							Replace photo
							<input
								type="file"
								accept="image/jpeg,image/png,image/webp"
								onChange={handleInputChange}
								className="sr-only"
							/>
						</label>
						<button
							type="button"
							onClick={onClear}
							className="inline-flex items-center gap-1 rounded-xl bg-rose-600/95 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer transition-colors"
						>
							<Trash2 className="h-3.5 w-3.5" />
							Remove
						</button>
					</div>
				</>
			) : (
				<label className="flex flex-col items-center justify-center p-8 text-center w-full h-full cursor-pointer">
					<span className="grid h-14 w-14 place-items-center rounded-2xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 mb-3 shadow-sm">
						<UploadCloud className="h-7 w-7" />
					</span>
					<p className="text-sm font-bold text-[var(--ink-primary)]">
						Drop an animal photo here, or <span className="text-emerald-600 dark:text-emerald-400 underline underline-offset-2">browse</span>
					</p>
					<p className="mt-1.5 text-xs text-[var(--ink-muted)]">JPG, PNG, or WebP · Max 10 MB · Uploaded securely</p>
					<input
						type="file"
						accept="image/jpeg,image/png,image/webp"
						onChange={handleInputChange}
						aria-label="Upload an animal photo"
						className="sr-only"
					/>
				</label>
			)}
		</div>
	)
}
