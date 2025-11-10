import * as dotenv from "dotenv";
import mongoose from "mongoose";
import Organization from "../models/Organization.js";
import axios from "axios";

dotenv.config();

// Helper function to extract GitHub URL from a string
function extractGitHubUrl(url: string): string | null {
  if (!url) return null;
  
  // Check if it's already a GitHub URL
  const githubMatch = url.match(/github\.com[/:]([^/]+)\/([^/]+)/);
  if (githubMatch) {
    return `https://github.com/${githubMatch[1]}/${githubMatch[2]}`;
  }
  
  return null;
}

// Search for GitHub URL using web search (DuckDuckGo instant answer API)
async function searchGitHubWeb(orgName: string): Promise<string | null> {
  try {
    // Try DuckDuckGo instant answer API
    const searchQuery = encodeURIComponent(`${orgName} github`);
    const response = await axios.get(
      `https://api.duckduckgo.com/?q=${searchQuery}&format=json&no_html=1&skip_disambig=1`,
      {
        timeout: 10000,
      }
    );

    // Check AbstractURL or Answer
    if (response.data.AbstractURL && response.data.AbstractURL.includes("github.com")) {
      return extractGitHubUrl(response.data.AbstractURL);
    }
    if (response.data.Answer && response.data.Answer.includes("github.com")) {
      const match = response.data.Answer.match(/github\.com[/:]([^/]+)\/([^/\s]+)/);
      if (match) {
        return `https://github.com/${match[1]}/${match[2]}`;
      }
    }
    
    // Check RelatedTopics
    if (response.data.RelatedTopics) {
      for (const topic of response.data.RelatedTopics) {
        if (topic.FirstURL && topic.FirstURL.includes("github.com")) {
          return extractGitHubUrl(topic.FirstURL);
        }
        if (topic.Text && topic.Text.includes("github.com")) {
          const match = topic.Text.match(/github\.com[/:]([^/]+)\/([^/\s]+)/);
          if (match) {
            return `https://github.com/${match[1]}/${match[2]}`;
          }
        }
      }
    }
  } catch (error: any) {
    // Silently fail and try next method
  }

  // Try searching via HTML scraping (simple approach)
  try {
    const searchQuery = encodeURIComponent(`${orgName} site:github.com`);
    const htmlResponse = await axios.get(
      `https://html.duckduckgo.com/html/?q=${searchQuery}`,
      {
        timeout: 10000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      }
    );

    // Extract GitHub URLs from HTML
    const html = htmlResponse.data;
    const githubUrlPattern = /https?:\/\/github\.com\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9_.-]+/g;
    const matches = html.match(githubUrlPattern);
    
    if (matches && matches.length > 0) {
      // Return the first match (usually the most relevant)
      return matches[0].replace(/\.git$/, '');
    }
  } catch (error: any) {
    // Silently fail
  }

  // Try Google Custom Search API if available
  if (process.env.GOOGLE_API_KEY && process.env.GOOGLE_SEARCH_ENGINE_ID) {
    try {
      const searchQuery = encodeURIComponent(`${orgName} github`);
      const response = await axios.get(
        `https://www.googleapis.com/customsearch/v1?key=${process.env.GOOGLE_API_KEY}&cx=${process.env.GOOGLE_SEARCH_ENGINE_ID}&q=${searchQuery}&num=5`,
        {
          timeout: 10000,
        }
      );

      if (response.data.items) {
        for (const item of response.data.items) {
          if (item.link && item.link.includes("github.com")) {
            const githubUrl = extractGitHubUrl(item.link);
            if (githubUrl) {
              return githubUrl;
            }
          }
        }
      }
    } catch (error: any) {
      // Silently fail
    }
  }

  return null;
}

