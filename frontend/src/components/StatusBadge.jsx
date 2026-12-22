import { AlertCircle, CheckCircle2, Clock, ShieldCheck, Truck, XCircle } from 'lucide-react'

const STATUS_STYLES = {
	pending: {
		label: 'Pending',
		classes: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800/60',
		icon: Clock,
	},
	accepted: {
		label: 'Accepted',
		classes: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/50 dark:text-sky-200 dark:border-sky-800/60',
		icon: ShieldCheck,
	},
	'in-progress': {
		label: 'In Progress',
		classes: 'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-200 dark:border-indigo-800/60',
		icon: Truck,
	},
	rescued: {
		label: 'Rescued',
		classes: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800/60',
		icon: CheckCircle2,
	},
	rejected: {
		label: 'Rejected',
		classes: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-200 dark:border-rose-800/60',
		icon: XCircle,
	},
	'pending-verification': {
		label: 'Pending Review',
		classes: 'bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-950/50 dark:text-orange-200 dark:border-orange-800/60',
		icon: AlertCircle,
	},
	'suspicious-image': {
		label: 'Needs Review',
		classes: 'bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-950/50 dark:text-orange-200 dark:border-orange-800/60',
		icon: AlertCircle,
	},
	'information-required': {
		label: 'Info Required',
		classes: 'bg-yellow-50 text-yellow-800 border-yellow-200 dark:bg-yellow-950/50 dark:text-yellow-200 dark:border-yellow-800/60',
		icon: AlertCircle,
	},
}

export function normalizeStatusKey(status = 'Pending') {
	const lower = String(status).toLowerCase().trim()
	if (['pending', 'submitted', 'alert sent', 'verified'].includes(lower)) return 'pending'
	if (['accepted', 'team assigned'].includes(lower)) return 'accepted'
	if (['in progress', 'rescue in progress'].includes(lower)) return 'in-progress'
	if (['rescued', 'completed'].includes(lower)) return 'rescued'
	if (lower === 'rejected') return 'rejected'
	if (lower.includes('suspicious')) return 'suspicious-image'
	if (lower.includes('information')) return 'information-required'
	if (lower.includes('verification')) return 'pending-verification'
	return 'pending'
}

export default function StatusBadge({ status = 'Pending', showIcon = true, className = '' }) {
	const key = normalizeStatusKey(status)
	const style = STATUS_STYLES[key] || STATUS_STYLES.pending
	const Icon = style.icon

	return (
		<span
			className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${style.classes} ${className}`}
		>
			{showIcon && <Icon className="h-3.5 w-3.5 shrink-0" />}
			<span>{status === 'Completed' || status === 'Submitted' ? style.label : status}</span>
		</span>
	)
}

const EMERGENCY_STYLES = {
	Low: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/60 dark:text-slate-200 dark:border-slate-700',
	Medium: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
	High: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800/60',
	Critical: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800/60',
}

export function EmergencyBadge({ level = 'Medium' }) {
	const classes = EMERGENCY_STYLES[level] || EMERGENCY_STYLES.Medium
	return (
		<span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${classes}`}>
			{level === 'Critical' && <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" />}
			{level}
		</span>
	)
}
