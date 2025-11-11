import dotenv from "dotenv";
import mongoose from "mongoose";
import Organization from "../../models/Organization.js";
import slugify from "slugify";

dotenv.config();

interface StudentProject {
  studentName: string;
  projectDescription: string;
  organization: string;
}

const sob2024Data: StudentProject[] = [
  {
    studentName: "Aarav Mehta",
    projectDescription: "Super private P2P onchain pipeline for RoboSats",
    organization: "Robosats",
  },
  {
    studentName: "Aashutosh Sapkota",
    projectDescription: "Content creation for Angor",
    organization: "Blockcore",
  },
  {
    studentName: "Abhijay jain",
    projectDescription:
      "Calling All Puppet Enthusiasts, Spiral is Looking for Creative Contributors",
    organization: "Here Comes Bitcoin",
  },
  {
    studentName: "Abhinav Agarwalla",
    projectDescription: "Improve Floresta's testing",
    organization: "Floresta",
  },
  {
    studentName: "Abhishek Patidar",
    projectDescription: "Add firmware update functionality",
    organization: "Pyasic",
  },
  {
    studentName: "Ajeet Tiwari",
    projectDescription: "Activity CSV Report Export Feature",
    organization: "Zeus",
  },
  {
    studentName: "Amit Kumar Prasad",
    projectDescription: '"Coin Control" for Jam',
    organization: "Jam",
  },
  {
    studentName: "Amit Panwar",
    projectDescription: "RoboSats torified desktop app (Windows / MacOS / Linux)",
    organization: "Robosats",
  },
  {
    studentName: "Arilewola Sodiq",
    projectDescription: "Reimagining the design for a stateless coordinator",
    organization: "Caravan",
  },
  {
    studentName: "Ayman Mohammed",
    projectDescription: "Add ES Modules support to the ecosystem",
    organization: "BitcoinJS",
  },
  {
    studentName: "Bhavesh Gupta",
    projectDescription: "Redesign fidelity bond creation flow",
    organization: "Jam",
  },
  {
    studentName: "Bhuvan Ade",
    projectDescription: "State of the union for LN UX",
    organization: "Bitcoin-Design",
  },
  {
    studentName: "Bryan Elee",
    projectDescription: "Extend Bitcoin blockchain support in Cypherock X1",
    organization: "Cypherock",
  },
  {
    studentName: "deeksha satapathy",
    projectDescription: "Redesign the Border Wallets website",
    organization: "Bitcoin-Design",
  },
  {
    studentName: "Dhruv Bhanushali",
    projectDescription: "Convert indexer from Mongodb to PostgresSQL",
    organization: "Blockcore",
  },
  {
    studentName: "Divyansh Gupta",
    projectDescription: "BDK Wallet Infrastructure",
    organization: "Coinswap",
  },
  {
    studentName: "Felix Boeck",
    projectDescription: "Super private P2P onchain pipeline for RoboSats",
    organization: "Robosats",
  },
  {
    studentName: "Harsh Pratap Singh",
    projectDescription: "Write a fedimint module",
    organization: "Fedimint",
  },
  {
    studentName: "Harshil Jani",
    projectDescription: "R&D: Multisig wallet health dashboard",
    organization: "Caravan",
  },
  {
    studentName: "Harshit Verma",
    projectDescription: "RGB support with an experimental version of lampo #191",
    organization: "lampo",
  },
  {
    studentName: "Ian Slane",
    projectDescription: "Unified QR code support for LDK Node",
    organization: "LDK",
  },
  {
    studentName: "Jayendra Madaram",
    projectDescription: "Develop Channel Based Payouts for Braidpool",
    organization: "braidpool",
  },
  {
    studentName: "Joao Gabriel Leal de Andrade Barbosa",
    projectDescription: "Move Floresta from async-std to tokio",
    organization: "Floresta",
  },
  {
    studentName: "Kartik Agarwala",
    projectDescription: "de/serialization of Bitcoin protocol network messages",
    organization: "Bitcoin-Fuzz",
  },
  {
    studentName: "Luis Schwab",
    projectDescription: "Update bdkbitcoindrpc module to work with a pruned bitcoind node",
    organization: "BDK",
  },
  {
    studentName: "Max Rantil",
    projectDescription: "Lightning Protocol: Private Connection Address",
    organization: "Core-Lightning",
  },
  {
    studentName: "Mohamed Awnallah",
    projectDescription: "Distributed Mission Control",
    organization: "LND",
  },
  {
    studentName: "Mohit kumar",
    projectDescription: "Sync Taker via CBF",
    organization: "Coinswap",
  },
  {
    studentName: "Mrigesh Thakur",
    projectDescription: "Fee bumping support in Caravan",
    organization: "Caravan",
  },
  {
    studentName: "Mukund Gupta",
    projectDescription: "Bitcoin Block Parser",
    organization: "python-bitcoin-utils",
  },
  {
    studentName: "Nithish Karthik Shanmugasundaram",
    projectDescription: "Make Gocoin wallet remotely controllable from client's Web UI",
    organization: "gocoin",
  },
  {
    studentName: "Njokom Alain Junior",
    projectDescription: "Implement new getcfilters message for utreexo roots",
    organization: "Utreexo",
  },
  {
    studentName: "Ogenna Daniel",
    projectDescription: "Content creation for Angor",
    organization: "Blockcore",
  },
  {
    studentName: "Prabhat Verma",
    projectDescription: "Reviewing and testing improvements for Bitcoin Core",
    organization: "Bitcoin-Core",
  },
  {
    studentName: "Prakhar Agarwal",
    projectDescription: "Multi account feature in galoy-mobile / Blink Wallet app",
    organization: "Galoy",
  },
  {
    studentName: "Raehat Singh Nanda",
    projectDescription: "CLN: Research Project on CLN Pay Plugin",
    organization: "Core-Lightning",
  },
  {
    studentName: "Rajat Khanduri",
    projectDescription: "BDK Wallet Infrastructure",
    organization: "Coinswap",
  },
  {
    studentName: "Rishi Kumar",
    projectDescription: "Optimization and Security Enhancements for Galoy/Blink",
    organization: "Galoy",
  },
  {
    studentName: "Sahil Mandi",
    projectDescription: "Let's make RoboSats pretty (UI/UX design)",
    organization: "Robosats",
  },
  {
    studentName: "Saksham Gupta",
    projectDescription: '"Improved Scheduled Transactions" for Jam',
    organization: "Jam",
  },
  {
    studentName: "Sanya Malhotra",
    projectDescription: "Bitcoin UI Gallery",
    organization: "Bitcoin-Design",
  },
  {
    studentName: "Shashank Shekhar Singh",
    projectDescription: "SQLite Database for libbitcoin",
    organization: "libbitcoin",
  },
  {
    studentName: "Shashank Trivedi",
    projectDescription: "Move Floresta from async-std to tokio",
    organization: "Floresta",
  },
  {
    studentName: "Sushant Faujdar",
    projectDescription:
      "Calling All Puppet Enthusiasts, Spiral is Looking for Creative Contributors",
    organization: "Here Comes Bitcoin",
  },
  {
    studentName: "Tanay Raikhere",
    projectDescription: "SQLite Database for libbitcoin",
    organization: "libbitcoin",
  },
  {
    studentName: "Tarek Elsayed",
    projectDescription: "CLN: Research Project on CLN Pay Plugin",
    organization: "Core-Lightning",
  },
  {
    studentName: "Temiloluwa Yusuf",
    projectDescription: "Add standardized pool metrics",
    organization: "Pyasic",
  },
  {
    studentName: "Tirth Bhayani",
    projectDescription: "Implement PSBT API support in blockcore wallet extension",
    organization: "Blockcore",
  },
  {
    studentName: "Vanshul Bhatia",
    projectDescription: "Implementing a PoC for VLS signer",
    organization: "lampo",
  },
  {
    studentName: "Wellington Maina",
    projectDescription: "Shopstr nodeless merchant",
    organization: "Shopstr",
  },
  {
    studentName: "Yuvraj Chhetri",
    projectDescription: "peer-observer: Anomaly detection and alerting for Bitcoin Core P2P events",
    organization: "Bitcoin-Core",
  },
];

