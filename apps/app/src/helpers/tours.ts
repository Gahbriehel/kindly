import type { IUserData } from "../models/auth";
import type { Permission } from "../models/permission";
import type { ITutorialProgress } from "../models/tour";
import { hasPermission } from "./permissions";

/**
 * Guided tours. The backend only remembers which tour ids a user has finished
 * (and at which `version`); everything else lives here.
 *
 * - A step's `target` is the value of a `data-tour` attribute on the page.
 * - `requires` hides the step unless the user holds every permission. This is
 *   what keeps someone without CLIENT_CREATE from being taught "Add client".
 * - Steps whose target isn't on screen are dropped at start (see
 *   `resolveTourSteps`), e.g. the sidebar on mobile.
 * - Bump a tour's `version` after a redesign to show it again to everyone.
 */
export type TourId =
  | "topnav"
  | "dashboard"
  | "clients"
  | "calendar"
  | "templates"
  | "invoices"
  | "staff";

export type TourEvent = "client-created";

const TOUR_EVENT = "kindly:tour";

/** Tells a running tour that the user did what a `waitFor` step asked. */
export function emitTourEvent(event: TourEvent) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<TourEvent>(TOUR_EVENT, { detail: event }),
  );
}

/** Calls `fn` when `event` is emitted. Returns the unsubscribe function. */
export function onTourEvent(event: TourEvent, fn: () => void) {
  const handler = (e: Event) => {
    if ((e as CustomEvent<TourEvent>).detail === event) fn();
  };
  window.addEventListener(TOUR_EVENT, handler);
  return () => window.removeEventListener(TOUR_EVENT, handler);
}

/** Reserved id for the "take a quick tour?" banner shown to existing users. */
export const INTRO_OFFER_ID = "intro-offer";

export interface TourStep {
  /** Stable id, saved as `seenSteps`. Lowercase, no spaces (backend format). */
  id: string;
  /** Value of the element's `data-tour` attribute. */
  target: string;
  title: string;
  body: string;
  requires?: Permission[];
  /**
   * The step waits for the user to actually do the thing: Next is replaced by
   * "Skip for now", and the tour moves on when this event is emitted with
   * `emitTourEvent`.
   */
  waitFor?: TourEvent;
  side?: "top" | "right" | "bottom" | "left";
}

export interface TourDefinition {
  id: TourId;
  version: number;
  /** Route the tour belongs to; `null` for tours about the app shell. */
  route: string | null;
  /** Permission needed to open the module at all. */
  permission?: Permission;
  ownerOnly?: boolean;
  /** Label for the "?" button and the replay menu. */
  label: string;
  steps: TourStep[];
}

