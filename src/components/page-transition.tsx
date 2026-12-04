import { ViewTransition } from "react";

/** Transition types a link can carry (`transitionTypes` on <Link>, or router.push options). */
export const FORWARD = ["nav-forward"];
export const BACK = ["nav-back"];
export const TAB = ["tab"];

const BY_TYPE = { "nav-forward": "nav-forward", "nav-back": "nav-back", tab: "tab-fade", default: "none" };

/**
 * A page's content as one moving piece: it slides in from the right when you go deeper, from the
 * left when you come back, and fades in between tabs. The page you leave goes at once (globals.css
 * says why). Links without a type don't animate.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter={BY_TYPE} exit={BY_TYPE} default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
