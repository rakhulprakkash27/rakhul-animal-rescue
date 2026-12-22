import { Link, useLocation } from 'react-router-dom'
import { Bell, FileText, HeartHandshake, ShieldAlert, Users } from 'lucide-react'

const LINKS = [
	{ to: '/admin', label: 'Overview', icon: Bell },
	{ to: '/admin/requests', label: 'All Reports', icon: FileText },
	{ to: '/admin/verification', label: 'Verification', icon: ShieldAlert },
	{ to: '/admin/teams', label: 'Rescue Teams', icon: HeartHandshake },
	{ to: '/admin/users', label: 'Users', icon: Users },
]

export default function AdminNav() {
	const { pathname } = useLocation()

	return (
		<nav
			aria-label="Admin navigation"
			className="flex flex-wrap gap-2 p-1.5 rounded-2xl surface-card w-fit max-w-full overflow-x-auto"
		>
			{LINKS.map((item) => {
				const Icon = item.icon
				const active = item.to === '/admin' ? pathname === '/admin' : pathname.startsWith(item.to)
				return (
					<Link
						key={item.to}
						to={item.to}
						className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all whitespace-nowrap ${
							active
								? 'bg-emerald-600 text-white shadow-sm'
								: 'text-[var(--ink-secondary)] hover:bg-[var(--bg-soft)] hover:text-emerald-700 dark:hover:text-emerald-300'
						}`}
					>
						<Icon className="h-3.5 w-3.5" />
						{item.label}
					</Link>
				)
			})}
		</nav>
	)
}
