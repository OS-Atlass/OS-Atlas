export default function TermsAndConditionsPage() {
  return (
    <div className="container mx-auto px-4 pt-24 pb-16 max-w-4xl">
      {/* Header Section */}
      <div className="text-center mb-16">
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-4 bg-gradient-to-b from-foreground to-foreground/70 bg-clip-text text-transparent">
          Terms & Conditions
        </h1>
        <p className="text-muted-foreground text-lg font-medium">
          Last updated on December 11th, 2025
        </p>
      </div>

      {/* Content Card */}
      <div className="bg-card/50 backdrop-blur-sm border rounded-2xl p-8 md:p-12 shadow-sm transition-all hover:shadow-md">
        <div className="prose prose-zinc dark:prose-invert max-w-none prose-headings:font-bold prose-h2:text-2xl prose-h2:mt-10 prose-h2:mb-6 prose-p:leading-relaxed prose-li:marker:text-primary">
          <p className="lead text-xl text-muted-foreground font-medium mb-8">
            For the purpose of these Terms and Conditions, the terms
            &quot;we&quot;, &quot;us&quot;, &quot;our&quot; refer to OS ATLAS,
            having its registered/operational office at Brookfield, Bengaluru,
            Karnataka, India.
          </p>
          <p>
            The terms &quot;you&quot;, &quot;your&quot;, &quot;user&quot;,
            &quot;visitor&quot; refer to any natural or legal person who
            accesses our website and/or uses our services.
          </p>
          <p>
            Your access to and use of this website and our services are governed
            by the following Terms and Conditions:
          </p>

          <h2>1. Website Content</h2>
          <p>
            The content of the pages on this website is subject to change at any
            time without prior notice. OS ATLAS reserves the right to update,
            modify, or remove content as required.
          </p>

          <h2>2. Accuracy and Liability</h2>
          <p>
            Neither we nor any third parties provide any warranty or guarantee
            regarding the accuracy, performance, timeliness, completeness, or
            suitability of the information and materials available on this
            website for any specific purpose.
          </p>
          <p>
            You acknowledge that such information and materials may contain
            inaccuracies or errors, and we expressly exclude liability for any
            such inaccuracies or errors to the fullest extent permitted by law.
          </p>

          <h2>3. Use at Your Own Risk</h2>
          <p>
            Your use of any information, resources, or materials available on
            our website or platform is entirely at your own risk.
          </p>
          <p>
            It is solely your responsibility to ensure that any services,
            information, or tools provided through this website meet your
            specific requirements.
          </p>

          <h2>4. Intellectual Property</h2>
          <p>
            This website contains material that is owned by or licensed to OS
            ATLAS. This includes, but is not limited to, design, layout,
            graphics, text, and visual elements.
          </p>
          <p>
            Reproduction of any material is prohibited except in accordance with
            the applicable copyright laws or with our explicit written
            permission.
          </p>
          <p>
            All third-party trademarks or logos appearing on this website which
            are not owned or licensed by OS ATLAS are acknowledged wherever they
            appear.
          </p>

          <h2>5. Unauthorized Use</h2>
          <p>
            Unauthorized use of information provided by OS ATLAS may result in a
            claim for damages and/or constitute a criminal offense under
            applicable law.
          </p>

          <h2>6. External Links</h2>
          <p>
            From time to time, our website may include links to external
            websites.
          </p>
          <p>
            These links are provided solely for your convenience and to offer
            additional information. We do not endorse or assume responsibility
            for the content of linked websites.
          </p>
          <p>
            You may not create a link to our website from another website or
            document without obtaining prior written consent from OS ATLAS.
          </p>

          <h2>7. Payment & Authorization</h2>
          <p>
            We shall not be liable for any loss or damage arising directly or
            indirectly due to the decline of authorization for any transaction,
            if the cardholder has exceeded the preset limit mutually agreed upon
            by us and our acquiring bank.
          </p>

          <div className="mt-12 pt-8 border-t border-border/50">
            <p className="text-sm text-muted-foreground italic bg-muted/30 p-4 rounded-lg border border-border/30">
              <strong>Disclaimer:</strong> The above content is created at
              Soumyajit Nandi&apos;s sole discretion. Razorpay shall not be
              liable for any content provided here and shall not be responsible
              for any claims or liabilities arising due to the merchant&apos;s
              non-adherence to these terms.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