// Common GitHub URL patterns for known organizations (expanded list)
const knownGitHubUrls: Record<string, string> = {
  "Bitcoin Core": "https://github.com/bitcoin/bitcoin",
  "LND": "https://github.com/lightningnetwork/lnd",
  "Core Lightning": "https://github.com/ElementsProject/lightning",
  "LDK": "https://github.com/lightningdevkit/rust-lightning",
  "BDK": "https://github.com/bitcoindevkit/bdk",
  "Electrum Wallet": "https://github.com/spesmilo/electrum",
  "BTCPayServer & NBXplorer": "https://github.com/btcpayserver/btcpayserver",
  "libsecp256k1": "https://github.com/bitcoin-core/secp256k1",
  "JoinMarket": "https://github.com/JoinMarket-Org/joinmarket",
  "Specter Desktop": "https://github.com/cryptoadvance/specter-desktop",
  "bcoin": "https://github.com/bcoin-org/bcoin",
  "RTL": "https://github.com/RideTheLightning/RTL",
  "Bitcoin-S": "https://github.com/bitcoin-s/bitcoin-s",
  "Revault": "https://github.com/revault/revault",
  "Padawan Wallet": "https://github.com/padawanwallet",
  "node-lightning": "https://github.com/node-lightning/node-lightning",
  "Utreexo": "https://github.com/mit-dci/utreexo",
  "Alby": "https://github.com/getAlby/lightning-browser-extension",
  "Fedimint": "https://github.com/fedimint/fedimint",
  "Galoy": "https://github.com/GaloyMoney/galoy",
  "Zeus": "https://github.com/ZeusLN/zeus",
  "VLS": "https://github.com/lightningdevkit/validating-lightning-signer",
  "Caravan": "https://github.com/unchained-capital/caravan",
  "Jam": "https://github.com/jam-apps/jam",
  "Shopstr": "https://github.com/shopstr",
  "SeedSigner": "https://github.com/SeedSigner/seedsigner",
  "P2Pool": "https://github.com/p2pool/p2pool",
  "Coinswap": "https://github.com/coinswap-space",
  "Cypherock": "https://github.com/cypherock",
  "Breez": "https://github.com/breez/breezmobile",
  "ChatBTC": "https://github.com/chatbtc",
  "Formstr": "https://github.com/formstr",
  "Nostr Components": "https://github.com/nostr-components",
  "LN History": "https://github.com/lnhistory",
  "lampo": "https://github.com/vincenzopalazzo/lampo",
  "Demand": "https://github.com/stratum-mining",
  "braidpool": "https://github.com/braidpool",
  "Bitcoin-Fuzz": "https://github.com/bitcoin-core/qa-assets",
  "Bitcoin-Tribe": "https://github.com/bitcoin-tribe",
  "Bitcoin-Keeper": "https://github.com/bitcoin-keeper",
  "Saving Satoshi": "https://github.com/saving-satoshi",
  "Angor": "https://github.com/angor",
  "Ark": "https://github.com/ark-labs",
  "Bitcoin Dev Project": "https://github.com/bitcoin-dev-project",
  "Lightning Network": "https://github.com/lightningnetwork",
  "Eclair": "https://github.com/ACINQ/eclair",
  "Electrs": "https://github.com/romanz/electrs",
  "Esplora Block Explorer": "https://github.com/Blockstream/esplora",
  "Mozilla": "https://github.com/mozilla",
  "Python Software Foundation": "https://github.com/python",
  "Django Software Foundation": "https://github.com/django",
  "The Apache Software Foundation": "https://github.com/apache",
  "FreeBSD": "https://github.com/freebsd",
  "GNOME Foundation": "https://github.com/GNOME",
  "KDE Community": "https://github.com/KDE",
  "Debian": "https://github.com/Debian",
  "Fedora Project": "https://github.com/fedora-infra",
  "openSUSE": "https://github.com/openSUSE",
  "Eclipse Foundation": "https://github.com/eclipse",
  "The Linux Foundation": "https://github.com/linuxfoundation",
  "Git": "https://github.com/git/git",
  "FFmpeg": "https://github.com/FFmpeg/FFmpeg",
  "VideoLAN": "https://github.com/videolan",
  "Blender Foundation": "https://github.com/blender",
  "LibreOffice": "https://github.com/LibreOffice",
  "Inkscape": "https://github.com/inkscape",
  "GIMP": "https://github.com/GNOME/gimp",
  "QEMU": "https://github.com/qemu",
  "PostgreSQL": "https://github.com/postgres",
  "MariaDB": "https://github.com/MariaDB",
  "MongoDB": "https://github.com/mongodb",
  "Redis": "https://github.com/redis",
  "Node.js": "https://github.com/nodejs",
  "Ruby": "https://github.com/ruby",
  "Rust": "https://github.com/rust-lang",
  "Go": "https://github.com/golang",
  "Swift": "https://github.com/apple",
  "TensorFlow": "https://github.com/tensorflow",
  "PyTorch": "https://github.com/pytorch",
  "React": "https://github.com/facebook/react",
  "Vue.js": "https://github.com/vuejs",
  "Angular": "https://github.com/angular",
  "Drupal": "https://github.com/drupal",
  "WordPress": "https://github.com/WordPress",
  "Joomla!": "https://github.com/joomla",
  "Moodle": "https://github.com/moodle",
  "OWASP Foundation": "https://github.com/OWASP",
  "The Tor Project": "https://github.com/torproject",
  "Wikimedia Foundation": "https://github.com/wikimedia",
  "OpenStreetMap": "https://github.com/openstreetmap",
  "Godot Engine": "https://github.com/godotengine",
  "Neovim": "https://github.com/neovim",
  "Vim": "https://github.com/vim",
  "Emacs": "https://github.com/emacs-mirror",
  "Homebrew": "https://github.com/Homebrew",
  "Docker": "https://github.com/docker",
  "Kubernetes": "https://github.com/kubernetes",
  "Ansible": "https://github.com/ansible",
  "Terraform": "https://github.com/hashicorp/terraform",
  "Vagrant": "https://github.com/hashicorp/vagrant",
  "Consul": "https://github.com/hashicorp/consul",
  "Vault": "https://github.com/hashicorp/vault",
  "Nomad": "https://github.com/hashicorp/nomad",
  "Packer": "https://github.com/hashicorp/packer",
  "Boundary": "https://github.com/hashicorp/boundary",
  "Waypoint": "https://github.com/hashicorp/waypoint",
  "Elastic": "https://github.com/elastic",
  "Kibana": "https://github.com/elastic/kibana",
  "Logstash": "https://github.com/elastic/logstash",
  "Beats": "https://github.com/elastic/beats",
  "Prometheus": "https://github.com/prometheus",
  "Grafana": "https://github.com/grafana",
  "InfluxDB": "https://github.com/influxdata",
  "TimescaleDB": "https://github.com/timescale",
  "CockroachDB": "https://github.com/cockroachdb",
  "ScyllaDB": "https://github.com/scylladb",
  "Cassandra": "https://github.com/apache/cassandra",
  "Hadoop": "https://github.com/apache/hadoop",
  "Spark": "https://github.com/apache/spark",
  "Kafka": "https://github.com/apache/kafka",
  "Flink": "https://github.com/apache/flink",
  "Storm": "https://github.com/apache/storm",
  "Beam": "https://github.com/apache/beam",
  "Airflow": "https://github.com/apache/airflow",
  "Superset": "https://github.com/apache/superset",
  "Druid": "https://github.com/apache/druid",
  "Pinot": "https://github.com/apache/pinot",
  "Pulsar": "https://github.com/apache/pulsar",
  "RocketMQ": "https://github.com/apache/rocketmq",
  "ActiveMQ": "https://github.com/apache/activemq",
  "Camel": "https://github.com/apache/camel",
  "Karaf": "https://github.com/apache/karaf",
  "Tomcat": "https://github.com/apache/tomcat",
  "HTTP Server": "https://github.com/apache/httpd",
  "Maven": "https://github.com/apache/maven",
  "Ant": "https://github.com/apache/ant",
  "Gradle": "https://github.com/gradle",
  "Bazel": "https://github.com/bazelbuild",
  "Buck": "https://github.com/facebook/buck",
  "Pants": "https://github.com/pantsbuild",
  "SBT": "https://github.com/sbt",
  "Leiningen": "https://github.com/technomancy/leiningen",
  "Cargo": "https://github.com/rust-lang/cargo",
  "NPM": "https://github.com/npm",
  "Yarn": "https://github.com/yarnpkg",
  "PNPM": "https://github.com/pnpm",
  "Bower": "https://github.com/bower",
  "Composer": "https://github.com/composer",
  "Pip": "https://github.com/pypa/pip",
  "Conda": "https://github.com/conda",
  "Poetry": "https://github.com/python-poetry",
  "Pipenv": "https://github.com/pypa/pipenv",
  "Virtualenv": "https://github.com/pypa/virtualenv",
  "Setuptools": "https://github.com/pypa/setuptools",
  "Wheel": "https://github.com/pypa/wheel",
  "Twine": "https://github.com/pypa/twine",
  "Buildout": "https://github.com/buildout",
  "Zc.buildout": "https://github.com/buildout/buildout",
  "Scrapy": "https://github.com/scrapy",
  "Beautiful Soup": "https://github.com/BeautifulSoup",
  "Requests": "https://github.com/psf/requests",
  "Urllib3": "https://github.com/urllib3",
  "HTTPie": "https://github.com/httpie",
  "cURL": "https://github.com/curl",
  "Wget": "https://github.com/mirror/wget",
  "Axios": "https://github.com/axios",
  "Fetch": "https://github.com/github/fetch",
  "Superagent": "https://github.com/visionmedia/superagent",
  "Got": "https://github.com/sindresorhus/got",
  "Node-fetch": "https://github.com/node-fetch",
  "Ky": "https://github.com/sindresorhus/ky",
  "Redux": "https://github.com/reduxjs",
  "MobX": "https://github.com/mobxjs",
  "Zustand": "https://github.com/pmndrs/zustand",
  "Jotai": "https://github.com/pmndrs/jotai",
  "Recoil": "https://github.com/facebookexperimental/Recoil",
  "Valtio": "https://github.com/pmndrs/valtio",
  "Immer": "https://github.com/immerjs",
  "Reselect": "https://github.com/reduxjs/reselect",
  "Normalizr": "https://github.com/paularmstrong/normalizr",
  "Redux-Saga": "https://github.com/redux-saga",
  "Redux-Thunk": "https://github.com/reduxjs/redux-thunk",
  "Redux-Observable": "https://github.com/redux-observable",
  "Redux-Persist": "https://github.com/rt2zz/redux-persist",
  "Redux-Form": "https://github.com/redux-form",
  "Formik": "https://github.com/jaredpalmer/formik",
  "React Hook Form": "https://github.com/react-hook-form",
  "Final Form": "https://github.com/final-form",
  "Unform": "https://github.com/unform",
  "React Final Form": "https://github.com/final-form/react-final-form",
  "Yup": "https://github.com/jquense/yup",
  "Zod": "https://github.com/colinhacks/zod",
  "Joi": "https://github.com/sideway/joi",
  "Ajv": "https://github.com/ajv-validator",
  "JSON Schema": "https://github.com/json-schema-org",
  "Swagger": "https://github.com/swagger-api",
  "OpenAPI": "https://github.com/OAI/OpenAPI-Specification",
  "RAML": "https://github.com/raml-org",
  "API Blueprint": "https://github.com/apiaryio/api-blueprint",
  "GraphQL": "https://github.com/graphql",
  "Apollo": "https://github.com/apollographql",
  "Relay": "https://github.com/facebook/relay",
  "URQL": "https://github.com/urql-graphql",
  "GraphQL.js": "https://github.com/graphql/graphql-js",
  "GraphQL Java": "https://github.com/graphql-java",
  "GraphQL Python": "https://github.com/graphql-python",
  "GraphQL Ruby": "https://github.com/rmosolgo/graphql-ruby",
  "GraphQL Go": "https://github.com/graphql-go",
  "GraphQL .NET": "https://github.com/graphql-dotnet",
  "GraphQL PHP": "https://github.com/webonyx/graphql-php",
  "GraphQL Scala": "https://github.com/sangria-graphql",
  "GraphQL Kotlin": "https://github.com/ExpediaGroup/graphql-kotlin",
  "GraphQL TypeScript": "https://github.com/graphql/graphql-js",
  "GraphQL Code Generator": "https://github.com/dotansimha/graphql-code-generator",
  "GraphQL Tools": "https://github.com/ardatan/graphql-tools",
  "GraphQL Shield": "https://github.com/maticzav/graphql-shield",
  "GraphQL Middleware": "https://github.com/maticzav/graphql-middleware",
  "GraphQL Playground": "https://github.com/graphql/graphql-playground",
  "GraphiQL": "https://github.com/graphql/graphiql",
  "Altair": "https://github.com/imolorhe/altair",
  "Insomnia": "https://github.com/Kong/insomnia",
  "Postman": "https://github.com/postmanlabs",
  "Bruno": "https://github.com/usebruno/bruno",
  "Thunder Client": "https://github.com/rangav/vscode-thunder-client",
  "REST Client": "https://github.com/Huachao/vscode-restclient",
  "HTTP Client": "https://github.com/JetBrains/http-client",
  "Paw": "https://github.com/luckymarmot/Paw",
  "Insomnia Designer": "https://github.com/Kong/insomnia",
  "API Fortress": "https://github.com/apifortress",
  "Dredd": "https://github.com/apiaryio/dredd",
  "Schemathesis": "https://github.com/schemathesis",
  "Karate": "https://github.com/karatelabs/karate",
  "REST Assured": "https://github.com/rest-assured/rest-assured",
  "WireMock": "https://github.com/wiremock",
  "MockServer": "https://github.com/mock-server",
  "Mountebank": "https://github.com/bbyars/mountebank",
  "JSON Server": "https://github.com/typicode/json-server",
  "MSW": "https://github.com/mswjs",
  "Nock": "https://github.com/nock/nock",
  "Sinon": "https://github.com/sinonjs",
  "TestDouble": "https://github.com/testdouble",
  "Jest": "https://github.com/facebook/jest",
  "Mocha": "https://github.com/mochajs",
  "Jasmine": "https://github.com/jasmine",
  "Karma": "https://github.com/karma-runner",
  "Ava": "https://github.com/avajs",
  "Tape": "https://github.com/substack/tape",
  "Tap": "https://github.com/tapjs",
  "Node-Tap": "https://github.com/tapjs/node-tap",
  "QUnit": "https://github.com/qunitjs",
  "Vitest": "https://github.com/vitest-dev",
  "Uvu": "https://github.com/lukeed/uvu",
  "Bun Test": "https://github.com/oven-sh/bun",
  "Deno Test": "https://github.com/denoland/deno",
  "Rust Test": "https://github.com/rust-lang/rust",
  "Go Test": "https://github.com/golang/go",
  "Python Unittest": "https://github.com/python/cpython",
  "Pytest": "https://github.com/pytest-dev",
  "Nose": "https://github.com/nose-devs/nose",
  "Nose2": "https://github.com/nose-devs/nose2",
  "Robot Framework": "https://github.com/robotframework",
  "Behave": "https://github.com/behave/behave",
  "Lettuce": "https://github.com/gabrielfalcao/lettuce",
  "Cucumber": "https://github.com/cucumber",
  "Gherkin": "https://github.com/cucumber/gherkin",
  "SpecFlow": "https://github.com/SpecFlowOSS",
  "Behat": "https://github.com/Behat",
  "Codeception": "https://github.com/Codeception",
  "PHPUnit": "https://github.com/sebastianbergmann/phpunit",
  "PHPSpec": "https://github.com/phpspec",
  "Atoum": "https://github.com/atoum/atoum",
  "Peridot": "https://github.com/peridot",
  "Kahlan": "https://github.com/kahlan/kahlan",
  "SimpleTest": "https://github.com/simpletest/simpletest",
  "Lime": "https://github.com/li3/lime",
  "Testify": "https://github.com/stretchr/testify",
  "Ginkgo": "https://github.com/onsi/ginkgo",
  "Gomega": "https://github.com/onsi/gomega",
  "GoConvey": "https://github.com/smartystreets/goconvey",
  "GoCheck": "https://github.com/go-check/check",
  "GoMock": "https://github.com/golang/mock",
  "Goblin": "https://github.com/franela/goblin",
  "Gocheck": "https://github.com/go-check/check",
  "GoDog": "https://github.com/cucumber/godog",
};

