'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Bell, ChevronDown, Menu, Search, ShoppingCart, UserCircle2, X,
} from 'lucide-react';
import ThemeToggle from '@/components/layout/ThemeToggle';
import { useAuthStore } from '@/lib/hooks/use-auth-store';
import { notificationsApi } from '@/lib/api/services';
import { shortAddress } from '@/lib/utils';

const CATEGORIES = [
  { title: 'Creative Arts', items: ['Photography', 'Makeup Artistry', 'Fashion Design', 'Nail Technology'] },
  { title: 'Craft & Trade', items: ['Tailoring', 'Hairstyling', 'Wig Making', 'Leatherwork'] },
  { title: 'Food & Hospitality', items: ['Baking', 'Cake Design', 'Catering', 'Food Business'] },
];

const MAIN_NAV_LINKS = [
  { label: 'Courses', href: '/courses' },
  { label: 'Teach on SorobanLard', href: '/teach' },
  { label: 'Team Plans', href: '/teams' },
];

const MOBILE_ACCOUNT_LINKS = [
  { label: 'Dashboard', href: '/dashboard' },
  { label: 'My Courses', href: '/dashboard/my-courses' },
  { label: 'Wishlist', href: '/dashboard/wishlist' },
  { label: 'Progress', href: '/dashboard/progress' },
  { label: 'Profile', href: '/dashboard/profile' },
  { label: 'Notifications', href: '/notifications' },
  { label: 'Cart', href: '/dashboard/courses' },
];

function categoryHref(name: string) {
  return `/categories/${name.toLowerCase().replace(/\s+/g, '-')}`;
}

