export default function RefundPolicyPage() {
  return (
    <div className="container mx-auto px-4 py-16 max-w-4xl">
      <h1 className="text-4xl font-bold mb-4">Cancellation & Refund Policy</h1>
      <p className="text-muted-foreground mb-8">
        Last updated on Nov 25th 2025
      </p>

      <div className="prose prose-lg dark:prose-invert max-w-none space-y-6">
        <div className="bg-muted/50 rounded-lg p-8 border border-border">
          <p className="text-lg font-medium">
            No cancellations & Refunds are entertained
          </p>
        </div>

        <div className="mt-8 p-4 bg-muted/50 rounded-lg border border-border">
          <p className="text-sm text-muted-foreground italic">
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