// Map organizations to their GitHub/website URLs
const orgUrls: Record<string, string> = {
  "Bitcoin Core": "https://github.com/bitcoin/bitcoin",
  "Bitcoin-Core": "https://github.com/bitcoin/bitcoin",
  Utreexo: "https://github.com/mit-dci/utreexo",
  LDK: "https://github.com/lightningdevkit/rust-lightning",
  LND: "https://github.com/lightningnetwork/lnd",
  "Core Lightning": "https://github.com/ElementsProject/lightning",
  "Core-Lightning": "https://github.com/ElementsProject/lightning",
  "Photon-SDK": "https://github.com/ACINQ/photon",
  "Rust miniscript": "https://github.com/rust-bitcoin/rust-miniscript",
  "BTCPayServer & NBXplorer": "https://github.com/btcpayserver/btcpayserver",
  libsecp256k1: "https://github.com/bitcoin-core/secp256k1",
  "Electrum Wallet": "https://github.com/spesmilo/electrum",
  "Specter Desktop": "https://github.com/cryptoadvance/specter-desktop",
  "Padawan Wallet": "https://github.com/padawan-wallet",
  "Mempool.space": "https://github.com/mempool/mempool",
  bcoin: "https://github.com/bcoin-org/bcoin",
  "Bitcoin Dev Kit": "https://github.com/bitcoindevkit/bdk",
  BDK: "https://github.com/bitcoindevkit/bdk",
  RTL: "https://github.com/Ride-The-Lightning/RTL",
  JoinMarket: "https://github.com/JoinMarket-Org/joinmarket-clientserver",
  "Bitcoin-S": "https://github.com/bitcoin-s/bitcoin-s",
  Revault: "https://github.com/revault/practical-revault",
  Zeus: "https://github.com/ZeusLN/zeus",
  "node-lightning": "https://github.com/lightninglabs/node-lightning",
  Alby: "https://github.com/getAlby/lightning-browser-extension",
  Hexawallet: "https://github.com/bithyve/hexa",
  "The Eye of Satoshi": "https://github.com/talaia-labs/rust-teos",
  "Eye of Satoshi": "https://github.com/talaia-labs/rust-teos",
  Fedimint: "https://github.com/fedimint/fedimint",
  Eclair: "https://github.com/ACINQ/eclair",
  "LN Capital": "https://github.com/lncapital",
  Electrs: "https://github.com/romanz/electrs",
  "Lightning Network": "https://github.com/lightningnetwork",
  "Stratum Mining": "https://github.com/stratum-mining",
  StratumV2: "https://github.com/stratum-mining/stratum",
  Galoy: "https://github.com/GaloyMoney/galoy",
  VLS: "https://github.com/lightningdevkit/validating-lightning-signer",
  Breez: "https://github.com/breez/breezmobile",
  "Esplora Block Explorer": "https://github.com/Blockstream/esplora",
  "Cryptoanarchy Debian": "https://github.com/cryptoanarchy-deb",
  "Core Lightning Toolkit": "https://github.com/ElementsProject/lightning",
  "Bitcoin Design": "https://bitcoin.design",
  "Bitcoin-Design": "https://bitcoin.design",
  "Bitcoin Tribe": "https://github.com/bitcoin-tribe",
  "Ledger Bitcoin App": "https://github.com/LedgerHQ/app-bitcoin",
  Robosats: "https://github.com/RoboSats/robosats",
  Blockcore: "https://github.com/block-core",
  "Here Comes Bitcoin": "https://github.com/herecomesbitcoin",
  Floresta: "https://github.com/bitcoin-s/floresta",
  Pyasic: "https://github.com/btchip/pyasic",
  Jam: "https://github.com/jam-apps/jam",
  Caravan: "https://github.com/unchained-capital/caravan",
  BitcoinJS: "https://github.com/bitcoinjs/bitcoinjs-lib",
  Cypherock: "https://github.com/cypherock",
  Coinswap: "https://github.com/coinswap-space",
  lampo: "https://github.com/vincenzopalazzo/lampo",
  braidpool: "https://github.com/braidpool",
  "Bitcoin-Fuzz": "https://github.com/bitcoin-core/qa-assets",
  "python-bitcoin-utils": "https://github.com/karask/python-bitcoin-utils",
  gocoin: "https://github.com/btcsuite/btcd",
  libbitcoin: "https://github.com/libbitcoin/libbitcoin",
  Shopstr: "https://github.com/shopstr",
};

