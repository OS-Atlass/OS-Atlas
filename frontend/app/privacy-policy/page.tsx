export default function PrivacyPolicyPage() {
  return (
    <div className="container mx-auto px-4 pt-24 pb-16 max-w-4xl">
      {/* Header Section */}
      <div className="text-center mb-16">
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-4 bg-gradient-to-b from-foreground to-foreground/70 bg-clip-text text-transparent">
          Privacy Policy
        </h1>
        <p className="text-muted-foreground text-lg font-medium">
          Last updated on December 11th, 2025
        </p>
      </div>

      {/* Content Card */}
      <div className="bg-card/50 backdrop-blur-sm border rounded-2xl p-8 md:p-12 shadow-sm transition-all hover:shadow-md">
        <div className="prose prose-zinc dark:prose-invert max-w-none prose-headings:font-bold prose-h2:text-2xl prose-h2:mt-10 prose-h2:mb-6 prose-p:leading-relaxed prose-li:marker:text-primary">
          <p className="lead text-xl text-muted-foreground font-medium mb-8">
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

          <h2>Information We Collect</h2>
          <p>We may collect the following information:</p>
          <ul className="list-disc pl-6 space-y-2">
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

          <h2>How We Use the Information</h2>
          <p>
            We collect this information to understand your needs and provide you
            with an improved experience. Specifically, we use your information
            for:
          </p>
          <ul className="list-disc pl-6 space-y-2">
            <li>Internal record keeping</li>
            <li>Enhancing our platform features, tools, and user experience</li>
            <li>
              Sending updates, notifications, and service-related communications
            </li>
            <li>
              Sending promotional emails about new features, events, resources,
              or offers that may interest you
            </li>
            <li>Conducting market research and user feedback surveys</li>
            <li>
              Personalizing your experience and tailoring platform content to
              your interests
            </li>
            <li>Ensuring platform security and preventing fraud</li>
          </ul>

          <p>
            We are committed to ensuring that your information remains secure.
            Suitable physical, electronic, and managerial procedures are in
            place to safeguard your data from unauthorized access or disclosure.
          </p>

          <h2>Cookies and Tracking Technologies</h2>
          <p>
            A cookie is a small file placed on your device to help analyze web
            traffic or identify when you visit specific pages.
          </p>
          <p>We use cookies to:</p>
          <ul className="list-disc pl-6 space-y-2">
            <li>Analyze website traffic and improve the user experience</li>
            <li>Store user preferences</li>
            <li>Enhance platform performance and personalization</li>
          </ul>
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

          <h2>Controlling Your Personal Information</h2>
          <p>
            You may choose to restrict the collection or use of your personal
            data in the following ways:
          </p>
          <ul className="list-disc pl-6 space-y-2">
            <li>
              Whenever you fill out a form, look for any option allowing you to
              opt out of direct marketing
            </li>
            <li>
              If you previously agreed to receive marketing communications, you
              may withdraw consent at any time by contacting us
            </li>
          </ul>

          <p>
            We will not sell, distribute, or lease your personal information to
            third parties unless required by law or with your explicit
            permission. We may use your information to inform you about
            third-party services or opportunities only if you have opted in to
            receive such communication.
          </p>

          <p>
            If you believe that any information we are holding about you is
            inaccurate or incomplete, please write to us or contact us
            immediately. We will promptly correct any incorrect information.
          </p>

          <div className="mt-12 pt-8 border-t border-border/50">
            <p className="text-sm text-muted-foreground italic bg-muted/30 p-4 rounded-lg border border-border/30">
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