export const TOURS: Record<TourId, TourDefinition> = {
  topnav: {
    id: "topnav",
    version: 1,
    route: null,
    label: "App tour",
    steps: [
      {
        id: "topnav.sidenav",
        target: "sidenav",
        title: "Your modules",
        body: "Everything you can work with lives here. You only see the modules your role gives you access to.",
        side: "right",
      },
      {
        id: "topnav.profile",
        target: "profile-menu",
        title: "Your profile",
        body: "Open this menu to view your profile, check your plan, update your details or log out.",
        side: "bottom",
      },
      {
        id: "topnav.help",
        target: "help",
        title: "Help on every page",
        body: "Tap the ? button on any page to replay that page's tour whenever you need a refresher.",
        side: "bottom",
      },
    ],
  },
  dashboard: {
    id: "dashboard",
    version: 1,
    route: "/dashboard",
    permission: "DASHBOARD_VIEW",
    label: "Dashboard tour",
    steps: [
      {
        id: "dashboard.add-client",
        target: "dashboard-add-client",
        title: "Start by adding a client",
        body: "Clients are the heart of Kindly. Click Add Client and add your first one, along with an event you want to remember for them. We'll carry on once it's saved.",
        waitFor: "client-created",
        // The backend creates the client and their event together.
        requires: ["CLIENT_CREATE", "EVENT_CREATE"],
        side: "bottom",
      },
      {
        id: "dashboard.stats",
        target: "dashboard-stats",
        title: "Your summary",
        body: "A quick read on your business: events this month, what's coming up and how many clients are active.",
        side: "bottom",
      },
      {
        id: "dashboard.events",
        target: "dashboard-events",
        title: "Upcoming milestones",
        body: "Birthdays, anniversaries and other events that need your attention. Filter by time or category, or search for a name.",
        requires: ["EVENT_VIEW"],
        side: "top",
      },
      {
        id: "dashboard.activity",
        target: "dashboard-activity",
        title: "Recent activity",
        body: "The latest activity across your business, newest first.",
        side: "left",
      },
    ],
  },
  clients: {
    id: "clients",
    version: 1,
    route: "/clients",
    permission: "CLIENT_VIEW",
    label: "Clients tour",
    steps: [
      {
        id: "clients.add",
        target: "clients-add",
        title: "Add a client",
        body: "Create a client record here, along with the first event you want to remember for them.",
        // The backend creates the client and their event together.
        requires: ["CLIENT_CREATE", "EVENT_CREATE"],
        side: "bottom",
      },
      {
        id: "clients.search",
        target: "clients-table-search",
        title: "Find clients fast",
        body: "Search your clients to find someone quickly.",
        side: "bottom",
      },
      {
        id: "clients.table",
        target: "clients-table",
        title: "Your client list",
        body: "Click a client to open their details.",
        side: "top",
      },
      {
        id: "clients.edit",
        target: "clients-table",
        title: "Edit a client",
        body: "Use a row's actions menu to update a client's details or tags.",
        requires: ["CLIENT_UPDATE"],
        side: "top",
      },
      {
        id: "clients.delete",
        target: "clients-table",
        title: "Delete a client",
        body: "The same actions menu lets you remove a client. This can't be undone, so you'll be asked to confirm.",
        requires: ["CLIENT_DELETE"],
        side: "top",
      },
    ],
  },
  calendar: {
    id: "calendar",
    version: 1,
    route: "/calendar",
    permission: "EVENT_VIEW",
    label: "Calendar tour",
    steps: [
      {
        id: "calendar.grid",
        target: "calendar-grid",
        title: "Your calendar",
        body: "Every birthday, anniversary and event in one month view. Pick a day to see what's happening on it.",
        side: "right",
      },
      {
        id: "calendar.add",
        target: "calendar-add",
        title: "Create an event",
        body: "Add an event for the selected day and choose which clients take part.",
        requires: ["EVENT_CREATE"],
        side: "bottom",
      },
    ],
  },
  templates: {
    id: "templates",
    version: 1,
    route: "/templates",
    permission: "TEMPLATE_VIEW",
    label: "Templates tour",
    steps: [
      {
        id: "templates.new",
        target: "templates-new",
        title: "Create a template",
        body: "Write a message once and reuse it for any client or event.",
        requires: ["TEMPLATE_CREATE"],
        side: "bottom",
      },
      {
        id: "templates.table",
        target: "templates-table",
        title: "Your templates",
        body: "Browse the messages you've saved.",
        side: "top",
      },
      {
        id: "templates.edit",
        target: "templates-table",
        title: "Edit or delete",
        body: "Each template has actions to change its wording or remove it.",
        requires: ["TEMPLATE_UPDATE"],
        side: "top",
      },
    ],
  },
  invoices: {
    id: "invoices",
    version: 1,
    route: "/invoices",
    permission: "INVOICE_VIEW",
    label: "Invoices tour",
    steps: [
      {
        id: "invoices.new",
        target: "invoices-new",
        title: "Create an invoice",
        body: "Pick a client and one of their events, then add the amounts to bill.",
        requires: ["INVOICE_CREATE"],
        side: "bottom",
      },
      {
        id: "invoices.table",
        target: "invoices-table",
        title: "Your invoices",
        body: "Track every invoice and its status, from draft to paid.",
        side: "top",
      },
      {
        id: "invoices.send",
        target: "invoices-table",
        title: "Send an invoice",
        body: "Use an invoice's actions to send it to your client.",
        requires: ["INVOICE_SEND"],
        side: "top",
      },
      {
        id: "invoices.payment",
        target: "invoices-table",
        title: "Record a payment",
        body: "When a client pays, record it on the invoice to keep your balances right.",
        requires: ["INVOICE_RECORD_PAYMENT"],
        side: "top",
      },
      {
        id: "invoices.void",
        target: "invoices-table",
        title: "Void an invoice",
        body: "Voiding cancels an invoice that shouldn't stand. You'll be asked to confirm.",
        requires: ["INVOICE_VOID"],
        side: "top",
      },
    ],
  },
  staff: {
    id: "staff",
    version: 1,
    route: "/staff",
    ownerOnly: true,
    label: "Staff tour",
    steps: [
      {
        id: "staff.invite",
        target: "staff-invite",
        title: "Invite a staff member",
        body: "Send an invitation and choose exactly what they're allowed to do. You can change it later.",
        side: "bottom",
      },
      {
        id: "staff.table",
        target: "staff-table",
        title: "Your team",
        body: "See who has joined, update their access, or deactivate someone who has left.",
        side: "top",
      },
    ],
  },
};

/** Auto-start order: the app shell first, then the page's own module. */
export const SHELL_TOUR: TourId = "topnav";

type TourUser = Pick<IUserData, "role" | "permissions"> | null | undefined;

export function tourForPath(pathname: string): TourDefinition | null {
  return (
    Object.values(TOURS).find(
      (tour) =>
        tour.route !== null &&
        (pathname === tour.route || pathname.startsWith(`${tour.route}/`)),
    ) ?? null
  );
}

/** Whether this user can open the tour's module at all. */
export function canTakeTour(tour: TourDefinition, user: TourUser) {
  if (!user) return false;
  if (tour.ownerOnly && user.role !== "OWNER") return false;
  return !tour.permission || hasPermission(user, tour.permission);
}

/**
 * The steps this user should see: permission-gated steps they can't use are
 * removed, then steps whose element isn't on the page. `hasTarget` is injected
 * so this stays a pure function.
 */
export function resolveTourSteps(
  tour: TourDefinition,
  user: TourUser,
  hasTarget: (target: string) => boolean = () => true,
): TourStep[] {
  if (!canTakeTour(tour, user)) return [];
  return tour.steps.filter(
    (step) =>
      (step.requires ?? []).every((p) => hasPermission(user, p)) &&
      hasTarget(step.target),
  );
}

/** Has this user already seen the current version of the tour? */
export function hasSeenTour(
  tour: Pick<TourDefinition, "id" | "version">,
  progress: ITutorialProgress | undefined,
) {
  const entry = progress?.[tour.id];
  return !!entry && entry.version >= tour.version;
}

/**
 * Tours that should start by themselves on `pathname`, in order. Only users
 * flagged `tutorialAutoStart` get any; everyone else relies on the "?" button.
 */
export function autoStartQueue(
  pathname: string,
  user:
    | (TourUser & Pick<IUserData, "tutorialAutoStart" | "tutorialProgress">)
    | null,
): TourDefinition[] {
  if (!user || user.tutorialAutoStart !== true) return [];
  const candidates = [TOURS[SHELL_TOUR], tourForPath(pathname)].filter(
    (t): t is TourDefinition => !!t,
  );
  return candidates.filter(
    (tour) =>
      canTakeTour(tour, user) && !hasSeenTour(tour, user.tutorialProgress),
  );
}
