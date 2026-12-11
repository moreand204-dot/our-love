import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './auth/AuthProvider'
import Starfield from './components/Starfield'
import Login from './pages/Login'
import Home from './pages/Home'
const Reset = lazy(() => import('./pages/Reset'))
import Layout from './components/Layout'
const Album = lazy(() => import('./pages/Album'))
const Notifications = lazy(() => import('./pages/Notifications'))
const Settings = lazy(() => import('./pages/Settings'))
const Songs = lazy(() => import('./pages/Songs'))
const ThemePage = lazy(() => import('./pages/ThemePage'))
const Calendar = lazy(() => import('./pages/Calendar'))
const Surprises = lazy(() => import('./pages/Surprises'))
const Chat = lazy(() => import('./pages/Chat'))
const Dreams = lazy(() => import('./pages/Dreams'))
const Reasons = lazy(() => import('./pages/Reasons'))
import ErrorBoundary from './components/ErrorBoundary'
import { ConfirmHost } from './components/ui/Confirm'
const Journey = lazy(() => import('./pages/Journey'))
const Sections = lazy(() => import('./pages/Sections'))
const SectionView = lazy(() => import('./pages/SectionView'))
function Gate() {
  const { session, me, loading, signOut } = useAuth()
  if (loading) return <p className="p-10 text-center opacity-70">...</p>
  if (!session) return <Login />
  if (!me) return <main className="p-10 text-center space-y-3"><p>هذا الحساب غير مصرّح له بدخول الموقع.</p><button className="btn" onClick={signOut}>خروج</button></main>
  return <Suspense fallback={<p className="p-10 text-center opacity-60">...</p>}><Routes><Route path="/reset" element={<Reset/>}/><Route element={<Layout/>}><Route path="/" element={<Home/>}/><Route path="/album" element={<Album/>}/><Route path="/notifications" element={<Notifications/>}/><Route path="/settings" element={<Settings/>}/><Route path="/songs" element={<Songs/>}/><Route path="/theme" element={<ThemePage/>}/><Route path="/calendar" element={<Calendar/>}/><Route path="/surprises" element={<Surprises/>}/><Route path="/chat" element={<Chat/>}/><Route path="/journey" element={<Journey/>}/><Route path="/dreams" element={<Dreams/>}/><Route path="/reasons" element={<Reasons/>}/><Route path="/sections" element={<Sections/>}/><Route path="/sections/:slug" element={<SectionView/>}/></Route><Route path="*" element={<Navigate to="/" replace/>}/></Routes></Suspense>
}
export default function App() { return <ErrorBoundary><AuthProvider><Starfield/><Gate/><ConfirmHost/></AuthProvider></ErrorBoundary> }
