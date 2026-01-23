export default function RefundPolicyPage() {
  return (
    <div className="container mx-auto px-4 pt-24 pb-16 max-w-3xl">
      {/* Header Section */}
      <div className="text-center mb-16">
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-4 bg-gradient-to-b from-foreground to-foreground/70 bg-clip-text text-transparent">
          Cancellation & Refund Policy
        </h1>
        <p className="text-muted-foreground text-lg font-medium">
          Last updated on Nov 25th 2025
        </p>
      </div>

      {/* Content Card */}
      <div className="bg-card/50 backdrop-blur-sm border rounded-2xl p-8 md:p-12 shadow-sm transition-all hover:shadow-md text-center">
        <div className="bg-muted/30 rounded-full w-20 h-20 mx-auto flex items-center justify-center mb-6">
          <svg
            className="w-10 h-10 text-muted-foreground"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
            />
          </svg>
        </div>
        <p className="text-xl md:text-2xl font-medium text-foreground mb-8">
          No cancellations & Refunds are entertained.
        </p>
        <p className="text-muted-foreground leading-relaxed max-w-lg mx-auto">
          As our services are primarily digital and information-based, we
          maintain a strict no-refund policy once access has been granted or a
          purchase has been made.
        </p>

        <div className="mt-12 pt-8 border-t border-border/50">
          <p className="text-sm text-muted-foreground italic bg-muted/30 p-4 rounded-lg border border-border/30 text-left">
            <strong>Disclaimer:</strong> The above content is created at
            SOUMYAJIT NANDI&apos;s sole discretion. Razorpay shall not be liable
            for any content provided here and shall not be responsible for any
            claims and liability that may arise due to merchant&apos;s
            non-adherence to it.
          </p>
        </div>
      </div>
    </div>
  )
}
