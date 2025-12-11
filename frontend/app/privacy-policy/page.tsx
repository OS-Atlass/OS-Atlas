import Beams from "@/components/Beams"

export default function PrivacyPolicyPage() {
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
          PRIVACY POLICY
        </h1>
        <p className="text-gray-400 mb-12 text-center tracking-wide">
          Last updated on December 11th, 2025
        </p>

        <div className="space-y-8 text-gray-300 leading-relaxed tracking-wide">
          <p>
            This Privacy Policy explains how OS ATLAS (&quot;we&quot;,
            &quot;our&quot;, &quot;us&quot;) collects, uses, and protects any
            information that you provide when you visit our website, use our
            platform, or engage with our services.
          </p>

          <p>
            OS ATLAS is committed to ensuring that your privacy is safeguarded.
            If we ask you to provide certain information by which you can be
            identified while using our website or services, you can be assured
            that it will be used strictly in accordance with this Privacy
            Policy.
          </p>

          <p>
            We may revise or update this Policy periodically. You are encouraged
            to review this page from time to time to ensure that you are aware
            of any changes.
          </p>

          <div>
            <h2 className="text-2xl font-light text-white mb-4 tracking-wider">
              Information We Collect
            </h2>
            <p className="mb-4">We may collect the following information:</p>
            <ul className="list-disc pl-6 space-y-2 text-gray-400">
              <li>Name</li>
              <li>Contact details including email address and phone number</li>
              <li>
                Demographic information such as location, preferences, and
                interests
              </li>
              <li>Profile data for account creation</li>
              <li>
                Technical information such as IP address, browser type, device
                details, and usage patterns
              </li>
              <li>
                Any additional information submitted through forms, surveys, or
                platform activities
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-2xl font-light text-white mb-4 tracking-wider">
              How We Use the Information
            </h2>
            <p className="mb-4">
              We collect this information to understand your needs and provide
              you with an improved experience. Specifically, we use your
              information for:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-gray-400">
              <li>Internal record keeping</li>
              <li>
                Enhancing our platform features, tools, and user experience
              </li>
              <li>
                Sending updates, notifications, and service-related
                communications
              </li>
              <li>
                Sending promotional emails about new features, events,
                resources, or offers that may interest you
              </li>
              <li>Conducting market research and user feedback surveys</li>
              <li>
                Personalizing your experience and tailoring platform content to
                your interests
              </li>
              <li>Ensuring platform security and preventing fraud</li>
            </ul>
          </div>

          <p>
            We are committed to ensuring that your information remains secure.
            Suitable physical, electronic, and managerial procedures are in
            place to safeguard your data from unauthorized access or disclosure.
          </p>

          <div>
            <h2 className="text-2xl font-light text-white mb-4 tracking-wider">
              Cookies and Tracking Technologies
            </h2>
            <p className="mb-4">
              A cookie is a small file placed on your device to help analyze web
              traffic or identify when you visit specific pages.
            </p>

            <p className="mb-4">We use cookies to:</p>
            <ul className="list-disc pl-6 space-y-2 text-gray-400">
              <li>Analyze website traffic and improve the user experience</li>
              <li>Store user preferences</li>
              <li>Enhance platform performance and personalization</li>
            </ul>
          </div>

          <p>
            Cookies help us provide a better service by enabling us to monitor
            which pages users find useful. Cookies do not give us access to your
            device or any information other than what you choose to share with
            us.
          </p>

          <p>
            You may choose to accept or decline cookies. Most browsers
            automatically accept cookies, but you can modify your settings to
            block them. Doing so may prevent you from using certain features of
            the website.
          </p>

          <div>
            <h2 className="text-2xl font-light text-white mb-4 tracking-wider">
              Controlling Your Personal Information
            </h2>
            <p className="mb-4">
              You may choose to restrict the collection or use of your personal
              data in the following ways:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-gray-400">
              <li>
                Whenever you fill out a form, look for any option allowing you
                to opt out of direct marketing
              </li>
              <li>
                If you previously agreed to receive marketing communications,
                you may withdraw consent at any time by contacting us
              </li>
            </ul>
          </div>

          <p>
            We will not sell, distribute, or lease your personal information to
            third parties unless required by law or with your explicit
            permission.
          </p>

          <p>
            We may use your information to inform you about third-party services
            or opportunities only if you have opted in to receive such
            communication.
          </p>

          <p>
            If you believe that any information we are holding about you is
            inaccurate or incomplete, please write to us or contact us
            immediately. We will promptly correct any incorrect information.
          </p>

          <p>
            <strong>Contact Us:</strong>
          </p>

          <div className="mt-8 p-6 bg-white/5 rounded-lg border border-white/10 backdrop-blur-sm">
            <p className="text-sm text-gray-400 italic">
              <strong>Disclaimer:</strong> The above content is created at
              Soumyajit Nandi&apos;s sole discretion. Razorpay shall not be held
              liable for any content provided here and shall not be responsible
              for any claims or liabilities that may arise from the
              merchant&apos;s non-adherence to this policy.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
