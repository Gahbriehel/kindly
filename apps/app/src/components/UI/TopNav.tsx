"use client";

import {
  memo,
  useEffect,
  useState,
  useRef,
  useSyncExternalStore,
  type JSX,
} from "react";
import { usePathname } from "next/navigation";
import { navLinks } from "@/src/helpers/navLinks";
import { useAppSelector } from "../../hooks/useAppSelector";
import { useLogoutMutation } from "../../hooks/useAuthQuery";
import {
  FiMenu,
  FiBell,
  FiChevronDown,
  FiUser,
  FiLogOut,
  FiHelpCircle,
  FiPlayCircle,
  FiRefreshCw,
} from "react-icons/fi";
import Link from "next/link";
import { capitalizeFirstLetter } from "@/src/helpers/capitalizeFirstLetter";
import { useTours } from "../../hooks/useTours";
import { canTakeTour, tourForPath } from "@/src/helpers/tours";

const subscribeNever = () => () => {};

export const TopNav = memo(function TopNav({
  onMenuClick,
}: {
  onMenuClick?: () => void;
}): JSX.Element {
  const pathname = usePathname();
  const { user } = useAppSelector((state) => state.auth);
  // False on the server and during hydration, true afterwards, so the
  // persisted user isn't rendered until the client has hydrated.
  const mounted = useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const { mutate: logoutMutation } = useLogoutMutation();
  const { start: startTours, restartAll } = useTours();
  // Every page with a tour gets its own "?" to replay it.
  const pageTour = tourForPath(pathname);
  const canReplayPageTour = !!pageTour && canTakeTour(pageTour, user);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const currentNav = navLinks.find((link) => pathname.startsWith(link.href));
  const title = currentNav?.title || "Dashboard";

  const handleLogout = () => {
    setIsDropdownOpen(false);
    logoutMutation();
  };

  return (
    <header className="sticky top-0 z-30 flex h-20 w-full shrink-0 items-center justify-between border-b border-gray-200 dark:border-slate-800 bg-white dark:bg-theme-surface px-4 sm:px-6 transition-colors duration-200">
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:text-slate-400 dark:hover:bg-slate-800 sm:hidden transition-colors"
          aria-label="Open Menu"
        >
          <FiMenu className="size-6" />
        </button>
        <h1 className="text-xl font-semibold text-gray-900 dark:text-slate-100 min-w-fit">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-2 sm:gap-4">
        {canReplayPageTour && pageTour && (
          <button
            type="button"
            data-tour="help"
            onClick={() => startTours([pageTour.id])}
            title={`Replay the ${pageTour.label.toLowerCase()}`}
            aria-label={`Replay the ${pageTour.label.toLowerCase()}`}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <FiHelpCircle className="size-5" />
          </button>
        )}
        <button className="relative flex h-10 w-10 items-center justify-center text-gray-500 hover:bg-gray-100 rounded-full dark:text-slate-400 dark:hover:bg-slate-800 transition-colors">
          <FiBell className="size-5" />
          <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-theme-primary ring-2 ring-white dark:ring-theme-surface"></span>
        </button>

        {/* Profile Dropdown Container */}
        <div className="relative" ref={dropdownRef}>
          <button
            data-tour="profile-menu"
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="flex items-center gap-2 px-3 py-2 rounded-xl transition-all duration-200 hover:bg-gray-100 dark:hover:bg-slate-800 group cursor-pointer border border-transparent bg-transparent focus:outline-none"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-theme-primary/20 text-theme-primary transition-transform duration-200 group-hover:scale-105">
              <p className="text-sm font-bold uppercase">
                {mounted && user?.firstName ? user.firstName.charAt(0) : ""}
              </p>
            </div>
            <div className="hidden sm:flex flex-col items-start">
              <p className="text-sm font-semibold text-gray-900 dark:text-slate-100">
                {mounted
                  ? `${user?.firstName || ""} ${user?.lastName || ""}`
                  : ""}
              </p>
              <p className="text-xs text-gray-900 dark:text-slate-100">
                {capitalizeFirstLetter(mounted ? `${user?.role || ""}` : "")}
              </p>
            </div>
            <div className="hidden sm:flex flex-col items-start"></div>
            <FiChevronDown className="hidden sm:block size-4 text-gray-400 dark:text-slate-500 transition-transform duration-200 group-hover:text-gray-600 dark:group-hover:text-slate-400" />
          </button>

          {/* Dropdown Menu */}
          {isDropdownOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-gray-100 dark:border-slate-800 bg-white dark:bg-theme-surface p-2 ring-1 ring-black/5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              {/* Header Info */}
              <div className="px-3 py-2.5">
                <p className="text-sm font-semibold text-gray-900 dark:text-slate-100">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="text-xs text-gray-500 dark:text-slate-400 truncate">
                  {user?.email}
                </p>
                {user?.company?.subscriptionTier && (
                  <span className="mt-1.5 inline-block rounded-full bg-gradient-to-r from-theme-primary/10 to-indigo-500/10 dark:from-theme-primary/20 dark:to-indigo-500/20 px-2.5 py-0.5 text-[0.65rem] font-bold text-theme-primary uppercase">
                    {user.company.subscriptionTier} Plan
                  </span>
                )}
              </div>

              <div className="my-1.5 border-t border-gray-100 dark:border-slate-800/80" />

              {/* Action Links */}
              <div className="space-y-0.5">
                <Link
                  href="/profile"
                  onClick={() => setIsDropdownOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-gray-600 dark:text-slate-300 hover:bg-theme-primary/5 dark:hover:bg-slate-800 hover:text-theme-primary transition-colors"
                >
                  <FiUser className="size-4 shrink-0" />
                  View Profile
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setIsDropdownOpen(false);
                    startTours(["topnav"]);
                  }}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-gray-600 transition-colors hover:bg-theme-primary/5 hover:text-theme-primary dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <FiPlayCircle className="size-4 shrink-0" />
                  App tour
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsDropdownOpen(false);
                    void restartAll().catch(() => undefined);
                  }}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-gray-600 transition-colors hover:bg-theme-primary/5 hover:text-theme-primary dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <FiRefreshCw className="size-4 shrink-0" />
                  Restart all tutorials
                </button>
              </div>

              <div className="my-1.5 border-t border-gray-100 dark:border-slate-800/80" />

              {/* Logout Button */}
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors text-left cursor-pointer"
              >
                <FiLogOut className="size-4 shrink-0" />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
});