export function TopBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { isConnected, user, address } = useAuthStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [isElevated, setIsElevated] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const headerRef = useRef<HTMLElement>(null);
  const mobileButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setIsElevated(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    const refreshCount = async () => {
      try {
        const response = await notificationsApi.list({ unreadOnly: true });
        setUnreadCount(response.data.length);
      } catch {
        setUnreadCount(0);
      }
    };

    refreshCount();
    window.addEventListener('sorobanlard:notifications-updated', refreshCount);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('sorobanlard:notifications-updated', refreshCount as EventListener);
    };
  }, []);

  const avatarText = useMemo(() => {
    if (user?.name) return user.name.slice(0, 1).toUpperCase();
    if (address) return shortAddress(address).slice(0, 1).toUpperCase();
    return 'H';
  }, [address, user?.name]);

  const closeMobileMenu = useCallback(() => setMobileOpen(false), []);

  // Close the mobile menu on Escape or on pointer-down outside the header,
  // and return focus to the menu button after an Escape close.
  useEffect(() => {
    if (!mobileOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMobileMenu();
        mobileButtonRef.current?.focus();
      }
    };

    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (headerRef.current && !headerRef.current.contains(target)) {
        closeMobileMenu();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [mobileOpen, closeMobileMenu]);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const q = query.trim();
    if (q) {
      router.push(`/search?q=${encodeURIComponent(q)}`);
      closeMobileMenu();
    }
  };

  return (
    <header ref={headerRef} className={`sticky top-0 z-40 border-b border-[#3C3489] bg-[#26215C] text-white transition-shadow ${
      isElevated ? 'shadow-[0_6px_20px_rgba(38,33,92,0.35)]' : 'shadow-none'
    }`}>
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-3 px-3 sm:px-5 lg:gap-5">
        <button
          ref={mobileButtonRef}
          type="button"
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-white hover:bg-[#3C3489] lg:hidden"
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X aria-hidden="true" className="h-5 w-5" /> : <Menu aria-hidden="true" className="h-5 w-5" />}
        </button>

        <Link href="/" className="shrink-0 font-display text-xl font-semibold tracking-tight text-white">
          SorobanLard
        </Link>

        <div className="relative hidden lg:block">
          <button
            type="button"
            className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-white hover:bg-[#3C3489]"
            aria-expanded={categoriesOpen}
            onClick={() => setCategoriesOpen((prev) => !prev)}
          >
            Categories
            <ChevronDown aria-hidden="true" className={`h-4 w-4 transition-transform ${categoriesOpen ? 'rotate-180' : ''}`} />
          </button>

          {categoriesOpen && (
            <div className="absolute left-0 top-12 grid w-[620px] grid-cols-3 gap-4 rounded-2xl border border-[#D3D0F2] bg-white p-4 text-[#26215C] shadow-lg">
              {CATEGORIES.map((group) => (
                <div key={group.title}>
                  <p className="mb-2 text-sm font-semibold">{group.title}</p>
                  <ul className="space-y-1">
                    {group.items.map((item) => (
                      <li key={item}>
                        <button
                          type="button"
                          className="w-full rounded-md px-2 py-1.5 text-left text-sm text-[#26215C] hover:bg-[#EEEDFE]"
                        >
                          {item}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>

        <form
          onSubmit={handleSearch}
          className="mx-auto hidden w-full max-w-2xl items-center rounded-full border border-[#3C3489] bg-white px-4 py-2 lg:flex"
        >
          <Search aria-hidden="true" className="h-4 w-4 text-[#3C3489]" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Search for courses, skills, and instructors"
            placeholder="Search for courses, skills, and instructors"
            className="ml-2 w-full bg-transparent text-sm text-[#26215C] placeholder:text-[#6B66A6] focus:outline-none"
          />
        </form>

        <div className="ml-auto hidden items-center gap-2 lg:flex">
          <ThemeToggle />
          {!isConnected ? (
            <>
              <Link href="/login" className="rounded-lg px-4 py-2 text-sm font-medium text-white hover:bg-[#3C3489]">
                Login
              </Link>
              <Link href="/signup" className="rounded-lg bg-[#7F77DD] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3C3489]">
                Signup
              </Link>
            </>
          ) : (
            <>
              <Link href="/notifications" className="relative inline-flex h-11 w-11 items-center justify-center rounded-lg text-white hover:bg-[#3C3489]" aria-label="Notifications">
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-[#7F77DD] px-1 text-[10px] font-semibold text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Link>
              <Link href="/dashboard/courses" className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-white hover:bg-[#3C3489]" aria-label="Cart">
                <ShoppingCart className="h-5 w-5" />
              </Link>
              <Link href="/dashboard/courses" className="flex items-center gap-2 rounded-full bg-[#3C3489] px-2 py-1.5 pr-3 text-sm font-medium hover:bg-[#7F77DD]">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#7F77DD] text-xs font-semibold text-white">
                  {avatarText}
                </span>
                <span className="max-w-24 truncate">{user?.name ?? shortAddress(address ?? '')}</span>
              </Link>
            </>
          )}
        </div>

        <div className="ml-2 flex items-center gap-2 lg:ml-auto lg:hidden">
          <ThemeToggle />
          {isConnected ? (
            <Link href="/dashboard/courses" aria-label="Account" className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#3C3489] text-white hover:bg-[#7F77DD]">
              <UserCircle2 className="h-5 w-5" />
            </Link>
          ) : (
            <Link href="/login" className="rounded-lg bg-[#7F77DD] px-3 py-2 text-sm font-semibold text-white">
              Login
            </Link>
          )}
        </div>
      </div>

      {mobileOpen && (
        <div
          id="topbar-mobile-menu"
          className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-[#3C3489] bg-[#26215C] px-4 pb-4 pt-3 lg:hidden"
        >
          <form onSubmit={handleSearch} role="search" aria-label="Course search" className="mb-3 flex items-center rounded-full border border-[#3C3489] bg-white px-4 py-2.5">
            <Search className="h-4 w-4 text-[#3C3489]" aria-hidden="true" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search courses"
              placeholder="Search courses"
              className="ml-2 w-full bg-transparent text-sm text-[#26215C] placeholder:text-[#6B66A6] focus:outline-none"
            />
          </form>

          <nav aria-label="Mobile main navigation" className="mb-3 grid grid-cols-1 gap-1">
            {MAIN_NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={closeMobileMenu}
                className="flex min-h-[44px] items-center rounded-lg px-3 py-2.5 text-sm font-medium text-white hover:bg-[#3C3489]"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="rounded-xl bg-[#3C3489]/40 p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#EEEDFE]">Categories</p>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.flatMap((group) => group.items).map((item) => (
                <Link
                  key={item}
                  href={categoryHref(item)}
                  onClick={closeMobileMenu}
                  className="min-h-11 rounded-full bg-[#EEEDFE] px-4 py-2 text-sm font-medium text-[#26215C] hover:bg-white"
                >
                  {item}
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2">
            {!isConnected ? (
              <>
                <Link href="/login" aria-current={pathname === '/login' ? 'page' : undefined} className="flex min-h-11 items-center justify-center rounded-lg border border-[#7F77DD] px-4 py-2 text-center text-sm font-medium text-white">
                  Login
                </Link>
                <Link href="/signup" onClick={closeMobileMenu} className="flex min-h-[44px] items-center justify-center rounded-lg bg-[#7F77DD] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#3C3489]">
                  Signup
                </Link>
              </>
            ) : (
              <>
                <p className="px-1 pt-1 text-xs font-semibold uppercase tracking-wide text-[#EEEDFE]">Your account</p>
                {MOBILE_ACCOUNT_LINKS.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={closeMobileMenu}
                    className="flex min-h-[44px] items-center rounded-lg border border-[#3C3489] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#3C3489]"
                  >
                    {link.label}
                    {link.href === '/notifications' && unreadCount > 0 && (
                      <span className="ml-auto flex min-h-5 min-w-5 items-center justify-center rounded-full bg-[#7F77DD] px-1 text-[10px] font-semibold text-white">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </Link>
                ))}
                <Link href="/dashboard/settings" onClick={closeMobileMenu} className="flex min-h-[44px] items-center justify-center rounded-lg bg-[#7F77DD] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#3C3489]">
                  My Account
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
