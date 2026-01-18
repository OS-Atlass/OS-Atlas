import { cookies } from "next/headers"
import { MentorPortalClientLayout } from "@/components/mentor/mentor-portal-layout"

interface MentorPortalLayoutProps {
  children: React.ReactNode
}

export default async function MentorPortalLayout({
  children,
}: MentorPortalLayoutProps) {
  const cookieStore = await cookies()
  const defaultOpen = cookieStore.get("sidebar_state")?.value === "true"

  return (
    <MentorPortalClientLayout defaultOpen={defaultOpen}>
      {children}
    </MentorPortalClientLayout>
  )
}
