import { createBrowserRouter } from 'react-router-dom'
import Home from '../pages/Home.jsx'
import ReportAnimal from '../pages/ReportAnimal.jsx'
import Login from '../pages/Login.jsx'
import Register from '../pages/Register.jsx'

export const router = createBrowserRouter([
	{ path: '/', element: <Home /> },
	{ path: '/report', element: <ReportAnimal /> },
	{ path: '/login', element: <Login /> },
	{ path: '/register', element: <Register /> },
])