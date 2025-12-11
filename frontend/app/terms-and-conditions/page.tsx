import Beams from "@/components/Beams"

export default function TermsAndConditionsPage() {
  return (
    <div className="relative min-h-screen w-full bg-black text-white overflow-hidden">
      <div className="fixed inset-0 z-0 opacity-60 pointer-events-none">
        <Beams
          beamWidth={2}
          beamHeight={15}
          beamNumber={12}
          lightColor="#ffffff"
          speed={2}
          noiseIntensity={1.75}
          scale={0.2}
          rotation={20}
        />
      </div>

      <div className="relative z-10 container mx-auto px-4 py-16 max-w-4xl">
        <h1 className="text-4xl font-light tracking-widest mb-4 text-center">
          TERMS & CONDITIONS
        </h1>
        <p className="text-gray-400 mb-12 text-center tracking-wide">
          Last updated on December 11th, 2025
        </p>

        <div className="space-y-8 text-gray-300 leading-relaxed tracking-wide">
          <p>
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

          <div>
            <h2 className="text-2xl font-light text-white mb-4 tracking-wider">
              1. Website Content
            </h2>
            <p>
              The content of the pages on this website is subject to change at
              any time without prior notice. OS ATLAS reserves the right to
              update, modify, or remove content as required.
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-light text-white mb-4 tracking-wider">
              2. Accuracy and Liability
            </h2>
            <p className="mb-4">
              Neither we nor any third parties provide any warranty or guarantee
              regarding the accuracy, performance, timeliness, completeness, or
              suitability of the information and materials available on this
              website for any specific purpose.
            </p>

            <p>
              You acknowledge that such information and materials may contain
              inaccuracies or errors, and we expressly exclude liability for any
              such inaccuracies or errors to the fullest extent permitted by
              law.
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-light text-white mb-4 tracking-wider">
              3. Use at Your Own Risk
            </h2>
            <p className="mb-4">
              Your use of any information, resources, or materials available on
              our website or platform is entirely at your own risk.
            </p>

            <p>
              It is solely your responsibility to ensure that any services,
              information, or tools provided through this website meet your
              specific requirements.
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-light text-white mb-4 tracking-wider">
              4. Intellectual Property
            </h2>
            <p className="mb-4">
              This website contains material that is owned by or licensed to OS
              ATLAS. This includes, but is not limited to, design, layout,
              graphics, text, and visual elements.
            </p>

            <p className="mb-4">
              Reproduction of any material is prohibited except in accordance
              with the applicable copyright laws or with our explicit written
              permission.
            </p>

            <p>
              All third-party trademarks or logos appearing on this website
              which are not owned or licensed by OS ATLAS are acknowledged
              wherever they appear.
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-light text-white mb-4 tracking-wider">
              5. Unauthorized Use
            </h2>
            <p>
              Unauthorized use of information provided by OS ATLAS may result in
              a claim for damages and/or constitute a criminal offense under
              applicable law.
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-light text-white mb-4 tracking-wider">
              6. External Links
            </h2>
            <p className="mb-4">
              From time to time, our website may include links to external
              websites.
            </p>

            <p className="mb-4">
              These links are provided solely for your convenience and to offer
              additional information. We do not endorse or assume responsibility
              for the content of linked websites.
            </p>

            <p>
              You may not create a link to our website from another website or
              document without obtaining prior written consent from OS ATLAS.
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-light text-white mb-4 tracking-wider">
              7. Payment & Authorization
            </h2>
            <p>
              We shall not be liable for any loss or damage arising directly or
              indirectly due to the decline of authorization for any
              transaction, if the cardholder has exceeded the preset limit
              mutually agreed upon by us and our acquiring bank.
            </p>
          </div>

          <div className="mt-8 p-6 bg-white/5 rounded-lg border border-white/10 backdrop-blur-sm">
            <p className="text-sm text-gray-400 italic">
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
