export default function AboutUsPage() {
  return (
    <div className="container mx-auto px-4 py-16 max-w-4xl">
      <h1 className="text-4xl font-bold mb-4">About Us</h1>
      <p className="text-muted-foreground mb-8">
        Last updated on Nov 25th, 2025
      </p>

      <div className="prose prose-lg dark:prose-invert max-w-none space-y-6">
        <p>
          OS Atlas is a comprehensive platform built to simplify and improve the
          experience of contributing to open-source software. Our goal is to
          make it easier for individuals—whether beginners or experienced
          developers—to explore, understand, and participate in the global
          open-source ecosystem with confidence.
        </p>

        <p>
          We understand that entering the world of open-source can feel
          overwhelming. Information is scattered, contribution steps are
          unclear, and project structures can be complex. OS Atlas solves these
          challenges by providing a single, organized, and accessible space to
          learn, discover, and contribute effectively.
        </p>

        <h2 className="text-2xl font-bold mt-8 mb-4">Our Mission</h2>
        <p>
          To make open-source contribution accessible, structured, and
          achievable for everyone by providing the right tools, guidance, and
          support needed to grow and succeed.
        </p>

        <h2 className="text-2xl font-bold mt-8 mb-4">Our Purpose</h2>
        <p>We exist to:</p>
        <ul className="list-disc pl-6 space-y-2">
          <li>
            Simplify the discovery of open-source projects suited to your skills
            and interests
          </li>
          <li>
            Help contributors understand contribution guidelines and best
            practices
          </li>
          <li>
            Provide high-quality learning resources for continuous skill
            development
          </li>
          <li>
            Build a global community of contributors, mentors, and maintainers
          </li>
        </ul>

        <h2 className="text-2xl font-bold mt-8 mb-4">What We Provide</h2>

        <div className="space-y-4">
          <div>
            <h3 className="text-xl font-semibold mb-2">1. Project Discovery</h3>
            <p>
              A guided way to find open-source repositories that match your
              interests, goals, and skill level.
            </p>
          </div>

          <div>
            <h3 className="text-xl font-semibold mb-2">
              2. Contributor Guidance
            </h3>
            <p>
              Step-by-step instructions to help you understand contribution
              workflows and get started easily.
            </p>
          </div>

          <div>
            <h3 className="text-xl font-semibold mb-2">3. Resource Library</h3>
            <p>
              Curated tutorials, documentation, guides, and best practices to
              support your learning journey.
            </p>
          </div>

          <div>
            <h3 className="text-xl font-semibold mb-2">4. Progress Tracking</h3>
            <p>
              Tools that allow you to record, track, and showcase your
              open-source contribution journey.
            </p>
          </div>

          <div>
            <h3 className="text-xl font-semibold mb-2">
              5. Community Engagement
            </h3>
            <p>
              Opportunities to connect with communities, mentors, and developers
              from around the world.
            </p>
          </div>
        </div>

        <h2 className="text-2xl font-bold mt-8 mb-4">Our Vision</h2>
        <p>
          To become the leading global platform that empowers the next
          generation of developers to contribute to open source with clarity,
          confidence, and purpose, ultimately strengthening the entire
          open-source ecosystem.
        </p>
      </div>
    </div>
  )
}
