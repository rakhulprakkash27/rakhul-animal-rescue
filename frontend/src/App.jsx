import { RouterProvider } from 'react-router-dom'
import { router } from './routes/AppRoutes.jsx'
import './App.css'

function App() {
  return <RouterProvider router={router} />
}

export default App
