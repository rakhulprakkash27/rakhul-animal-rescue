import { RouterProvider } from 'react-router-dom'
import { router } from './routes/AppRoutes.jsx'
import './App.css'
import AssistantWidget from './components/AssistantWidget.jsx'
import ThemeToggle from './components/ThemeToggle.jsx'

function App() {
  return <><RouterProvider router={router} /><ThemeToggle /><AssistantWidget /></>
}

export default App
