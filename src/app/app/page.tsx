import { notFound, redirect } from 'next/navigation'

// Read the variable on each request, and never cache the redirect.
export const dynamic = 'force-dynamic'

export default function AppRedirectPage() {
  const dashboardUrl = process.env.PRIVATE_DASHBOARD_URL ?? ''
  if (!URL.canParse(dashboardUrl)) notFound()

  const { protocol, href } = new URL(dashboardUrl)
  if (protocol !== 'https:') notFound()

  redirect(href)
}
