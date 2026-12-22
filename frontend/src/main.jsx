import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { ThemeProvider } from './context/ThemeContext.jsx'
import { ToastProvider } from './components/ToastProvider.jsx'

// Register service worker safely in production builds
registerSW({
	immediate: true,
	onRegisteredSW(_swUrl, registration) {
		if (registration) {
			// Periodically check for updates every hour
			setInterval(() => registration.update().catch(() => {}), 60 * 60 * 1000)
		}
	},
})

createRoot(document.getElementById('root')).render(
	<StrictMode>
		<ThemeProvider>
			<ToastProvider>
				<AuthProvider>
					<App />
				</AuthProvider>
			</ToastProvider>
		</ThemeProvider>
	</StrictMode>,
)
