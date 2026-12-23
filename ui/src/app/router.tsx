import { lazy } from 'react';
import { createHashRouter, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { AppShell } from '../shell/AppShell';
import { SECTIONS, type SectionId } from '../shell/navigation';
import { RequireSession } from '../auth/RequireSession';
import { PlaceholderPage } from '../components/PlaceholderPage';
import { ConnectPage } from '../pages/ConnectPage';
import { NotFoundPage } from '../pages/NotFoundPage';

// Route-level split: the sign-in screen and the tiny placeholder/not-found pages
// stay eager so the first paint never waits on a chunk; the four data pages load
// on demand behind the shell's single Suspense boundary.
const MembersPage = lazy(() =>
  import('../pages/MembersPage').then(({ MembersPage: page }) => ({ default: page })),
);
const MemberDetailPage = lazy(() =>
  import('../pages/MemberDetailPage').then(({ MemberDetailPage: page }) => ({ default: page })),
);
const MemberFormPage = lazy(() =>
  import('../pages/MemberFormPage').then(({ MemberFormPage: page }) => ({ default: page })),
);
const SettingsPage = lazy(() =>
  import('../pages/SettingsPage').then(({ SettingsPage: page }) => ({ default: page })),
);
const ImportsPage = lazy(() =>
  import('../pages/ImportsPage').then(({ ImportsPage: page }) => ({ default: page })),
);
const ImportBatchesPage = lazy(() =>
  import('../pages/ImportBatchesPage').then(({ ImportBatchesPage: page }) => ({ default: page })),
);
const ShepherdingOfficersPage = lazy(() =>
  import('../pages/ShepherdingOfficersPage').then(({ ShepherdingOfficersPage: page }) => ({
    default: page,
  })),
);
const ShepherdingRosterPage = lazy(() =>
  import('../pages/ShepherdingRosterPage').then(({ ShepherdingRosterPage: page }) => ({
    default: page,
  })),
);
const ShepherdingReportPage = lazy(() =>
  import('../pages/ShepherdingReportPage').then(({ ShepherdingReportPage: page }) => ({
    default: page,
  })),
);
const EventsListPage = lazy(() =>
  import('../pages/EventsListPage').then(({ EventsListPage: page }) => ({ default: page })),
);
const OpenEndedEventsPage = lazy(() =>
  import('../pages/OpenEndedEventsPage').then(({ OpenEndedEventsPage: page }) => ({
    default: page,
  })),
);
const EventDetailPage = lazy(() =>
  import('../pages/EventDetailPage').then(({ EventDetailPage: page }) => ({ default: page })),
);
const EventFormPage = lazy(() =>
  import('../pages/EventFormPage').then(({ EventFormPage: page }) => ({ default: page })),
);
const OfferingsPage = lazy(() =>
  import('../pages/offerings/OfferingsPage').then(({ OfferingsPage: page }) => ({
    default: page,
  })),
);
const UssdCodesPage = lazy(() =>
  import('../pages/ussd/UssdCodesPage').then(({ UssdCodesPage: page }) => ({ default: page })),
);
const UssdRegistrationsPage = lazy(() =>
  import('../pages/ussd/UssdRegistrationsPage').then(({ UssdRegistrationsPage: page }) => ({
    default: page,
  })),
);
const UssdClockingPage = lazy(() =>
  import('../pages/ussd/UssdClockingPage').then(({ UssdClockingPage: page }) => ({
    default: page,
  })),
);
const UssdOfferingsPage = lazy(() =>
  import('../pages/ussd/UssdOfferingsPage').then(({ UssdOfferingsPage: page }) => ({
    default: page,
  })),
);
const UssdActivitiesPage = lazy(() =>
  import('../pages/ussd/UssdActivitiesPage').then(({ UssdActivitiesPage: page }) => ({
    default: page,
  })),
);
const UssdProductsPage = lazy(() =>
  import('../pages/ussd/UssdProductsPage').then(({ UssdProductsPage: page }) => ({
    default: page,
  })),
);
const UssdClaimsPage = lazy(() =>
  import('../pages/ussd/UssdClaimsPage').then(({ UssdClaimsPage: page }) => ({ default: page })),
);
const UssdSimulatorPage = lazy(() =>
  import('../pages/ussd/UssdSimulatorPage').then(({ UssdSimulatorPage: page }) => ({
    default: page,
  })),
);
const TemplatesListPage = lazy(() =>
  import('../pages/notifications/TemplatesListPage').then(({ TemplatesListPage: page }) => ({
    default: page,
  })),
);
const TemplateEditorPage = lazy(() =>
  import('../pages/notifications/TemplateEditorPage').then(({ TemplateEditorPage: page }) => ({
    default: page,
  })),
);
const MutesBlocksPage = lazy(() =>
  import('../pages/notifications/MutesBlocksPage').then(({ MutesBlocksPage: page }) => ({
    default: page,
  })),
);
const MutesBlocksMemberPage = lazy(() =>
  import('../pages/notifications/MutesBlocksMemberPage').then(
    ({ MutesBlocksMemberPage: page }) => ({ default: page }),
  ),
);
const DeliveriesPage = lazy(() =>
  import('../pages/notifications/DeliveriesPage').then(({ DeliveriesPage: page }) => ({
    default: page,
  })),
);
const ReasonsPage = lazy(() =>
  import('../pages/notifications/ReasonsPage').then(({ ReasonsPage: page }) => ({
    default: page,
  })),
);
const PlansLandingPage = lazy(() =>
  import('../pages/notifications/PlansLandingPage').then(({ PlansLandingPage: page }) => ({
    default: page,
  })),
);
const AdminUssdMenuPage = lazy(() =>
  import('../pages/AdminUssdMenuPage').then(({ AdminUssdMenuPage: page }) => ({
    default: page,
  })),
);
const EventPlanPage = lazy(() =>
  import('../pages/notifications/EventPlanPage').then(({ EventPlanPage: page }) => ({
    default: page,
  })),
);

function placeholder(sectionId: SectionId, path: string, title?: string, description?: string) {
  const section = SECTIONS.find((candidate) => candidate.id === sectionId) ?? SECTIONS[0];
  // A placeholder may be a hand-off the section's own list does not carry: the
  // Notifications sub-nav's **Defaults** points at the Admin editor's page, so
  // the caller names it and no item is required (UI spec §4.3, FR-31).
  const item = section.items.find((candidate) => candidate.path === path);
  const resolvedTitle = title ?? item?.label ?? section.label;

  return (
    <PlaceholderPage
      sectionId={sectionId}
      title={resolvedTitle}
      submenu={item?.label ?? resolvedTitle}
      description={description ?? item?.description}
      icon={item?.icon}
    />
  );
}

/**
 * Hash routing keeps GitHub Pages deep links working on a hard refresh: no
 * 404.html copy of index.html and no server rewrite are needed (AC-25).
 *
 * The retired series routes land on the event they name (AC-51, AC-65): a series
 * is the event parent now, so its detail, its new form and its edit form all
 * resolve to the event's own routes. The `/v1/series` API routes stay live for the
 * transition; the UI makes no write to them.
 */
function SeriesRedirect() {
  const { id } = useParams();
  return <Navigate to={`/events/${encodeURIComponent(id ?? '')}`} replace />;
}

function SeriesEditRedirect() {
  const { id } = useParams();
  return <Navigate to={`/events/${encodeURIComponent(id ?? '')}/edit`} replace />;
}

/**
 * The retired operator headcount page lands on the activity detail, because a count needs the event
 * it is recorded against (AC-51, owner 2026-11-15). A bare link carries no activity, so it goes to the
 * list.
 */
function HeadcountRedirect() {
  const [params] = useSearchParams();
  const eventId = params.get('event');
  return (
    <Navigate
      to={eventId ? `/events/${encodeURIComponent(eventId)}?kind=event` : '/events'}
      replace
    />
  );
}

/**
 * The retired attendance import page lands on the activity detail, which opens the panel for the date
 * the link named (AC-51, FR-8a). A link with no event goes to the member import, where the operator can
 * start from the activity instead.
 */
function AttendanceImportRedirect() {
  const [params] = useSearchParams();
  const eventId = params.get('event');
  if (!eventId) return <Navigate to="/imports/members" replace />;
  const date = params.get('date');
  const query = date ? `?kind=event&import=${encodeURIComponent(date)}` : '?kind=event';
  return <Navigate to={`/events/${encodeURIComponent(eventId)}${query}`} replace />;
}

export const router = createHashRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/members" replace /> },
      { path: 'connect', element: <ConnectPage /> },
      {
        element: <RequireSession />,
        children: [
          { path: 'members', element: <MembersPage /> },
          { path: 'members/new', element: <MemberFormPage /> },
          { path: 'members/archived', element: <MembersPage defaultStatus="archived" /> },
          { path: 'members/:memberNo', element: <MemberDetailPage /> },
          { path: 'members/:memberNo/edit', element: <MemberFormPage /> },
          { path: 'events', element: <EventsListPage /> },
          { path: 'events/open-ended', element: <OpenEndedEventsPage /> },
          { path: 'events/new', element: <EventFormPage /> },
          { path: 'events/series', element: <Navigate to="/events" replace /> },
          { path: 'events/series/new', element: <Navigate to="/events/new" replace /> },
          { path: 'events/series/:id', element: <SeriesRedirect /> },
          { path: 'events/series/:id/edit', element: <SeriesEditRedirect /> },
          { path: 'events/offerings', element: <OfferingsPage /> },
          { path: 'events/:id', element: <EventDetailPage /> },
          { path: 'events/:id/edit', element: <EventFormPage /> },
          // The plan page is an **Events** route (FR-49): the event is the
          // breadcrumb and the Notifications sub-nav does not carry it.
          { path: 'events/:id/notifications', element: <EventPlanPage /> },
          { path: 'notifications', element: <Navigate to="/notifications/templates" replace /> },
          { path: 'notifications/templates', element: <TemplatesListPage /> },
          { path: 'notifications/templates/new', element: <TemplateEditorPage /> },
          { path: 'notifications/templates/:id', element: <TemplateEditorPage /> },
          {
            path: 'notifications/deliveries',
            element: <DeliveriesPage />,
          },
          {
            path: 'notifications/plans',
            element: <PlansLandingPage />,
          },
          {
            path: 'notifications/mutes-blocks',
            element: <MutesBlocksPage />,
          },
          {
            path: 'notifications/mutes-blocks/:memberNo',
            element: <MutesBlocksMemberPage />,
          },
          {
            path: 'notifications/reasons',
            element: <ReasonsPage />,
          },
          { path: 'imports/members', element: <ImportsPage /> },
          { path: 'imports/attendance', element: <AttendanceImportRedirect /> },
          { path: 'imports/batches', element: <ImportBatchesPage /> },
          {
            path: 'shepherding/officers',
            element: <ShepherdingOfficersPage />,
          },
          {
            path: 'shepherding/roster',
            element: <ShepherdingRosterPage />,
          },
          {
            path: 'shepherding/report',
            element: <ShepherdingReportPage />,
          },
          { path: 'ussd', element: <Navigate to="/ussd/codes" replace /> },
          { path: 'ussd/codes', element: <UssdCodesPage /> },
          { path: 'ussd/registrations', element: <UssdRegistrationsPage /> },
          { path: 'ussd/clocking', element: <UssdClockingPage /> },
          { path: 'ussd/headcount', element: <HeadcountRedirect /> },
          { path: 'ussd/offerings', element: <UssdOfferingsPage /> },
          { path: 'ussd/activities', element: <UssdActivitiesPage /> },
          { path: 'ussd/products', element: <UssdProductsPage /> },
          { path: 'ussd/claims', element: <UssdClaimsPage /> },
          { path: 'ussd/simulator', element: <UssdSimulatorPage /> },
          { path: 'admin/ministries', element: placeholder('admin', '/admin/ministries') },
          { path: 'admin/ussd-menu', element: <AdminUssdMenuPage /> },
          {
            // The Notifications sub-nav's **Defaults** hand-off; the Admin editor
            // owns this page, so the Admin section owns the route (FR-31/FR-49).
            path: 'admin/defaults',
            element: placeholder(
              'admin',
              '/admin/defaults',
              'Notification defaults',
              'The notification defaults the Admin editor owns: the standard schedule preset, the change-notice default and the digest recipient.',
            ),
          },
          { path: 'settings', element: <SettingsPage /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
