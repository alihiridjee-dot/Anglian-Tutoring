import { StudentGuide } from "@/components/StudentGuide";
import { DemoTour } from "@/components/demo/DemoTour";
import { startDemoTour, TOUR_START_PATH } from "@/lib/demo/tourSteps";
import { Link, useNavigate, useRouter, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  GraduationCap,
  LogOut,
  BookMarked,
  ListChecks,
  Video,
  ClipboardList,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Compass,
  MessagesSquare,
  Menu,
  X,
} from "lucide-react";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { useRoles } from "@/hooks/useRole";
import { useSignOut } from "@/hooks/useSignOut";
import { useViewer } from "@/hooks/useViewer";
import { isDemoMode, getDemoRole } from "@/lib/auth/session";
import { DEMO_STUDENT_NAME, DEMO_PARENT_NAME } from "@/lib/demo/studentDemo";
import { useEnrolments } from "@/hooks/data/useEnrolments";
import { useAvatarUrl } from "@/hooks/data/useAvatar";
import { useChatUnread } from "@/hooks/data/useChat";
import { NotificationBell } from "@/components/NotificationBell";
import { CourseBadge } from "@/components/CourseBadge";
import { HeaderSubjectToggle } from "@/components/HeaderSubjectToggle";
import { followsSubject } from "@/lib/shell/subjectPages";
import { UserMenu } from "@/components/UserMenu";
import { HeaderLiveButton } from "@/components/live/HeaderLiveButton";
import { GlobalSearchDialog } from "@/components/search/GlobalSearchDialog";
import { SidebarSearchButton } from "@/components/search/SidebarSearchButton";
import { resolveInitials } from "@/lib/profile/displayName";
import { buildAuthedNav } from "@/lib/shell/nav";
import { SIDEBAR_LABEL_CLASS as labelClass } from "@/components/sidebarLabel";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { pageAbove } from "@/lib/shell/returnSpot";

/**
 * The showcase sidebar. It must stay inside `/demo/*`, or a click lands on a
 * guarded route and bounces the visitor to `/auth`, so these entries carry the
 * demo paths and are kept separate from the real authenticated nav in
 * `@/lib/shell/nav`. The parent showcase mirrors the live Parent Portal: Portal only,
 * none of the student learning sections.
 */
const demoStudentNav = [
  { to: "/demo/student/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/demo/student/planner", label: "Planner", icon: Compass },
  { to: "/demo/student/curriculum", label: "Curriculum", icon: BookMarked },
  { to: "/demo/student/homework", label: "Tasks & Grades", icon: ClipboardList },
  { to: "/demo/student/live", label: "Live Sessions", icon: Video },
  { to: "/demo/student/mcqs", label: "MCQs", icon: ListChecks },
  { to: "/demo/student/messages", label: "Messages", icon: MessagesSquare },
] as const;

const demoParentNav = [
  { to: "/demo/parent/dashboard", label: "Parent Portal", icon: LayoutDashboard },
] as const;

/**
 * Each page's colour in the sidebar, keyed by the last part of its route so the
 * showcase's `/demo/*` entries share it. Anything unlisted is slate.
 */
const NAV_TINT: Record<string, string> = {
  dashboard: "tint-primary",
  tutor: "tint-primary",
  "parent-dashboard": "tint-primary",
  planner: "tint-amber",
  curriculum: "tint-emerald",
  homework: "tint-rose",
  live: "tint-chem",
  mcqs: "tint-accent",
  messages: "tint-phys",
  billing: "tint-emerald",
};
/** Where the sidebar's pill last stood, so the next page's pill slides from there. */
let lastPill: { y: number; tint: string } | null = null;
const navTint = (to: string) => NAV_TINT[to.split("/").pop() ?? ""] ?? "tint-slate";

