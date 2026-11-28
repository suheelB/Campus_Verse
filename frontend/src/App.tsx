/*
 * Copyright 2024 CampusVerse Contributors
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { lazy, Suspense, type ReactNode } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { Header } from '@/components/layout/Header'
import { LandingPage } from '@/features/auth/LandingPage'
import { AuthProvider, useAuth } from '@/features/auth/AuthContext'

const HealthPage = lazy(() =>
  import('@/features/health/HealthPage').then((module) => ({ default: module.HealthPage })),
)
const LoginPage = lazy(() =>
  import('@/features/auth/LoginPage').then((module) => ({ default: module.LoginPage })),
)
const RegisterPage = lazy(() =>
  import('@/features/auth/RegisterPage').then((module) => ({ default: module.RegisterPage })),
)
const DashboardPage = lazy(() =>
  import('@/features/dashboard/DashboardPage').then((module) => ({ default: module.DashboardPage })),
)
const ProfilePage = lazy(() =>
  import('@/features/profile/ProfilePage').then((module) => ({ default: module.ProfilePage })),
)
const ClubsPage = lazy(() =>
  import('@/features/clubs/ClubsPage').then((module) => ({ default: module.ClubsPage })),
)
const ClubDetailPage = lazy(() =>
  import('@/features/clubs/ClubDetailPage').then((module) => ({ default: module.ClubDetailPage })),
)
const MyClubsPage = lazy(() =>
  import('@/features/clubs/MyClubsPage').then((module) => ({ default: module.MyClubsPage })),
)
const ClubManagementPage = lazy(() =>
  import('@/features/clubs/ClubManagementPage').then((module) => ({
    default: module.ClubManagementPage,
  })),
)
const AnnouncementsPage = lazy(() =>
  import('@/features/announcements/AnnouncementsPage').then((module) => ({
    default: module.AnnouncementsPage,
  })),
)
const NotificationsPage = lazy(() =>
  import('@/features/notifications/NotificationsPage').then((module) => ({
    default: module.NotificationsPage,
  })),
)
const EventsPage = lazy(() =>
  import('@/features/events/EventsPage').then((module) => ({ default: module.EventsPage })),
)
const EventDetailPage = lazy(() =>
  import('@/features/events/EventDetailPage').then((module) => ({
    default: module.EventDetailPage,
  })),
)
const VolunteerPage = lazy(() =>
  import('@/features/volunteer/VolunteerPage').then((module) => ({ default: module.VolunteerPage })),
)
const TasksPage = lazy(() =>
  import('@/features/task/TasksPage').then((module) => ({ default: module.TasksPage })),
)
const CollaborationsPage = lazy(() =>
  import('@/features/collaboration/CollaborationsPage').then((module) => ({
    default: module.CollaborationsPage,
  })),
)
const DiscussionsPage = lazy(() =>
  import('@/features/community/DiscussionsPage').then((module) => ({
    default: module.DiscussionsPage,
  })),
)
const PollsPage = lazy(() =>
  import('@/features/community/PollsPage').then((module) => ({ default: module.PollsPage })),
)
const CalendarPage = lazy(() =>
  import('@/features/calendar/CalendarPage').then((module) => ({ default: module.CalendarPage })),
)
const ClubAnalyticsPage = lazy(() =>
  import('@/features/clubs/ClubAnalyticsPage').then((module) => ({
    default: module.ClubAnalyticsPage,
  })),
)
const PassportPage = lazy(() =>
  import('@/features/passport/PassportPage').then((module) => ({
    default: module.PassportPage,
  })),
)
const CertificatesPage = lazy(() =>
  import('@/features/operations/CertificatesPage').then((module) => ({
    default: module.CertificatesPage,
  })),
)
const MemoryVaultPage = lazy(() =>
  import('@/features/operations/MemoryVaultPage').then((module) => ({
    default: module.MemoryVaultPage,
  })),
)
const HandoverPage = lazy(() =>
  import('@/features/operations/HandoverPage').then((module) => ({
    default: module.HandoverPage,
  })),
)
const VenuesPage = lazy(() =>
  import('@/features/operations/VenuesPage').then((module) => ({
    default: module.VenuesPage,
  })),
)
const EquipmentPage = lazy(() =>
  import('@/features/operations/EquipmentPage').then((module) => ({
    default: module.EquipmentPage,
  })),
)
const BudgetsPage = lazy(() =>
  import('@/features/operations/BudgetsPage').then((module) => ({
    default: module.BudgetsPage,
  })),
)
const SponsorsPage = lazy(() =>
  import('@/features/operations/SponsorsPage').then((module) => ({
    default: module.SponsorsPage,
  })),
)
const MentorshipPage = lazy(() =>
  import('@/features/operations/MentorshipPage').then((module) => ({
    default: module.MentorshipPage,
  })),
)
const AdminDashboardPage = lazy(() =>
  import('@/features/admin/AdminDashboardPage').then((module) => ({
    default: module.AdminDashboardPage,
  })),
)

function RouteFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center text-sm text-gray-500">
      Loading…
    </div>
  )
}

function PrivateRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  return user ? <>{children}</> : <Navigate to="/login" replace />
}

function AdminRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  if (!user) return <Navigate to="/login" replace />
  if (!user.collegeAdmin) return <Navigate to="/dashboard" replace />
  return <>{children}</>
}

function PublicRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  return user ? <Navigate to="/dashboard" replace /> : <>{children}</>
}

export default function App() {
  const { pathname } = useLocation()
  // The landing page owns full-bleed sections; every other route lives in the page gutter.
  const isLanding = pathname === '/'

  return (
    <AuthProvider>
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className={`w-full flex-1 ${isLanding ? '' : 'px-4 py-6 sm:px-6 lg:px-8'}`}>
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/health" element={<HealthPage />} />
              <Route
                path="/"
                element={
                  <PublicRoute>
                    <LandingPage />
                  </PublicRoute>
                }
              />
              <Route
                path="/login"
                element={
                  <PublicRoute>
                    <LoginPage />
                  </PublicRoute>
                }
              />
              <Route
                path="/register"
                element={
                  <PublicRoute>
                    <RegisterPage />
                  </PublicRoute>
                }
              />
              <Route
                path="/dashboard"
                element={
                  <PrivateRoute>
                    <DashboardPage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <PrivateRoute>
                    <ProfilePage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/clubs"
                element={
                  <PrivateRoute>
                    <ClubsPage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/clubs/manage"
                element={
                  <PrivateRoute>
                    <ClubManagementPage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/my-clubs"
                element={
                  <PrivateRoute>
                    <MyClubsPage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/clubs/:id/analytics"
                element={
                  <PrivateRoute>
                    <ClubAnalyticsPage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/clubs/:id"
                element={
                  <PrivateRoute>
                    <ClubDetailPage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/events"
                element={
                  <PrivateRoute>
                    <EventsPage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/events/:id"
                element={
                  <PrivateRoute>
                    <EventDetailPage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/volunteer"
                element={
                  <PrivateRoute>
                    <VolunteerPage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/tasks"
                element={
                  <PrivateRoute>
                    <TasksPage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/collaborations"
                element={
                  <PrivateRoute>
                    <CollaborationsPage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/discussions"
                element={
                  <PrivateRoute>
                    <DiscussionsPage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/polls"
                element={
                  <PrivateRoute>
                    <PollsPage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/calendar"
                element={
                  <PrivateRoute>
                    <CalendarPage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/passport"
                element={
                  <PrivateRoute>
                    <PassportPage />
                  </PrivateRoute>
                }
              />
              <Route path="/certificates" element={<PrivateRoute><CertificatesPage /></PrivateRoute>} />
              <Route path="/memory-vault" element={<PrivateRoute><MemoryVaultPage /></PrivateRoute>} />
              <Route path="/handover" element={<PrivateRoute><HandoverPage /></PrivateRoute>} />
              <Route path="/venues" element={<PrivateRoute><VenuesPage /></PrivateRoute>} />
              <Route path="/equipment" element={<PrivateRoute><EquipmentPage /></PrivateRoute>} />
              <Route path="/budgets" element={<PrivateRoute><BudgetsPage /></PrivateRoute>} />
              <Route path="/sponsors" element={<PrivateRoute><SponsorsPage /></PrivateRoute>} />
              <Route path="/mentorship" element={<PrivateRoute><MentorshipPage /></PrivateRoute>} />
              <Route
                path="/admin"
                element={
                  <AdminRoute>
                    <AdminDashboardPage />
                  </AdminRoute>
                }
              />
              <Route
                path="/announcements"
                element={
                  <PrivateRoute>
                    <AnnouncementsPage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/notifications"
                element={
                  <PrivateRoute>
                    <NotificationsPage />
                  </PrivateRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </main>
      </div>
    </AuthProvider>
  )
}
