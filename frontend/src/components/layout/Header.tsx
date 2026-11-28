import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import {
  Archive,
  ArrowRightLeft,
  Award,
  Bell,
  Boxes,
  Building2,
  Calendar,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  Compass,
  GraduationCap,
  Handshake,
  HeartHandshake,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Megaphone,
  MessageCircle,
  Menu,
  ShieldCheck,
  Wallet,
  UserRound,
  Users,
  X,
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/AuthContext'
import { notificationsApi } from '@/services/notificationsApi'

interface NavLinkItem {
  href: string
  label: string
  icon: LucideIcon
}

interface NavGroup {
  id: string
  label: string
  items: NavLinkItem[]
  matches: (path: string) => boolean
}

const clubLinks: NavLinkItem[] = [
  { href: '/clubs', label: 'Discover clubs', icon: Compass },
  { href: '/my-clubs', label: 'My clubs', icon: Users },
  { href: '/clubs/manage', label: 'Manage clubs', icon: ShieldCheck },
]

const communityLinks: NavLinkItem[] = [
  { href: '/discussions', label: 'Discussions', icon: MessageCircle },
  { href: '/polls', label: 'Polls', icon: ListChecks },
  { href: '/calendar', label: 'My calendar', icon: CalendarDays },
  { href: '/passport', label: 'Contribution passport', icon: Award },
  { href: '/volunteer', label: 'Volunteer board', icon: HeartHandshake },
  { href: '/tasks', label: 'Task board', icon: ClipboardList },
  { href: '/collaborations', label: 'Collaborations', icon: Handshake },
  { href: '/announcements', label: 'Announcements', icon: Megaphone },
]

const operationsLinks: NavLinkItem[] = [
  { href: '/certificates', label: 'Certificates', icon: Award },
  { href: '/memory-vault', label: 'Memory Vault', icon: Archive },
  { href: '/handover', label: 'Leadership handover', icon: ArrowRightLeft },
  { href: '/venues', label: 'Venue booking', icon: Building2 },
  { href: '/equipment', label: 'Equipment', icon: Boxes },
  { href: '/budgets', label: 'Budgets & expenses', icon: Wallet },
  { href: '/sponsors', label: 'Sponsors', icon: Handshake },
  { href: '/mentorship', label: 'Mentorship', icon: GraduationCap },
]

const navGroups: NavGroup[] = [
  {
    id: 'clubs',
    label: 'Clubs',
    items: clubLinks,
    matches: (path) => path === '/clubs' || path.startsWith('/clubs/') || path.startsWith('/my-clubs'),
  },
  {
    id: 'community',
    label: 'Community',
    items: communityLinks,
    matches: (path) => communityLinks.some((link) => path.startsWith(link.href)),
  },
  {
    id: 'operations',
    label: 'Operations',
    items: operationsLinks,
    matches: (path) => operationsLinks.some((link) => path.startsWith(link.href)),
  },
]

const publicLinks = [
  { href: '/#features', label: 'Features' },
  { href: '/clubs', label: 'Clubs' },
  { href: '/events', label: 'Events' },
]

function navLinkClasses(active: boolean) {
  return `inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
    active ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
  }`
}

export function Header() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [openMenu, setOpenMenu] = useState<string | null>(null)
  const navRef = useRef<HTMLDivElement>(null)
  const accountRef = useRef<HTMLDivElement>(null)
  const accountMenuRef = useRef<HTMLDivElement>(null)
  const accountFocusEdge = useRef<'first' | 'last' | null>(null)

  const unreadQuery = useQuery({
    queryKey: ['notifications-unread-count'],
    queryFn: notificationsApi.unreadCount,
    enabled: !!user,
    refetchInterval: 30000,
  })
  const unreadCount = unreadQuery.data?.count || 0

  // Navigation closes any open menu, so a route change never leaves a panel floating.
  useEffect(() => {
    setOpenMenu(null)
    setMobileMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (openMenu !== 'account' || !accountFocusEdge.current) return
    const edge = accountFocusEdge.current
    accountFocusEdge.current = null
    focusMenuEdge(accountMenuRef.current, edge)
  }, [openMenu])

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (navRef.current?.contains(target) || accountRef.current?.contains(target)) return
      setOpenMenu(null)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      const trigger = document.querySelector<HTMLElement>(
        '[aria-haspopup="menu"][aria-expanded="true"]',
      )
      setOpenMenu(null)
      trigger?.focus()
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  const initials = (user?.displayName || user?.email || 'Student')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')

  const isActive = (href: string) =>
    location.pathname === href || (href !== '/dashboard' && location.pathname.startsWith(`${href}/`))

  const toggleMenu = (id: string) => setOpenMenu((current) => (current === id ? null : id))

  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-100 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80">
      <nav
        className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:h-[72px] lg:px-8"
        aria-label="Global"
      >
        {/* Logo */}
        <Link to="/" className="flex shrink-0 items-center gap-2.5" aria-label="CampusVerse Home">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-600">
            <svg
              className="h-5 w-5 text-white"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polygon points="12 2 2 7 12 12 22 7 12 2" />
              <polyline points="2 17 12 22 22 17" />
              <polyline points="2 12 12 17 22 12" />
            </svg>
          </div>
          <span className="hidden text-lg font-bold text-gray-900 sm:block">CampusVerse</span>
        </Link>

        {/* Center nav */}
        <div ref={navRef} className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {user ? (
            <>
              <Link to="/dashboard" className={navLinkClasses(location.pathname === '/dashboard')}>
                Dashboard
              </Link>

              {navGroups.slice(0, 1).map((group) => (
                <NavDropdown
                  key={group.id}
                  group={group}
                  open={openMenu === group.id}
                  active={group.matches(location.pathname)}
                  onToggle={() => toggleMenu(group.id)}
                />
              ))}

              <Link to="/events" className={navLinkClasses(isActive('/events'))}>
                Events
              </Link>

              {user.collegeAdmin && (
                <Link to="/admin" className={navLinkClasses(isActive('/admin'))}>
                  <ShieldCheck className="h-4 w-4" />
                  Admin
                </Link>
              )}

              {navGroups.slice(1).map((group) => (
                <NavDropdown
                  key={group.id}
                  group={group}
                  open={openMenu === group.id}
                  active={group.matches(location.pathname)}
                  onToggle={() => toggleMenu(group.id)}
                />
              ))}
            </>
          ) : (
            publicLinks.map((link) => (
              <Link key={link.href} to={link.href} className={navLinkClasses(false)}>
                {link.label}
              </Link>
            ))
          )}
        </div>

        {/* Right side */}
        <div className="flex shrink-0 items-center gap-1.5">
          {user ? (
            <>
              <Link
                to="/notifications"
                className="relative inline-flex items-center justify-center rounded-full p-2.5 text-gray-500 transition-colors hover:bg-gray-100 hover:text-primary-600"
                aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-500 px-1.5 text-[10px] font-bold text-white">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </Link>

              <div ref={accountRef} className="relative hidden lg:block">
                <button
                  type="button"
                  onClick={() => toggleMenu('account')}
                  onKeyDown={(event) => {
                    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
                    event.preventDefault()
                    const edge = event.key === 'ArrowDown' ? 'first' : 'last'
                    if (openMenu !== 'account') {
                      accountFocusEdge.current = edge
                      toggleMenu('account')
                    } else {
                      focusMenuEdge(accountMenuRef.current, edge)
                    }
                  }}
                  className="flex items-center gap-1.5 rounded-full p-1 pr-2 transition-colors hover:bg-gray-100"
                  aria-haspopup="menu"
                  aria-expanded={openMenu === 'account'}
                  aria-label="Account menu"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-600 text-sm font-bold text-white">
                    {initials || 'S'}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-gray-500 transition-transform ${
                      openMenu === 'account' ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {openMenu === 'account' && (
                  <div
                    ref={accountMenuRef}
                    role="menu"
                    onKeyDown={handleMenuKeyDown}
                    className="absolute right-0 top-full z-50 mt-2 w-64 rounded-2xl border border-gray-100 bg-white p-2 shadow-xl shadow-gray-900/5"
                  >
                    <div className="mb-1 border-b border-gray-100 px-3 py-2.5">
                      <p className="truncate text-sm font-semibold text-gray-900">{user.displayName}</p>
                      <p className="truncate text-xs text-gray-500">{user.email}</p>
                    </div>
                    <AccountLink href="/dashboard" label="Dashboard" icon={LayoutDashboard} />
                    {user.collegeAdmin && (
                      <AccountLink href="/admin" label="Admin dashboard" icon={ShieldCheck} />
                    )}
                    <AccountLink href="/profile" label="Profile settings" icon={UserRound} />
                    <AccountLink
                      href="/notifications"
                      label="Notifications"
                      icon={Bell}
                      badge={unreadCount > 0 ? unreadCount : undefined}
                    />
                    <div className="mt-1 border-t border-gray-100 pt-1">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setOpenMenu(null)
                          logout()
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-outline !px-4 !py-2 text-sm">
                Login
              </Link>
              <Link to="/register" className="btn-primary !px-4 !py-2 text-sm">
                Sign up
              </Link>
            </>
          )}

          {/* Mobile hamburger */}
          <button
            className="inline-flex items-center justify-center rounded-full p-2 text-gray-600 hover:bg-gray-100 lg:hidden"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-menu"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      {mobileMenuOpen && (
        <div id="mobile-menu" className="lg:hidden border-t border-gray-100 bg-white px-4 pb-6 pt-4">
          {user && (
            <div className="mb-4 flex items-center gap-3 rounded-2xl bg-gray-50 p-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-600 text-sm font-bold text-white">
                {initials || 'S'}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-gray-900">{user.displayName}</p>
                <p className="truncate text-xs text-gray-500">{user.email}</p>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-1">
            {user ? (
              <>
                <MobileLink href="/dashboard" label="Dashboard" icon={LayoutDashboard} active={location.pathname === '/dashboard'} />
                <p className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-gray-400">Clubs</p>
                {clubLinks.map((link) => (
                  <MobileLink key={link.href} {...link} active={isActive(link.href)} />
                ))}
                <MobileLink href="/events" label="Events" icon={Calendar} active={isActive('/events')} />
                {user.collegeAdmin && (
                  <MobileLink href="/admin" label="Admin dashboard" icon={ShieldCheck} active={isActive('/admin')} />
                )}
                <p className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-gray-400">Community</p>
                {communityLinks.map((link) => (
                  <MobileLink key={link.href} {...link} active={isActive(link.href)} />
                ))}
                <p className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-gray-400">Club operations</p>
                {operationsLinks.map((link) => (
                  <MobileLink key={link.href} {...link} active={isActive(link.href)} />
                ))}
              </>
            ) : (
              publicLinks.map((link) => (
                <Link
                  key={link.href}
                  to={link.href}
                  className="rounded-xl px-4 py-2.5 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-50"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {link.label}
                </Link>
              ))
            )}
          </div>

          <div className="mt-4 flex flex-col gap-2 border-t border-gray-100 pt-4">
            {user ? (
              <>
                <Link
                  to="/notifications"
                  className="btn-outline flex w-full items-center justify-between"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <span>Notifications</span>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-accent-500 px-2 py-0.5 text-xs font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </Link>
                <Link to="/profile" className="btn-ghost w-full" onClick={() => setMobileMenuOpen(false)}>
                  Profile settings
                </Link>
                <button
                  onClick={() => {
                    logout()
                    setMobileMenuOpen(false)
                  }}
                  className="btn-ghost w-full text-red-600"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-outline w-full" onClick={() => setMobileMenuOpen(false)}>
                  Login
                </Link>
                <Link to="/register" className="btn-primary w-full" onClick={() => setMobileMenuOpen(false)}>
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  )
}

function NavDropdown({
  group,
  open,
  active,
  onToggle,
}: {
  group: NavGroup
  open: boolean
  active: boolean
  onToggle: () => void
}) {
  const menuRef = useRef<HTMLDivElement>(null)
  const focusEdge = useRef<'first' | 'last' | null>(null)

  useEffect(() => {
    if (!open || !focusEdge.current) return
    const edge = focusEdge.current
    focusEdge.current = null
    focusMenuEdge(menuRef.current, edge)
  }, [open])

  return (
    <div className="relative">
      <button
        type="button"
        onClick={onToggle}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
          event.preventDefault()
          const edge = event.key === 'ArrowDown' ? 'first' : 'last'
          if (!open) {
            focusEdge.current = edge
            onToggle()
          } else {
            focusMenuEdge(menuRef.current, edge)
          }
        }}
        className={navLinkClasses(active)}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        {group.label}
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          ref={menuRef}
          role="menu"
          onKeyDown={handleMenuKeyDown}
          aria-label={group.label}
          className="absolute left-0 top-full z-50 mt-2 w-60 rounded-2xl border border-gray-100 bg-white p-2 shadow-xl shadow-gray-900/5"
        >
          {group.items.map((item) => (
            <Link
              key={item.href}
              to={item.href}
              role="menuitem"
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-primary-50 hover:text-primary-700"
            >
              <item.icon className="h-4 w-4 text-gray-400" />
              {item.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

function AccountLink({
  href,
  label,
  icon: Icon,
  badge,
}: {
  href: string
  label: string
  icon: LucideIcon
  badge?: number
}) {
  return (
    <Link
      to={href}
      role="menuitem"
      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
    >
      <Icon className="h-4 w-4 text-gray-400" />
      <span className="flex-1">{label}</span>
      {badge ? (
        <span className="rounded-full bg-accent-500 px-2 py-0.5 text-[10px] font-bold text-white">{badge}</span>
      ) : null}
    </Link>
  )
}

function menuItemElements(container: HTMLElement | null) {
  return Array.from(container?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])
}

function focusMenuEdge(container: HTMLElement | null, edge: 'first' | 'last') {
  const items = menuItemElements(container)
  const target = edge === 'first' ? items[0] : items[items.length - 1]
  target?.focus()
}

function handleMenuKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
  const items = menuItemElements(event.currentTarget)
  if (items.length === 0) return
  event.preventDefault()

  const current = items.indexOf(document.activeElement as HTMLElement)
  if (event.key === 'Home') {
    items[0].focus()
    return
  }
  if (event.key === 'End') {
    items[items.length - 1].focus()
    return
  }
  if (event.key === 'ArrowDown') {
    items[current < 0 ? 0 : (current + 1) % items.length].focus()
    return
  }
  items[current < 0 ? items.length - 1 : (current - 1 + items.length) % items.length].focus()
}

function MobileLink({
  href,
  label,
  icon: Icon,
  active,
}: {
  href: string
  label: string
  icon: LucideIcon
  active: boolean
}) {
  return (
    <Link
      to={href}
      className={`flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
        active ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50'
      }`}
    >
      <Icon className="h-4 w-4" />
      {label}
    </Link>
  )
}
