/**
 * Technology logos mapping
 * Maps technology names to their logo URLs (using CDN or local assets)
 */

// Using DevIcons CDN for technology logos
const DEVICONS_CDN = "https://cdn.jsdelivr.net/gh/devicons/devicon/icons"

// Technology logo mappings
export const technologyLogos: Record<string, string> = {
  // Programming Languages
  Python: `${DEVICONS_CDN}/python/python-original.svg`,
  "C++": `${DEVICONS_CDN}/cplusplus/cplusplus-original.svg`,
  C: `${DEVICONS_CDN}/c/c-original.svg`,
  Java: `${DEVICONS_CDN}/java/java-original.svg`,
  JavaScript: `${DEVICONS_CDN}/javascript/javascript-original.svg`,
  TypeScript: `${DEVICONS_CDN}/typescript/typescript-original.svg`,
  Rust: `${DEVICONS_CDN}/rust/rust-plain.svg`,
  Go: `${DEVICONS_CDN}/go/go-original.svg`,
  Ruby: `${DEVICONS_CDN}/ruby/ruby-original.svg`,
  PHP: `${DEVICONS_CDN}/php/php-original.svg`,
  Swift: `${DEVICONS_CDN}/swift/swift-original.svg`,
  Kotlin: `${DEVICONS_CDN}/kotlin/kotlin-original.svg`,
  Scala: `${DEVICONS_CDN}/scala/scala-original.svg`,
  R: `${DEVICONS_CDN}/r/r-original.svg`,
  Perl: `${DEVICONS_CDN}/perl/perl-original.svg`,
  Lua: `${DEVICONS_CDN}/lua/lua-original.svg`,
  Dart: `${DEVICONS_CDN}/dart/dart-original.svg`,
  Elixir: `${DEVICONS_CDN}/elixir/elixir-original.svg`,
  Erlang: `${DEVICONS_CDN}/erlang/erlang-original.svg`,
  Haskell: `${DEVICONS_CDN}/haskell/haskell-original.svg`,
  OCaml: `${DEVICONS_CDN}/ocaml/ocaml-original.svg`,
  Clojure: `${DEVICONS_CDN}/clojure/clojure-original.svg`,
  "F#": `${DEVICONS_CDN}/fsharp/fsharp-original.svg`,

  // Web Technologies
  HTML: `${DEVICONS_CDN}/html5/html5-original.svg`,
  CSS: `${DEVICONS_CDN}/css3/css3-original.svg`,
  React: `${DEVICONS_CDN}/react/react-original.svg`,
  "Vue.js": `${DEVICONS_CDN}/vuejs/vuejs-original.svg`,
  Angular: `${DEVICONS_CDN}/angularjs/angularjs-original.svg`,
  "Node.js": `${DEVICONS_CDN}/nodejs/nodejs-original.svg`,
  Django: `${DEVICONS_CDN}/django/django-plain.svg`,
  Flask: `${DEVICONS_CDN}/flask/flask-original.svg`,
  Express: `${DEVICONS_CDN}/express/express-original.svg`,
  "Next.js": `${DEVICONS_CDN}/nextjs/nextjs-original.svg`,
  "Nuxt.js": `${DEVICONS_CDN}/nuxtjs/nuxtjs-original.svg`,
  Svelte: `${DEVICONS_CDN}/svelte/svelte-original.svg`,

  // Databases
  PostgreSQL: `${DEVICONS_CDN}/postgresql/postgresql-original.svg`,
  MySQL: `${DEVICONS_CDN}/mysql/mysql-original.svg`,
  MongoDB: `${DEVICONS_CDN}/mongodb/mongodb-original.svg`,
  Redis: `${DEVICONS_CDN}/redis/redis-original.svg`,
  SQLite: `${DEVICONS_CDN}/sqlite/sqlite-original.svg`,
  SQL: `${DEVICONS_CDN}/postgresql/postgresql-original.svg`, // Using PostgreSQL icon as generic SQL
  Cassandra: `${DEVICONS_CDN}/cassandra/cassandra-original.svg`,
  Elasticsearch: `${DEVICONS_CDN}/elasticsearch/elasticsearch-original.svg`,

  // DevOps & Tools
  Docker: `${DEVICONS_CDN}/docker/docker-original.svg`,
  Kubernetes: `${DEVICONS_CDN}/kubernetes/kubernetes-plain.svg`,
  Git: `${DEVICONS_CDN}/git/git-original.svg`,
  GitHub: `${DEVICONS_CDN}/github/github-original.svg`,
  GitLab: `${DEVICONS_CDN}/gitlab/gitlab-original.svg`,
  Jenkins: `${DEVICONS_CDN}/jenkins/jenkins-original.svg`,
  "CI/CD": `${DEVICONS_CDN}/github/github-original.svg`,
  "GitHub Actions": `${DEVICONS_CDN}/githubactions/githubactions-original.svg`,
  Terraform: `${DEVICONS_CDN}/terraform/terraform-original.svg`,
  Ansible: `${DEVICONS_CDN}/ansible/ansible-original.svg`,
  Prometheus: `${DEVICONS_CDN}/prometheus/prometheus-original.svg`,
  Grafana: `${DEVICONS_CDN}/grafana/grafana-original.svg`,

  // Frameworks & Libraries
  TensorFlow: `${DEVICONS_CDN}/tensorflow/tensorflow-original.svg`,
  PyTorch: `${DEVICONS_CDN}/pytorch/pytorch-original.svg`,
  OpenCV: `${DEVICONS_CDN}/opencv/opencv-original.svg`,
  OpenGL: `${DEVICONS_CDN}/opengl/opengl-original.svg`,
  Vulkan: `${DEVICONS_CDN}/vulkan/vulkan-original.svg`,
  Qt: `${DEVICONS_CDN}/qt/qt-original.svg`,
  GTK: `${DEVICONS_CDN}/gtk/gtk-original.svg`,
  Electron: `${DEVICONS_CDN}/electron/electron-original.svg`,
  ROS: `${DEVICONS_CDN}/ros/ros-original.svg`,

  // Other common technologies
  Linux: `${DEVICONS_CDN}/linux/linux-original.svg`,
  Android: `${DEVICONS_CDN}/android/android-original.svg`,
  iOS: `${DEVICONS_CDN}/apple/apple-original.svg`,
  Web: `${DEVICONS_CDN}/html5/html5-original.svg`,
  REST: `${DEVICONS_CDN}/express/express-original.svg`,
  GraphQL: `${DEVICONS_CDN}/graphql/graphql-plain.svg`,
  WebSocket: `${DEVICONS_CDN}/websocket/websocket-original.svg`,
  SSH: `${DEVICONS_CDN}/linux/linux-original.svg`,
  Assembly: `${DEVICONS_CDN}/c/c-original.svg`,
  GPU: `${DEVICONS_CDN}/nvidia/nvidia-original.svg`,
  AI: `${DEVICONS_CDN}/tensorflow/tensorflow-original.svg`,
  "Machine Learning": `${DEVICONS_CDN}/tensorflow/tensorflow-original.svg`,
}

/**
 * Get the logo URL for a technology
 */
export function getTechnologyLogo(technology: string): string | null {
  return technologyLogos[technology] || null
}

/**
 * Check if a technology has a logo
 */
export function hasTechnologyLogo(technology: string): boolean {
  return technology in technologyLogos
}
