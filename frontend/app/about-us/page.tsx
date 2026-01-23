export default function AboutUsPage() {
  return (
    <div className="container mx-auto px-4 pt-24 pb-16 max-w-4xl">
      {/* Header Section */}
      <div className="text-center mb-16">
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-4 bg-gradient-to-b from-foreground to-foreground/70 bg-clip-text text-transparent">
          About Us
        </h1>
        <p className="text-muted-foreground text-lg font-medium">
          Empowering contributors, strengthening the open-source ecosystem.
        </p>
      </div>

      {/* Main Content Card */}
      <div className="bg-card/50 backdrop-blur-sm border rounded-2xl p-8 md:p-12 shadow-sm transition-all hover:shadow-md mb-8">
        <div className="prose prose-zinc dark:prose-invert max-w-none prose-headings:font-bold prose-h2:text-2xl prose-h2:mt-12 prose-h2:mb-6 prose-p:leading-relaxed prose-li:marker:text-primary">
          <p className="lead text-xl text-muted-foreground font-medium mb-8">
            OS Atlas is a comprehensive platform built to simplify and improve
            the experience of contributing to open-source software. Our goal is
            to make it easier for individuals—whether beginners or experienced
            developers—to explore, understand, and participate in the global
            open-source ecosystem with confidence.
          </p>

          <p>
            We understand that entering the world of open-source can feel
            overwhelming. Information is scattered, contribution steps are
            unclear, and project structures can be complex. OS Atlas solves
            these challenges by providing a single, organized, and accessible
            space to learn, discover, and contribute effectively.
          </p>

          <h2>Our Mission</h2>
          <p className="text-lg font-medium text-foreground/80 border-l-4 border-primary pl-4 italic">
            To make open-source contribution accessible, structured, and
            achievable for everyone by providing the right tools, guidance, and
            support needed to grow and succeed.
          </p>

          <h2>Our Purpose</h2>
          <p>We exist to:</p>
          <ul className="grid md:grid-cols-2 gap-4 list-none pl-0">
            <li className="bg-muted/30 p-4 rounded-lg border border-border/30">
              <span className="text-primary font-bold mr-2">✓</span> Simplify
              discovery of projects suited to your skills
            </li>
            <li className="bg-muted/30 p-4 rounded-lg border border-border/30">
              <span className="text-primary font-bold mr-2">✓</span> Clarify
              contribution guidelines and workflows
            </li>
            <li className="bg-muted/30 p-4 rounded-lg border border-border/30">
              <span className="text-primary font-bold mr-2">✓</span> Provide
              high-quality learning resources
            </li>
            <li className="bg-muted/30 p-4 rounded-lg border border-border/30">
              <span className="text-primary font-bold mr-2">✓</span> Build a
              global community of mentors & maintainers
            </li>
          </ul>

          <h2>What We Provide</h2>
          <div className="grid md:grid-cols-2 gap-6 not-prose my-8">
            <div className="p-6 rounded-xl bg-gradient-to-br from-muted/50 to-muted/10 border border-border/50 hover:border-primary/50 transition-colors">
              <h3 className="text-xl font-bold mb-2 text-foreground">
                Project Discovery
              </h3>
              <p className="text-muted-foreground text-sm">
                A guided way to find open-source repositories that match your
                interests, goals, and skill level.
              </p>
            </div>
            <div className="p-6 rounded-xl bg-gradient-to-br from-muted/50 to-muted/10 border border-border/50 hover:border-primary/50 transition-colors">
              <h3 className="text-xl font-bold mb-2 text-foreground">
                Contributor Guidance
              </h3>
              <p className="text-muted-foreground text-sm">
                Step-by-step instructions to help you understand workflows and
                get started easily.
              </p>
            </div>
            <div className="p-6 rounded-xl bg-gradient-to-br from-muted/50 to-muted/10 border border-border/50 hover:border-primary/50 transition-colors">
              <h3 className="text-xl font-bold mb-2 text-foreground">
                Resource Library
              </h3>
              <p className="text-muted-foreground text-sm">
                Curated tutorials, documentation, and guides to support your
                learning journey.
              </p>
            </div>
            <div className="p-6 rounded-xl bg-gradient-to-br from-muted/50 to-muted/10 border border-border/50 hover:border-primary/50 transition-colors">
              <h3 className="text-xl font-bold mb-2 text-foreground">
                Progress Tracking
              </h3>
              <p className="text-muted-foreground text-sm">
                Tools that allow you to record, track, and showcase your
                contribution journey.
              </p>
            </div>
          </div>

          <h2>Our Vision</h2>
          <p>
            To become the leading global platform that empowers the next
            generation of developers to contribute to open source with clarity,
            confidence, and purpose, ultimately strengthening the entire
            open-source ecosystem.
          </p>
        </div>
      </div>
    </div>
  )
}