export function AppLayout({ title, children }: { title: string; children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { isTutor, email } = useRoles();
  const { role: profileRole, displayName: profileName, avatarPath } = useEnrolments();
  // The guard already knows a parent is a parent. Waiting on the profile query
  // drew the student sidebar first and swapped it a moment later, on every hard
  // load of the Portal.
  const viewer = useViewer();
  const userRole = profileRole ?? (viewer?.appRole === "parent" ? "parent" : null);
  // The bucket is private, so the header avatar is a short-lived signed URL
  // rather than a stored one. Null path — the showcase, or nobody's photo —
  // never issues a request.
  const avatarUrl = useAvatarUrl(avatarPath);
  const navigate = useNavigate();
  const router = useRouter();
  const signOut = useSignOut();
  const [searchOpen, setSearchOpen] = useState(false);
  // The phone drawer. Below `md`, on a phone turned sideways, and on any touch
  // screen such as a tablet (see `rail:` and `drawer:` in styles.css), the
  // sidebar has no hover to expand on, so it
  // slides in from the left instead and is dismissed by the backdrop, Escape,
  // its own close button, or simply arriving somewhere.
  const [navOpen, setNavOpen] = useState(false);
  const { data: unreadMessages = 0 } = useChatUnread();
  const messagesHome = userRole === "parent" ? "/parent-dashboard" : "/messages";

  useEffect(() => {
    setNavOpen(false);
  }, [pathname]);

  useBodyScrollLock(navOpen);
  useEffect(() => {
    if (!navOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNavOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [navOpen]);

  // ⌘K / Ctrl+K opens search from anywhere in the app. Bound on the window
  // rather than the sidebar button so it works while focus is in a page form,
  // and the default (Chrome's address-bar search) is suppressed.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Derived from the pathname, so it tracks navigation with no state to go
  // stale and nothing to clear on the way out.
  const isDemo = isDemoMode();
  const demoRole = getDemoRole();

  const handleExitDemo = () => {
    // Nothing to tear down: the showcase holds no session and no cached rows.
    navigate({ to: "/" });
  };

  // Real sessions derive their nav per persona from the single source of truth
  // in @/lib/shell/nav, where a parent's sidebar is *typed* to exclude the student
  // learning sections. The demo showcase keeps its own /demo/* entries.
  const nav = isDemo
    ? demoRole === "parent"
      ? demoParentNav
      : demoStudentNav
    : buildAuthedNav({ isTutor, role: userRole });

  // The sidebar's two moving layers (`.side-pill`, `.side-wash` in styles.css).
  // The pill is one element that slides to the page you are on, so its spot is
  // measured from that row; the wash follows the mouse the same way.
  const railRef = useRef<HTMLElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const washRef = useRef<HTMLSpanElement>(null);
  const activeNav = nav.find(({ to }) => pathname === to || pathname.startsWith(to + "/"));
  useLayoutEffect(() => {
    const pill = pillRef.current;
    const row = railRef.current?.querySelector<HTMLElement>('.side-row[data-active="true"]');
    if (!pill || !row) return;
    const y = row.offsetTop;
    if (!pill.dataset.ready) {
      // Every route draws its own AppLayout, so this is a new pill. Start it
      // where the last page's pill stood, in that page's colour, and commit
      // that before the slide is switched on: it then glides across pages.
      pill.style.transform = `translateY(${lastPill?.y ?? y}px)`;
      if (lastPill) pill.style.setProperty("--tint", lastPill.tint);
      pill.dataset.ready = "true";
      void pill.offsetWidth;
      pill.dataset.slide = "true";
    }
    pill.style.transform = `translateY(${y}px)`;
    pill.style.removeProperty("--tint");
    lastPill = { y, tint: getComputedStyle(row).getPropertyValue("--tint") };
  }, [pathname, nav.length]);
  const onRailOver = (e: MouseEvent<HTMLElement>) => {
    const wash = washRef.current;
    if (!wash) return;
    const row = (e.target as HTMLElement).closest<HTMLElement>(".side-row");
    if (!row) {
      // The gaps between rows are the rail itself: keep the wash where it is
      // rather than blink. Anything else (the logo, Sign out) puts it away.
      if (e.target !== e.currentTarget) delete wash.dataset.on;
      return;
    }
    wash.style.transform = `translateY(${row.offsetTop}px)`;
    wash.style.setProperty("--tint", getComputedStyle(row).getPropertyValue("--tint"));
    wash.dataset.on = "true";
  };

  // The showcase has no account, so its avatar comes from the fixture persona
  // rather than a signed-in profile.
  const initials = isDemo
    ? (demoRole === "parent" ? DEMO_PARENT_NAME : DEMO_STUDENT_NAME).slice(0, 2).toUpperCase()
    : resolveInitials(profileName, email);

  // Back follows the tab's history, landing on what was clicked (returnSpot).
  // When this is the first page in the tab there is nothing behind it, and the
  // arrow goes up a level instead of off the site; home has nothing above.
  const location = useRouterState({ select: (s) => s.location });
  const firstInTab = location.state.__TSR_index === 0;
  const above = firstInTab ? pageAbove(location, nav[0].to) : null;
  const goBack = () => {
    if (!firstInTab) router.history.back();
    else if (above) navigate({ href: above });
  };

  // The live "Join" pill in the ribbon is a student affordance — tutors run
  // sessions and parents don't attend, so it only shows in a student context.
  const isStudentContext = isDemo ? demoRole === "student" : !isTutor && userRole !== "parent";
  // The subject slider, only where the page follows it (see subjectPages).
  const showSubjectSlider = isStudentContext && followsSubject(pathname);

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/*
       * The sidebar rests as an icon rail and expands on hover to reveal the
       * labels. Only this placeholder occupies layout width — the rail itself is
       * absolutely positioned and *overlays* the page as it widens, so hovering
       * never reflows the content beside it. A touch screen can't hover, so it
       * never gets the rail: a tablet has the phone's drawer instead.
       * The placeholder is pinned to the screen and the rail scrolls inside it,
       * so the links stay in reach however far down the page you are, and a
       * short page can't cut the bottom of the rail off. Being sticky makes it
       * a stacking context, so it carries the rail's z-index itself.
       */}
      <div className="relative w-0 shrink-0 rail:sticky rail:top-0 rail:z-50 rail:h-dvh rail:w-20 rail:self-start">
        {/* Phone only: the tap-to-close backdrop behind the open drawer. Sits
            under the drawer (z-50) and over the ribbon and header. */}
        {navOpen && (
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setNavOpen(false)}
            className="bg-primary-deep/40 fixed inset-0 z-45 cursor-pointer rail:hidden"
          />
        )}
        {/* Above the demo ribbon (z-40) and the sticky header (z-30), both of
            which the expanded rail passes in front of. Below `md`, and on a
            phone turned sideways, the same element is a fixed drawer: full
            labels, slid off-screen and made `invisible` (so it leaves the tab
            order) until opened. A fixed layer misses the body's notch padding,
            so the drawer widens and pads by the left inset itself. */}
        <aside
          id="app-sidebar"
          ref={railRef}
          onMouseOver={onRailOver}
          onMouseLeave={() => delete washRef.current?.dataset.on}
          className={`group/sidebar scroll-none fixed inset-y-0 left-0 z-50 flex w-[calc(15rem+env(safe-area-inset-left))] flex-col gap-1 overflow-y-auto overflow-x-hidden overscroll-contain bg-sidebar shadow-[8px_0_28px_-18px_var(--primary-deep)] py-5 pr-3 pl-[calc(0.75rem+env(safe-area-inset-left))] pb-[calc(1.25rem+env(safe-area-inset-bottom))] transition-[width,box-shadow,transform,visibility] duration-200 ease-out motion-reduce:transition-none rail:absolute rail:w-20 rail:translate-x-0 rail:pl-3 rail:pb-5 rail:hover:w-60 rail:hover:shadow-2xl ${
            navOpen ? "translate-x-0 shadow-2xl" : "drawer:invisible drawer:-translate-x-full"
          }`}
        >
          <span
            ref={washRef}
            aria-hidden
            className="side-wash right-3 left-[calc(0.75rem+env(safe-area-inset-left))] rail:left-3"
          />
          <span
            ref={pillRef}
            aria-hidden
            data-on={activeNav ? "true" : undefined}
            className={`side-pill right-3 left-[calc(0.75rem+env(safe-area-inset-left))] rail:left-3 ${
              activeNav ? navTint(activeNav.to) : ""
            }`}
          />
          <div className="mb-6 flex items-center justify-between gap-2">
            {/* Signed in, the logo is the way home: this role's dashboard, the
                sidebar's first entry. The showcase keeps it as the way out. */}
            <Link
              to={isDemo ? "/" : nav[0].to}
              className="wordmark flex min-w-0 items-center gap-2 px-2"
            >
              <span className="icon-tile icon-tile-solid wordmark-tile size-10 shrink-0">
                <GraduationCap className="size-5" aria-hidden />
              </span>
              <span
                className={`${labelClass} font-display text-foreground text-[0.95rem] leading-tight font-extrabold`}
              >
                Anglia
                <span className="text-muted-foreground block text-[0.7rem] font-bold tracking-[0.18em] uppercase">
                  Educate
                </span>
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setNavOpen(false)}
              aria-label="Close menu"
              className="btn-ghost flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl rail:hidden"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>
          <SidebarSearchButton onOpen={() => setSearchOpen(true)} />
          {nav.map(({ to, label, icon: Icon }) => {
            const active = pathname === to || pathname.startsWith(to + "/");
            // The rail is collapsed most of the time, so an unread count has to
            // read as a dot on the icon rather than a number beside a hidden
            // label. It stays visible either way. It sits on the page that
            // holds the conversations: Messages, or for a parent, who has no
            // Messages page, the Portal.
            const badge = to === messagesHome ? unreadMessages : 0;
            return (
              <Link
                key={to}
                data-guide={to.split("/").pop()}
                to={to}
                aria-label={badge > 0 ? `${label} (${badge} unread)` : undefined}
                data-active={active ? "true" : undefined}
                className={`side-row ${navTint(to)} flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm`}
              >
                <span className="side-ic tab-pop shrink-0">
                  <Icon className="size-5" aria-hidden />
                  {badge > 0 && (
                    <span className="bg-destructive text-destructive-foreground absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full border-[1.5px] border-white px-1 text-[10px] font-extrabold">
                      {badge > 9 ? "9+" : badge}
                    </span>
                  )}
                </span>
                <span className={labelClass}>{label}</span>
              </Link>
            );
          })}
          <div className="mt-auto">
            {/* The showcase has no session of its own, but a visitor may be
                signed in to a real account in this browser: a sign-out here
                would end that one. It leaves the demo instead, as the banner's
                Exit Sandbox does, and never touches auth. */}
            <button
              onClick={isDemo ? handleExitDemo : signOut}
              className="w-full flex min-h-11 items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-sidebar-foreground/70 hover:text-destructive hover:bg-destructive/10"
            >
              <LogOut className="w-5 h-5 shrink-0" />
              <span className={labelClass}>{isDemo ? "Exit demo" : "Sign out"}</span>
            </button>
          </div>
        </aside>
      </div>

      <main className="flex-1 min-w-0 flex flex-col">
        {isDemo && (
          <div
            className="text-primary-foreground px-4 sm:px-6 py-2.5 flex flex-col sm:flex-row gap-3 items-center justify-between text-xs font-semibold shrink-0 select-none shadow-md z-40"
            style={{
              background:
                "linear-gradient(90deg, var(--primary-deep), color-mix(in oklab, var(--accent) 35%, var(--primary-deep)), var(--primary-deep))",
            }}
          >
            <div className="flex flex-wrap items-center gap-2.5 justify-center sm:justify-start">
              <span className="sticker stamp-in shrink-0 text-[10px] tracking-wider uppercase">
                <Sparkles className="size-3 fill-current" aria-hidden />{" "}
                {demoRole === "student" ? "STUDENT" : "PARENT"} DEMO MODE
              </span>
              <span className="text-primary-foreground/80 text-center sm:text-left leading-relaxed">
                {demoRole === "student"
                  ? "You're looking around as Alex, a GCSE science student. Everything here is sample data — click anything."
                  : "You're looking around as Alex's parent. Everything here is sample data — click anything."}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                data-tour="tour-button"
                onClick={() => {
                  startDemoTour();
                  if (pathname !== TOUR_START_PATH) router.history.push(TOUR_START_PATH);
                }}
                className="text-primary-foreground inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border-[1.5px] border-white/25 bg-white/10 px-3 py-1.5 text-xs font-extrabold shadow-[0_2px_0_0_rgba(0,0,0,0.15)] transition hover:bg-white/20"
              >
                <Compass className="size-3.5" aria-hidden /> Guided tour
              </button>
              <Link
                to="/auth"
                search={{ mode: "signup" }}
                className="bg-card text-primary hover:bg-card/90 shrink-0 rounded-lg border-[1.5px] border-white/40 px-3.5 py-1.5 text-xs font-extrabold shadow-[0_2px_0_0_rgba(0,0,0,0.18)] transition"
              >
                Join Now
              </Link>
              <button
                onClick={handleExitDemo}
                className="text-primary-foreground shrink-0 cursor-pointer rounded-lg border-[1.5px] border-white/25 bg-white/10 px-3 py-1.5 text-xs font-extrabold shadow-[0_2px_0_0_rgba(0,0,0,0.15)] transition hover:bg-white/20"
              >
                Exit Sandbox
              </button>
            </div>
          </div>
        )}
        {/* On a phone turned sideways the header stays one row: it is pinned,
            and a second row would cover a third of a 390px screen. The course
            chip and Forward drop out there, as they do on a phone held upright,
            and the subject slider is at the top of the page, so the title has
            the rest of the row. */}
        <header className="glass-bar sticky top-0 z-30 flex flex-wrap gap-x-3 gap-y-2 items-center px-4 sm:px-6 lg:px-10 py-3 sm:py-4 shrink-0 short:flex-nowrap short:py-2">
          {/* The bar is one row at any width. The title takes what's left and
              wraps rather than being cut short: at least 120px of it on an
              upright phone, and elsewhere at least its longest word. Only when
              even that won't fit (a live lesson's Join button on a phone) do
              the buttons drop to a second row. It never grows past its own
              text, so on a wide screen the subject slider stays beside it. */}
          <div className="flex max-w-max flex-1 items-center gap-2 sm:gap-3 max-sm:min-w-[10.75rem]">
            <button
              type="button"
              onClick={() => setNavOpen(true)}
              aria-label="Open menu"
              aria-controls="app-sidebar"
              aria-expanded={navOpen}
              className="btn-soft flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl rail:hidden"
            >
              <Menu className="size-5" aria-hidden />
            </button>
            {/* Back and Forward wait for `sm`: a phone has its own (a swipe from
                the edge, or Android's back button), and an upright phone's bar
                has room for the menu, the title and three buttons, not two
                arrows as well. The site always runs in the browser (there is no
                web-app manifest), so that back is always there. */}
            <div className="hidden items-center gap-1 sm:flex sm:gap-1.5">
              <button
                onClick={goBack}
                disabled={firstInTab && !above}
                title="Back"
                aria-label="Back"
                className="btn-soft size-11 sm:pointer-fine:size-9 rounded-xl flex items-center justify-center cursor-pointer disabled:cursor-default"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => router.history.forward()}
                title="Forward"
                aria-label="Forward"
                className="btn-soft hidden size-9 rounded-xl sm:flex short:hidden items-center justify-center cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className="min-w-0">
              <h1 className="font-display break-words text-lg leading-tight font-extrabold tracking-tight sm:text-xl lg:text-2xl short:text-lg">
                {title}
              </h1>
            </div>
            {/* Which spec this student is on, stated on every page — it decides
                everything they're shown, and it used to appear nowhere after the
                onboarding step that set it. */}
            {/* A tutor teaches every course and is enrolled on none. */}
            {!isTutor && <CourseBadge followsSlider={showSubjectSlider} />}
          </div>
          {/* The subject every student page is showing, beside the course chip
              when the header has room. Below `xl` it doesn't fit beside the
              title and buttons: there it sits at the top of the page instead
              (below), so the pinned header never grows a row for it and never
              cuts the page title short. */}
          {showSubjectSlider && <HeaderSubjectToggle className="hidden xl:block" />}
          <div className="ml-auto flex flex-wrap items-center gap-2 sm:gap-3 short:shrink-0 short:flex-nowrap short:gap-2">
            {/* Every guide is written for a student or a parent; a tutor's
                pages are a different set of tools. */}
            {!isTutor && (
              <StudentGuide
                key={`${pathname}:${title}`}
                pageTitle={title}
                guideKey={pathname.includes("/mcq/") ? "MCQ" : title}
                // On a home page the button replays the welcome tour, which starts
                // there by itself the first time (see WelcomeTour).
                welcome={
                  !isDemo && (pathname === "/student-dashboard" || pathname === "/parent-dashboard")
                }
              />
            )}
            {isStudentContext && (
              <HeaderLiveButton liveHref={isDemo ? "/demo/student/live" : "/live"} />
            )}
            <NotificationBell />
            <UserMenu
              initials={initials}
              // Null in the showcase, for anyone who hasn't set one, and while
              // a URL is still being signed — all of which keep the initials
              // disc as the default rather than the exception.
              avatarUrl={avatarUrl}
              email={email}
              // Tutors manage families from /students; the item would point a
              // tutor at a page about their own parents, which they don't have.
              showLinkedParents={!isTutor}
              isParent={userRole === "parent"}
              isDemo={isDemo}
            />
          </div>
        </header>
        <div
          data-guide="page-content"
          data-return-scope
          className="page-aurora flex-1 overflow-x-clip p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:p-6 lg:p-10"
        >
          {/* The subject slider below `xl`: top of the page, full width on a
              phone, scrolling away with the page rather than pinned. */}
          {showSubjectSlider && (
            <HeaderSubjectToggle
              layoutId="subject-toggle-pill-page"
              className="mb-4 sm:mb-6 xl:hidden"
            />
          )}
          {children}
        </div>
      </main>

      <GlobalSearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
      {isDemo && <DemoTour />}
    </div>
  );
}
