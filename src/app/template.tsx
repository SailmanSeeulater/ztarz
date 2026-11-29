import { PageTransition } from "@/components/page-transition";

// A template remounts on navigation, which is what gives each page an enter and an exit.
export default function Template({ children }: { children: React.ReactNode }) {
  return <PageTransition>{children}</PageTransition>;
}
