"use client"

import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs"
import { useEffect, useId, useRef, useState } from "react"
import { ArrowUpRight, CreditCard, LogIn, Menu, UserPlus, X } from "lucide-react"
import Link from "next/link"

import { BrandMark } from "@/components/landing/brand-mark"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const navigation = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#features", label: "Features" },
  { href: "#pricing", label: "Pricing" },
]

function SiteHeader() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const menuId = useId()
  const menuRef = useRef<HTMLDivElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!isMenuOpen) return

    const closeAtDesktop = window.matchMedia("(min-width: 768px)")

    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return

      setIsMenuOpen(false)
      menuButtonRef.current?.focus()
    }

    function handleOutsidePointer(event: PointerEvent) {
      const target = event.target

      if (!(target instanceof Node)) return
      if (menuRef.current?.contains(target)) return
      if (menuButtonRef.current?.contains(target)) return

      setIsMenuOpen(false)
    }

    function handleViewportChange(event: MediaQueryListEvent) {
      if (event.matches) setIsMenuOpen(false)
    }

    document.addEventListener("keydown", handleEscape)
    document.addEventListener("pointerdown", handleOutsidePointer)
    closeAtDesktop.addEventListener("change", handleViewportChange)

    return () => {
      document.removeEventListener("keydown", handleEscape)
      document.removeEventListener("pointerdown", handleOutsidePointer)
      closeAtDesktop.removeEventListener("change", handleViewportChange)
    }
  }, [isMenuOpen])

  function closeMenu() {
    setIsMenuOpen(false)
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#e8ddfc]/75 bg-[#fdfcff]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-[4.5rem] w-full max-w-[1200px] items-center justify-between px-5 sm:px-8 lg:px-10">
        <Link
          aria-label="SpeakEasy home"
          className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7c3aed] focus-visible:ring-offset-4 focus-visible:ring-offset-[#fdfcff]"
          href="/"
        >
          <BrandMark />
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center rounded-full border border-[#e8ddfc]/80 bg-white/70 p-1 shadow-[0_8px_30px_rgba(67,36,97,0.06)] md:flex"
        >
          {navigation.map((item) => (
            <a
              className="rounded-full px-4 py-2 text-sm font-medium text-[#675e72] transition-colors hover:bg-[#f2eafe] hover:text-[#18131f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7c3aed]"
              href={item.href}
              key={item.href}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Show when="signed-out">
            <SignInButton mode="modal">
              <button
                type="button"
                className="inline-flex h-11 items-center justify-center rounded-full px-3.5 text-sm font-semibold text-[#5d5267] transition-colors hover:bg-[#f2eafe] hover:text-[#18131f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7c3aed]"
              >
                Sign in
              </button>
            </SignInButton>
            <SignUpButton mode="modal">
              <button
                type="button"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "group h-11 rounded-full border-0 bg-[#6d28d9] px-5 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(109,40,217,0.24)] transition-[transform,background-color,box-shadow] hover:-translate-y-0.5 hover:bg-[#5b21b6] hover:shadow-[0_14px_28px_rgba(109,40,217,0.3)] focus-visible:ring-[#7c3aed]/40",
                )}
              >
                Sign up free
                <ArrowUpRight
                  aria-hidden="true"
                  className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </button>
            </SignUpButton>
          </Show>

          <Show when="signed-in">
            <Link
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full px-3.5 text-sm font-semibold text-[#5d5267] transition-colors hover:bg-[#f2eafe] hover:text-[#18131f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7c3aed]"
              href="/billing"
            >
              <CreditCard aria-hidden="true" className="size-4" />
              Billing
            </Link>
            <a
              className={cn(
                buttonVariants({ size: "lg" }),
                "group h-11 rounded-full border-0 bg-[#6d28d9] px-5 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(109,40,217,0.24)] transition-[transform,background-color,box-shadow] hover:-translate-y-0.5 hover:bg-[#5b21b6] hover:shadow-[0_14px_28px_rgba(109,40,217,0.3)] focus-visible:ring-[#7c3aed]/40",
              )}
              href="/studio"
            >
              Start creating
              <ArrowUpRight
                aria-hidden="true"
                className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </a>
            <div className="ml-1 flex size-11 items-center justify-center rounded-full border border-[#e8ddfc] bg-white shadow-sm">
              <UserButton
                appearance={{ elements: { avatarBox: "size-8" } }}
                showName={false}
              />
            </div>
          </Show>
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <Show when="signed-in">
            <div className="flex size-11 items-center justify-center rounded-full border border-[#e8ddfc] bg-white shadow-sm">
              <UserButton
                appearance={{ elements: { avatarBox: "size-8" } }}
                showName={false}
              />
            </div>
          </Show>
          <button
            aria-controls={menuId}
            aria-expanded={isMenuOpen}
            className="inline-flex size-11 items-center justify-center rounded-full border border-[#e8ddfc] bg-white text-[#18131f] shadow-sm transition-colors hover:bg-[#f2eafe] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7c3aed] focus-visible:ring-offset-2"
            onClick={() => setIsMenuOpen((open) => !open)}
            ref={menuButtonRef}
            type="button"
          >
            <span className="sr-only">
              {isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            </span>
            {isMenuOpen ? (
              <X aria-hidden="true" className="size-5" />
            ) : (
              <Menu aria-hidden="true" className="size-5" />
            )}
          </button>
        </div>
      </div>

      {isMenuOpen ? (
        <div
          className="absolute inset-x-0 top-full border-b border-[#e8ddfc] bg-[#fdfcff]/98 px-5 pb-5 pt-2 shadow-[0_20px_40px_rgba(54,31,78,0.12)] backdrop-blur-xl md:hidden"
          id={menuId}
          ref={menuRef}
        >
          <nav
            aria-label="Mobile navigation"
            className="mx-auto flex max-w-[1200px] flex-col gap-1"
          >
            {navigation.map((item) => (
              <a
                className="rounded-xl px-4 py-3 text-base font-semibold text-[#504758] transition-colors hover:bg-[#f2eafe] hover:text-[#18131f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7c3aed]"
                href={item.href}
                key={item.href}
                onClick={closeMenu}
              >
                {item.label}
              </a>
            ))}

            <Show when="signed-out">
              <div className="mt-3 grid gap-2 border-t border-[#e8ddfc] pt-4">
                <SignInButton mode="modal">
                  <button
                    type="button"
                    onClick={closeMenu}
                    className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-[#d9cceb] bg-white px-5 text-base font-semibold text-[#4f4459] transition-colors hover:bg-[#f2eafe] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7c3aed]"
                  >
                    <LogIn aria-hidden="true" className="size-4" />
                    Sign in
                  </button>
                </SignInButton>
                <SignUpButton mode="modal">
                  <button
                    type="button"
                    onClick={closeMenu}
                    className={cn(
                      buttonVariants({ size: "lg" }),
                      "group h-12 w-full rounded-full border-0 bg-[#6d28d9] px-5 text-base font-semibold text-white shadow-[0_10px_24px_rgba(109,40,217,0.22)] hover:bg-[#5b21b6] focus-visible:ring-[#7c3aed]/40",
                    )}
                  >
                    <UserPlus aria-hidden="true" className="size-4" />
                    Sign up free
                    <ArrowUpRight
                      aria-hidden="true"
                      className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    />
                  </button>
                </SignUpButton>
              </div>
            </Show>

            <Show when="signed-in">
              <Link
                className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-[#d9cceb] bg-white px-5 text-base font-semibold text-[#4f4459] transition-colors hover:bg-[#f2eafe] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7c3aed]"
                href="/billing"
                onClick={closeMenu}
              >
                <CreditCard aria-hidden="true" className="size-4" />
                Billing
              </Link>
              <a
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "group mt-2 h-12 w-full rounded-full border-0 bg-[#6d28d9] px-5 text-base font-semibold text-white shadow-[0_10px_24px_rgba(109,40,217,0.22)] hover:bg-[#5b21b6] focus-visible:ring-[#7c3aed]/40",
                )}
                href="/studio"
                onClick={closeMenu}
              >
                Start creating
                <ArrowUpRight
                  aria-hidden="true"
                  className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </a>
            </Show>
          </nav>
        </div>
      ) : null}
    </header>
  )
}

export { SiteHeader }
