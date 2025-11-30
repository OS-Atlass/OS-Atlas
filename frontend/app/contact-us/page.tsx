export default function ContactUsPage() {
  return (
    <div className="container mx-auto px-4 py-16 max-w-4xl">
      <h1 className="text-4xl font-bold mb-4">Contact Us</h1>
      <p className="text-muted-foreground mb-8">
        Last updated on Nov 25th 2025
      </p>

      <div className="prose prose-lg dark:prose-invert max-w-none space-y-6">
        <p>You may contact us using the information below:</p>

        <div className="bg-muted/50 rounded-lg p-8 border border-border space-y-4">
          <div>
            <h3 className="font-semibold text-lg mb-2">
              Merchant Legal entity name:
            </h3>
            <p className="text-muted-foreground">Soumyajit Nandi</p>
          </div>

          <div>
            <h3 className="font-semibold text-lg mb-2">Registered Address:</h3>
            <p className="text-muted-foreground">
              Mirzapur, Kotulpur, Bankura, WEST BENGAL 722154
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-lg mb-2">Telephone No:</h3>
            <p className="text-muted-foreground">
              <a
                href="tel:7384427171"
                className="text-[#8A6FA0] dark:text-[#B899D6] hover:underline"
              >
                7384427171
              </a>
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-lg mb-2">E-Mail ID:</h3>
            <p className="text-muted-foreground">
              <a
                href="mailto:soumyajitnandi7384@gmail.com"
                className="text-[#8A6FA0] dark:text-[#B899D6] hover:underline"
              >
                soumyajitnandi7384@gmail.com
              </a>
            </p>
          </div>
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
