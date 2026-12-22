import { RouterProvider } from 'react-router-dom'
import { router } from './routes/AppRoutes.jsx'
import './App.css'
import AssistantWidget from './components/AssistantWidget.jsx'
import OfflineBanner from './components/OfflineBanner.jsx'
import SplashScreen from './components/SplashScreen.jsx'
import ThemeToggle from './components/ThemeToggle.jsx'

function App() {
	return (
		<>
			<SplashScreen />
			<OfflineBanner />
			<RouterProvider router={router} />
			<ThemeToggle />
			<AssistantWidget />
		</>
	)
}

export default App
