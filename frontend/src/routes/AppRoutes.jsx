import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Home from '../pages/Home.jsx'
import Login from '../pages/Login.jsx'
import MyRequests from '../pages/MyRequests.jsx'
import Register from '../pages/Register.jsx'
import ReportAnimal from '../pages/ReportAnimal.jsx'
import RequestDetails from '../pages/RequestDetails.jsx'
import UserDashboard from '../pages/UserDashboard.jsx'
import AdminDashboard from '../pages/admin/AdminDashboard.jsx'
import AdminVerification from '../pages/admin/AdminVerification.jsx'
import AllRequests from '../pages/admin/AllRequests.jsx'
import Teams from '../pages/admin/Teams.jsx'
import Users from '../pages/admin/Users.jsx'
import RescueDashboard from '../pages/rescue/RescueDashboard.jsx'
import RescueRequests from '../pages/rescue/RescueRequests.jsx'
import RescueProfile from '../pages/rescue/RescueProfile.jsx'

function RequireAuth() {
	const { user, checkingSession } = useAuth()
	if (checkingSession) {
		return (
			<div className="min-h-screen grid place-items-center">
				<div className="skeleton h-12 w-12 rounded-2xl" />
			</div>
		)
	}
	return user ? <Outlet /> : <Navigate to="/login" replace />
}

function RequireAdminRole() {
	const { user } = useAuth()
	return user?.role === 'admin' ? <Outlet /> : <Navigate to="/" replace />
}

function RequireRescueRole() {
	const { user } = useAuth()
	return user?.role === 'rescue' || user?.role === 'admin' ? <Outlet /> : <Navigate to="/" replace />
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
				element: <RequireRescueRole />,
				children: [
					{ path: '/rescue', element: <RescueDashboard /> },
					{ path: '/rescue/requests', element: <RescueRequests /> },
					{ path: '/rescue/profile', element: <RescueProfile /> },
				],
			},
			{
				element: <RequireAdminRole />,
				children: [
					{ path: '/admin', element: <AdminDashboard /> },
					{ path: '/admin/verification', element: <AdminVerification /> },
					{ path: '/admin/requests', element: <AllRequests /> },
					{ path: '/admin/requests/:requestId', element: <RequestDetails /> },
					{ path: '/admin/teams', element: <Teams /> },
					{ path: '/admin/users', element: <Users /> },
				],
			},
		],
	},
	{ path: '*', element: <Navigate to="/" replace /> },
])