// Extract technologies from project descriptions
function extractTechnologies(description: string, orgName: string): string[] {
  const techs: string[] = [];
  const desc = description.toLowerCase();
  const org = orgName.toLowerCase();

  if (desc.includes("bitcoin") || org.includes("bitcoin")) techs.push("bitcoin");
  if (desc.includes("lightning") || org.includes("lightning") || desc.includes("ln"))
    techs.push("lightning");
  if (desc.includes("rust")) techs.push("rust");
  if (
    desc.includes("javascript") ||
    desc.includes("js") ||
    desc.includes("node.js") ||
    desc.includes("react")
  )
    techs.push("javascript");
  if (desc.includes("python")) techs.push("python");
  if (desc.includes("c++") || desc.includes("cpp")) techs.push("c++");
  if (desc.includes("c ")) techs.push("c");
  if (desc.includes("react")) techs.push("react");
  if (desc.includes("flask")) techs.push("python");
  if (desc.includes("taproot")) techs.push("taproot");
  if (desc.includes("bolt")) techs.push("bolt");
  if (desc.includes("gui") || desc.includes("qt")) techs.push("qt");
  if (
    desc.includes("webapp") ||
    desc.includes("web app") ||
    desc.includes("webln") ||
    desc.includes("web ui")
  )
    techs.push("web");
  if (desc.includes("wasm")) techs.push("wasm");
  if (desc.includes("sql") || desc.includes("sqlite") || desc.includes("postgres"))
    techs.push("sql");
  if (desc.includes("nix")) techs.push("nix");
  if (desc.includes("swift") || desc.includes("ios")) techs.push("swift");
  if (desc.includes("nostr")) techs.push("nostr");
  if (desc.includes("bip")) techs.push("bip");
  if (desc.includes("tokio") || desc.includes("async")) techs.push("rust");
  if (desc.includes("go") || org.includes("gocoin")) techs.push("go");
  if (desc.includes("rgb")) techs.push("rgb");

  return [...new Set(techs)];
}

