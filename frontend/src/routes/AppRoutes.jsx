import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Home from '../pages/Home.jsx'
import Login from '../pages/Login.jsx'
import MyRequests from '../pages/MyRequests.jsx'
import Register from '../pages/Register.jsx'
import ReportAnimal from '../pages/ReportAnimal.jsx'
import RequestDetails from '../pages/RequestDetails.jsx'
import AdminDashboard from '../pages/admin/AdminDashboard.jsx'
import UserDashboard from '../pages/UserDashboard.jsx'
import AllRequests from '../pages/admin/AllRequests.jsx'
import AdminVerification from '../pages/admin/AdminVerification.jsx'

function RequireAuth() {
	const { user } = useAuth()
	return user ? <Outlet /> : <Navigate to="/login" replace />
}

function RequireAdminRole() {
	const { user } = useAuth()
	return user?.role === 'admin'
		? <Outlet />
		: <Navigate to="/" replace />
}

export const router = createBrowserRouter([
	{ path: '/', element: <Home /> },
	{ path: '/login', element: <Login /> },
	{ path: '/register', element: <Register /> },
	{
		element: <RequireAuth />,
		children: [
			{ path: '/report', element: <ReportAnimal /> },
			{ path: '/dashboard', element: <UserDashboard /> },
			{ path: '/my-reports', element: <MyRequests /> },
			{ path: '/requests/:requestId', element: <RequestDetails /> },
			{
				element: <RequireAdminRole />,
				children: [
					{ path: '/admin', element: <AdminDashboard /> },
					{ path: '/admin/verification', element: <AdminVerification /> },
					{ path: '/admin/requests', element: <AllRequests /> },
					{ path: '/admin/requests/:requestId', element: <RequestDetails /> },
				],
			},
		],
	},
])
