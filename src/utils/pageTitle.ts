export type HubSubMenu =
  | 'none'
  | 'profile'
  | 'submission'
  | 'achievement'
  | 'help'
  | 'admin-users'
  | 'admin-submissions'
  | 'admin-courses';

export interface PageTitleContext {
  authLoading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  hasCharacter: boolean;
  subMenu: HubSubMenu;
  isExplorerOpen: boolean;
  selectedTrackTitle?: string | null;
  activeLessonLabel?: string | null;
  activeLessonTopic?: string | null;
  activeCaseTitle?: string | null;
}

const SITE_NAME = 'StudyHub';

const SUB_MENU_TITLES: Record<Exclude<HubSubMenu, 'none'>, string> = {
  profile: 'Starter Pack',
  submission: 'Submit Work',
  achievement: 'Study Pass',
  help: 'Direct Help',
  'admin-users': 'Manage Users',
  'admin-submissions': 'Submissions Inbox',
  'admin-courses': 'Courses',
};

/**
 * Resolves the browser document title dynamically based on the active screen.
 */
export function resolvePageTitle(ctx: PageTitleContext): string {
  if (ctx.activeCaseTitle) {
    return `${ctx.activeCaseTitle} — ${SITE_NAME}`;
  }

  if (ctx.activeLessonLabel) {
    const lessonPart = ctx.activeLessonTopic
      ? `${ctx.activeLessonLabel}: ${ctx.activeLessonTopic}`
      : ctx.activeLessonLabel;
    return `${lessonPart} — ${SITE_NAME}`;
  }

  if (ctx.authLoading) {
    return SITE_NAME;
  }

  if (!ctx.isAuthenticated) {
    return `Login — ${SITE_NAME}`;
  }

  if (!ctx.isAdmin && !ctx.hasCharacter) {
    return `Character Setup — ${SITE_NAME}`;
  }

  if (ctx.subMenu !== 'none') {
    return `${SUB_MENU_TITLES[ctx.subMenu]} — ${SITE_NAME}`;
  }

  if (ctx.isExplorerOpen && ctx.selectedTrackTitle) {
    return `${ctx.selectedTrackTitle} — ${SITE_NAME}`;
  }

  return SITE_NAME;
}