// Extract topics from organization and description
function extractTopics(orgName: string, description: string): string[] {
  const topics: string[] = ["Bitcoin", "Open Source"];
  const desc = description.toLowerCase();
  const org = orgName.toLowerCase();

  if (org.includes("lightning") || desc.includes("lightning")) topics.push("Lightning Network");
  if (org.includes("wallet") || desc.includes("wallet")) topics.push("Wallet");
  if (org.includes("core") || desc.includes("bitcoin core")) topics.push("Bitcoin Core");
  if (desc.includes("explorer") || org.includes("mempool") || org.includes("esplora"))
    topics.push("Block Explorer");
  if (
    desc.includes("payment") ||
    org.includes("btcpay") ||
    org.includes("alby") ||
    org.includes("shopstr")
  )
    topics.push("Payment Processing");
  if (org.includes("mining") || desc.includes("mining")) topics.push("Mining");
  if (desc.includes("design") || desc.includes("ui") || desc.includes("ux")) topics.push("Design");
  if (desc.includes("cli")) topics.push("CLI");
  if (desc.includes("mobile") || desc.includes("ios") || desc.includes("android"))
    topics.push("Mobile");
  if (desc.includes("p2p") || desc.includes("peer")) topics.push("P2P");
  if (desc.includes("fuzz") || desc.includes("testing")) topics.push("Testing");

  return [...new Set(topics)];
}

