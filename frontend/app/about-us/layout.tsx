import GlobalFooter from "@/components/GlobalFooter"

export default function AboutUsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col min-h-screen">
      <main className="flex-1">{children}</main>
      <GlobalFooter />
    </div>
  )
}

