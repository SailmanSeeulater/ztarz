import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { CommandPalette, SearchButton } from "@/components/command-palette";
import { ContentEnhancer } from "@/components/content-enhancer";
import { Starfield } from "@/components/starfield";
import { ZenExit } from "@/components/zen";
import { ThemePicker } from "@/components/theme-picker";
import { TopNav, TopNavView } from "@/components/top-nav";
import { DISPLAY_SCRIPT } from "@/lib/display";
import { DEFAULT_DARK, THEME_SCRIPT } from "@/lib/themes";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "ztarz", template: "%s · ztarz" },
  description: "A daily 20-minute gym for developers, with spaced repetition so nothing fades.",
  // Added to the iOS home screen, it opens full screen under this name.
  appleWebApp: { capable: true, title: "ztarz", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  colorScheme: "dark light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme={DEFAULT_DARK}
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        {/* Applies the saved theme before first paint, so there's no flash of the default. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: DISPLAY_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <Starfield />
        <header className="site-header sticky top-0 z-20 border-b border-sep/60 bg-bg/80 backdrop-blur-xl">
          <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 py-2.5">
            <Link href="/" className="mr-auto text-[1.0625rem] font-bold tracking-tight">
              ztarz
            </Link>
            {/* The nav reads the URL; its fallback is the same tabs with none selected. */}
            <Suspense fallback={<TopNavView pathname={null} variant="tabs" />}>
              <TopNav variant="tabs" />
            </Suspense>
            <SearchButton />
            <ThemePicker />
          </div>
        </header>
        <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-6 pb-[calc(4rem+var(--tabbar-h))]">{children}</main>
        {/* Phones: the sections as a tab bar along the bottom, under your thumb. */}
        <Suspense fallback={<TopNavView pathname={null} variant="bar" />}>
          <TopNav variant="bar" />
        </Suspense>
        <CommandPalette />
        <ContentEnhancer />
        <ZenExit />
      </body>
    </html>
  );
}