async function importSoB2024Manual() {
  try {
    await mongoose.connect(process.env.MONGO_URI!);
    console.log("✅ Connected to MongoDB");

    // Group projects by organization
    const orgMap = new Map<string, StudentProject[]>();

    for (const project of sob2024Data) {
      const orgName = project.organization;
      if (!orgMap.has(orgName)) {
        orgMap.set(orgName, []);
      }
      orgMap.get(orgName)!.push(project);
    }

    console.log(
      `📊 Processing ${orgMap.size} organizations with ${sob2024Data.length} projects...`
    );

    // Clear existing SoB 2024 data
    await Organization.updateMany(
      { "participation.program": "SoB", "participation.years": 2024 },
      { $pull: { participation: { program: "SoB", years: 2024 } } }
    );
    console.log("🗑️  Cleared existing SoB 2024 participation data");

    const organizationsToInsert: any[] = [];
    const usedSlugs = new Set<string>();

    for (const [orgName, projects] of orgMap.entries()) {
      // Generate unique slug
      let baseSlug = slugify(orgName, { lower: true, strict: true });
      let uniqueSlug = baseSlug;
      let counter = 1;
      while (usedSlugs.has(uniqueSlug)) {
        uniqueSlug = `${baseSlug}-${counter}`;
        counter++;
      }
      usedSlugs.add(uniqueSlug);

      // Collect all technologies and topics
      const allTechnologies = new Set<string>();
      const allTopics = new Set<string>();

      for (const project of projects) {
        const techs = extractTechnologies(project.projectDescription, orgName);
        techs.forEach((t) => allTechnologies.add(t));
        const topics = extractTopics(orgName, project.projectDescription);
        topics.forEach((t) => allTopics.add(t));
      }

      // Create project data
      const projectData = projects.map((p) => ({
        title: p.projectDescription.substring(0, 200),
        description: p.projectDescription,
        student_name: p.studentName,
      }));

      // Check if organization already exists (try both exact match and slug match)
      let existingOrg = await Organization.findOne({ slug: uniqueSlug });
      if (!existingOrg) {
        // Try to find by name (case-insensitive)
        existingOrg = await Organization.findOne({
          name: { $regex: new RegExp(`^${orgName}$`, "i") },
        });
      }

      // Also try normalized names (e.g., "Bitcoin-Core" vs "Bitcoin Core")
      if (!existingOrg) {
        const normalizedName = orgName.replace(/-/g, " ").replace(/\s+/g, " ").trim();
        existingOrg = await Organization.findOne({
          name: { $regex: new RegExp(`^${normalizedName}$`, "i") },
        });
      }

      if (existingOrg) {
        // Update existing organization
        const sobParticipation = existingOrg.participation.find((p) => p.program === "SoB");

        if (sobParticipation) {
          if (!sobParticipation.years.includes(2024)) {
            sobParticipation.years.push(2024);
            sobParticipation.years.sort((a, b) => b - a);
          }

          if (!sobParticipation.yearData) {
            sobParticipation.yearData = {};
          }
          sobParticipation.yearData[2024] = {
            projects_url:
              orgUrls[orgName] || `https://www.summerofbitcoin.org/program-details/2024`,
            num_projects: projectData.length,
            projects: projectData,
          };
        } else {
          existingOrg.participation.push({
            program: "SoB",
            years: [2024],
            yearData: {
              2024: {
                projects_url:
                  orgUrls[orgName] || `https://www.summerofbitcoin.org/program-details/2024`,
                num_projects: projectData.length,
                projects: projectData,
              },
            },
          });
        }

        // Update technologies and topics
        existingOrg.technologies = [
          ...new Set([...existingOrg.technologies, ...Array.from(allTechnologies)]),
        ];
        existingOrg.topics = [...new Set([...existingOrg.topics, ...Array.from(allTopics)])];

        await existingOrg.save();
        console.log(
          `✅ Updated existing organization: ${orgName} (${projectData.length} projects)`
        );
      } else {
        // Create new organization
        const newOrg: any = {
          name: orgName,
          slug: uniqueSlug,
          url: orgUrls[orgName] || `https://www.summerofbitcoin.org/program-details/2024`,
          description: `${orgName} - Summer of Bitcoin 2024 organization. ${projects.length} student${projects.length > 1 ? "s" : ""} contributed.`,
          category: "Other",
          topics: Array.from(allTopics),
          technologies: Array.from(allTechnologies),
          participation: [
            {
              program: "SoB" as const,
              years: [2024],
              yearData: {
                2024: {
                  projects_url:
                    orgUrls[orgName] || `https://www.summerofbitcoin.org/program-details/2024`,
                  num_projects: projectData.length,
                  projects: projectData,
                },
              },
            },
          ],
        };

        organizationsToInsert.push(newOrg);
      }
    }

    // Insert new organizations
    if (organizationsToInsert.length > 0) {
      console.log(`💾 Inserting ${organizationsToInsert.length} new organizations...`);
      await Organization.insertMany(organizationsToInsert);
      console.log("✅ Successfully imported new SoB 2024 organizations!");
    }

    console.log(`✅ Successfully imported Summer of Bitcoin 2024 data!`);
    console.log(`   - ${orgMap.size} organizations`);
    console.log(`   - ${sob2024Data.length} student projects`);
    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error importing data:", error);
    process.exit(1);
  }
}

importSoB2024Manual();
