export default function ContactUsPage() {
  return (
    <div className="container mx-auto px-4 pt-24 pb-16 max-w-3xl">
      {/* Header Section */}
      <div className="text-center mb-16">
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-4 bg-gradient-to-b from-foreground to-foreground/70 bg-clip-text text-transparent">
          Contact Us
        </h1>
        <p className="text-muted-foreground text-lg font-medium">
          Last updated on Nov 25th 2025
        </p>
      </div>

      {/* Content Card */}
      <div className="bg-card/50 backdrop-blur-sm border rounded-2xl p-8 md:p-12 shadow-sm transition-all hover:shadow-md">
        <div className="prose prose-zinc dark:prose-invert max-w-none">
          <p className="lead text-xl text-muted-foreground font-medium mb-10 text-center">
            You may contact us using the information below:
          </p>

          <div className="grid gap-8 md:grid-cols-2">
            <div className="bg-muted/30 p-6 rounded-xl border border-border/30 hover:bg-muted/50 transition-colors">
              <h3 className="font-bold text-lg mb-2 text-foreground">
                Merchant Legal Entity Name
              </h3>
              <p className="text-muted-foreground m-0">Soumyajit Nandi</p>
            </div>

            <div className="bg-muted/30 p-6 rounded-xl border border-border/30 hover:bg-muted/50 transition-colors">
              <h3 className="font-bold text-lg mb-2 text-foreground">
                Registered Address
              </h3>
              <p className="text-muted-foreground m-0">
                Bengaluru , Karnataka , India
              </p>
            </div>

            <div className="bg-muted/30 p-6 rounded-xl border border-border/30 hover:bg-muted/50 transition-colors md:col-span-2">
              <h3 className="font-bold text-lg mb-2 text-foreground">
                E-Mail ID
              </h3>
              <p className="text-muted-foreground m-0">
                <a
                  href="mailto:osatlasdev@gmail.com"
                  className="text-primary hover:underline hover:text-primary/80 transition-colors"
                >
                  osatlasdev@gmail.com
                </a>
              </p>
            </div>
          </div>

          <div className="mt-12 pt-8 border-t border-border/50">
            <p className="text-sm text-muted-foreground italic bg-muted/30 p-4 rounded-lg border border-border/30">
              <strong>Disclaimer:</strong> The above content is created at
              SOUMYAJIT NANDI&apos;s sole discretion. Razorpay shall not be
              liable for any content provided here and shall not be responsible
              for any claims and liability that may arise due to merchant&apos;s
              non-adherence to it.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