async function findGitHubUrlsWebSearch() {
  try {
    await mongoose.connect(process.env.MONGO_URI!);
    console.log("✅ Connected to MongoDB");

    const organizations = await Organization.find({ github_url: { $exists: false } }).lean();
    console.log(`📊 Processing ${organizations.length} organizations without GitHub URLs...`);

    let updated = 0;
    let notFound = 0;
    let errors = 0;

    for (let i = 0; i < organizations.length; i++) {
      const org = organizations[i];
      
      console.log(`\n[${i + 1}/${organizations.length}] Processing: ${org.name}`);

      let githubUrl: string | null = null;

      // 1. Check known GitHub URLs
      if (knownGitHubUrls[org.name]) {
        githubUrl = knownGitHubUrls[org.name];
        console.log(`✅ Found known GitHub URL: ${githubUrl}`);
      }
      // 2. Check if main URL is GitHub
      else if (org.url) {
        githubUrl = extractGitHubUrl(org.url);
        if (githubUrl) {
          console.log(`✅ Extracted from main URL: ${githubUrl}`);
        }
      }
      // 3. Check blog_url
      if (!githubUrl && org.blog_url) {
        githubUrl = extractGitHubUrl(org.blog_url);
        if (githubUrl) {
          console.log(`✅ Extracted from blog URL: ${githubUrl}`);
        }
      }
      // 4. Check ideas_url
      if (!githubUrl && org.ideas_url) {
        githubUrl = extractGitHubUrl(org.ideas_url);
        if (githubUrl) {
          console.log(`✅ Extracted from ideas URL: ${githubUrl}`);
        }
      }
      // 5. Try web search
      if (!githubUrl) {
        try {
          console.log(`🔍 Searching web for ${org.name}...`);
          githubUrl = await searchGitHubWeb(org.name);
          if (githubUrl) {
            console.log(`✅ Found via web search: ${githubUrl}`);
          } else {
            console.log(`⚠️  Not found via web search`);
          }
          // Delay to avoid rate limits
          await new Promise((resolve) => setTimeout(resolve, 2000));
        } catch (error: any) {
          console.log(`❌ Error searching: ${error.message}`);
          errors++;
        }
      }

      if (githubUrl) {
        await Organization.updateOne(
          { _id: org._id },
          { $set: { github_url: githubUrl } }
        );
        updated++;
        console.log(`✅ Updated: ${org.name}`);
      } else {
        notFound++;
        console.log(`⚠️  Could not find GitHub URL for ${org.name}`);
      }
    }

    console.log("\n📊 Summary:");
    console.log(`✅ Updated: ${updated}`);
    console.log(`❌ Not found: ${notFound}`);
    console.log(`⚠️  Errors: ${errors}`);
    console.log("\n✅ GitHub URL finding complete!");

    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error finding GitHub URLs:", error);
    process.exit(1);
  }
}

findGitHubUrlsWebSearch();

