import { useTheme } from '../context/ThemeContext.jsx'

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const nextTheme = theme === 'dark' ? 'light' : 'dark'

  return <button
    className="theme-toggle"
    type="button"
    onClick={toggleTheme}
    aria-label={`Switch to ${nextTheme} mode`}
    title={`Switch to ${nextTheme} mode`}
  >
    <span aria-hidden="true">{theme === 'dark' ? '☼' : '☾'}</span>
  </button>
}