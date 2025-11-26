export default function AboutUsPage() {
  return (
    <div className="container mx-auto px-4 py-16 max-w-4xl">
      <h1 className="text-4xl font-bold mb-4">About Us</h1>
      <p className="text-muted-foreground mb-8">
        Last updated on Nov 25th 2025
      </p>

      <div className="prose prose-lg dark:prose-invert max-w-none space-y-6">
        <p>
          OS Atlas is a comprehensive platform designed to streamline and
          enhance the experience of contributing to open-source software. We
          provide structured guidance, curated resources, and intuitive tools
          that enable individuals—ranging from beginners to experienced
          developers—to participate confidently in the global open-source
          ecosystem.
        </p>

        <p>
          At OS Atlas, we recognize that entering the open-source domain can be
          challenging due to scattered information, unclear contribution
          pathways, and complex project structures. Our platform addresses these
          barriers by offering a centralized, organized, and accessible
          environment for exploring and contributing to open-source projects.
        </p>

        <h2 className="text-2xl font-bold mt-8 mb-4">Our Mission</h2>
        <p>
          To make open-source contribution accessible, organized, and achievable
          for everyone by providing a structured ecosystem that supports
          learning, exploration, and meaningful collaboration.
        </p>

        <h2 className="text-2xl font-bold mt-8 mb-4">Our Purpose</h2>
        <ul className="list-disc pl-6 space-y-2">
          <li>
            To simplify the process of discovering relevant open-source
            projects.
          </li>
          <li>
            To enable contributors to understand contribution guidelines and
            best practices.
          </li>
          <li>
            To offer reliable, high-quality resources that support continuous
            learning.
          </li>
          <li>
            To foster a global community of contributors, mentors, and
            maintainers.
          </li>
        </ul>

        <h2 className="text-2xl font-bold mt-8 mb-4">What We Provide</h2>
        <ul className="list-disc pl-6 space-y-3">
          <li>
            <strong>Project Discovery:</strong> A systematic approach to
            identifying open-source repositories aligned with user interests and
            expertise.
          </li>
          <li>
            <strong>Contributor Guidance:</strong> Clear, step-by-step
            instructions to help individuals navigate contribution workflows.
          </li>
          <li>
            <strong>Resource Library:</strong> Curated educational materials,
            documentation, and best practices to support skill development.
          </li>
          <li>
            <strong>Progress Tracking:</strong> Tools to help contributors
            monitor, record, and present their contribution journey.
          </li>
          <li>
            <strong>Community Engagement:</strong> Opportunities to connect with
            open-source communities across the world.
          </li>
        </ul>

        <h2 className="text-2xl font-bold mt-8 mb-4">Our Vision</h2>
        <p>
          To become the leading platform that empowers the next generation of
          developers to engage in open-source contribution with clarity,
          confidence, and purpose—ultimately strengthening the global
          open-source ecosystem.
        </p>
      </div>
    </div>
  )
}
