import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../context/ThemeContext.jsx'

export default function ThemeToggle() {
	const { theme, toggleTheme } = useTheme()
	const isDark = theme === 'dark'

	return (
		<button
			type="button"
			onClick={toggleTheme}
			aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
			title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
			className="fixed bottom-5 left-5 z-40 grid h-11 w-11 place-items-center rounded-full surface-card shadow-lg shadow-emerald-950/15 text-[var(--ink-primary)] hover:scale-105 hover:border-emerald-400 transition-all cursor-pointer"
		>
			{isDark ? <Sun className="h-5 w-5 text-amber-400" /> : <Moon className="h-5 w-5 text-emerald-700" />}
		</button>
	)
}
