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

const sob2023Data: StudentProject[] = [
  {
    studentName: "Adidev Bhattacharya",
    projectDescription: "Implement FSChaCha20 in rust bitcoin",
    organization: "Rust miniscript",
  },
  {
    studentName: "Aditya Gupta",
    projectDescription: "Generalize rust-teos to run in accountable and non-accountable modes",
    organization: "Eye of Satoshi",
  },
  {
    studentName: "Aditya Sharma",
    projectDescription: "Automated and Reliable Peer Backups for Lightning Channels",
    organization: "Core Lightning",
  },
  {
    studentName: "Alec Chen",
    projectDescription: "Custom HTLC TLVs + LDK-TEOS ChannelMonitor Integration",
    organization: "LDK",
  },
  {
    studentName: "Ayush Saxena",
    projectDescription: "Create a web-based GUI for teosd",
    organization: "Eye of Satoshi",
  },
  {
    studentName: "Ayush Singh",
    projectDescription: "Increasing coverage of wallet codebase in Bitcoin Core",
    organization: "Bitcoin Core",
  },
  {
    studentName: "Ayush Varshney",
    projectDescription: "UI design for the Alby browser extension and services",
    organization: "Alby",
  },
  {
    studentName: "Bryan Elee",
    projectDescription: "General purpose hot signing service for miniscript policies",
    organization: "Ledger Bitcoin App",
  },
  {
    studentName: "Eshan Vaid",
    projectDescription: "CLI client for Galoy Backend in Rust - Galoy CLI",
    organization: "Galoy",
  },
  {
    studentName: "Harshil Jani",
    projectDescription: "Key availability-based spend planning in rust-miniscript",
    organization: "Rust miniscript",
  },
  {
    studentName: "Harshit Harshit",
    projectDescription: "New actions for CLNAPP: a cross-platform app for Core Lightning",
    organization: "Core Lightning Toolkit",
  },
  {
    studentName: "Joscha Osthoff",
    projectDescription: "Explore improvements or alternatives to HBBFT consensus algorithm",
    organization: "Fedimint",
  },
  {
    studentName: "Lakshya Singh",
    projectDescription: "VLS Performance Tuning",
    organization: "VLS",
  },
  {
    studentName: "Leonardo Souza",
    projectDescription: "Federate all the things!",
    organization: "Fedimint",
  },
  {
    studentName: "Lorenzo Bottelli",
    projectDescription: "Add Sv1 support to message-generator",
    organization: "StratumV2",
  },
  {
    studentName: "Manav Desai",
    projectDescription: "Building a neutrino client",
    organization: "bcoin",
  },
  {
    studentName: "Maureen Ononiwu",
    projectDescription: "Optimized Neutrino Sync",
    organization: "LND",
  },
  {
    studentName: "Mohit Kumar",
    projectDescription: "Make eclair-cli awesome",
    organization: "Eclair",
  },
  {
    studentName: "Omer Yacine",
    projectDescription: "Generalize rust-teos to support different SQL engines",
    organization: "Eye of Satoshi",
  },
  {
    studentName: "Pavan Joshi",
    projectDescription:
      "Develop tools and standards to attach payment metadata to lightning payments",
    organization: "Alby",
  },
  {
    studentName: "Prakhar Agarwal",
    projectDescription: "Advanced bitcoin features on Padawan Wallet",
    organization: "Padawan wallet",
  },
  {
    studentName: "Prakhar Saxena",
    projectDescription: "Integrate LDK into lnprototest",
    organization: "LDK",
  },
  { studentName: "Prisca Maduka", projectDescription: "Add benchmarks", organization: "StratumV2" },
  {
    studentName: "Rahul Roy",
    projectDescription: "LDK iOS Sample Wallet (Swift)",
    organization: "LDK",
  },
  {
    studentName: "Raihan Khan",
    projectDescription: "Mobile UI automation for a bitcoin social wallet - Bitcoin Tribe",
    organization: "Bitcoin Tribe",
  },
  {
    studentName: "Sarthak Gupta",
    projectDescription: "nostr integration in Breez",
    organization: "Breez",
  },
  {
    studentName: "Satyam Shukla",
    projectDescription: "A Lightning wallet for people with visual disabilities",
    organization: "Bitcoin Design",
  },
  {
    studentName: "Shantanu Gaikwad",
    projectDescription: "LSP Integration for LDK Node",
    organization: "LDK",
  },
  {
    studentName: "Siddharth Tiwari",
    projectDescription: "LNURL-Withdraw LN Service",
    organization: "Galoy",
  },
  {
    studentName: "Subhradeep Chakraborty",
    projectDescription: "Implementation of BIP370(psbtv2) in rust-bitcoin",
    organization: "Rust miniscript",
  },
  {
    studentName: "tanishka Sharma",
    projectDescription: "uMlando Wallet UI Design",
    organization: "Bitcoin Design",
  },
  {
    studentName: "Tarek Elsayed",
    projectDescription: "New commands for a plugin manager in Core Lightning",
    organization: "Core Lightning Toolkit",
  },
  {
    studentName: "Temiloluwa Yusuf",
    projectDescription: "Create Swift iOS Demo Wallet",
    organization: "BDK",
  },
  {
    studentName: "Vasu Maheshwari",
    projectDescription: "Add support for output script descriptors",
    organization: "bcoin",
  },
  { studentName: "Will Owens", projectDescription: "Add Payjoin support", organization: "BDK" },
  {
    studentName: "Zhe Pang",
    projectDescription: "BIP 340 Adaptor Signatures Module for libsecp256k1-zkp",
    organization: "libsecp256k1",
  },
];

// Map organizations to their GitHub/website URLs
const orgUrls: Record<string, string> = {
  "Bitcoin Core": "https://github.com/bitcoin/bitcoin",
  Utreexo: "https://github.com/mit-dci/utreexo",
  LDK: "https://github.com/lightningdevkit/rust-lightning",
  LND: "https://github.com/lightningnetwork/lnd",
  "Core Lightning": "https://github.com/ElementsProject/lightning",
  "Photon-SDK": "https://github.com/ACINQ/photon",
  "Rust miniscript": "https://github.com/rust-bitcoin/rust-miniscript",
  "BTCPayServer & NBXplorer": "https://github.com/btcpayserver/btcpayserver",
  libsecp256k1: "https://github.com/bitcoin-core/secp256k1",
  "Electrum Wallet": "https://github.com/spesmilo/electrum",
  "Specter Desktop": "https://github.com/cryptoadvance/specter-desktop",
  "Padawan Wallet": "https://github.com/padawan-wallet",
  "Padawan wallet": "https://github.com/padawan-wallet",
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
  "Bitcoin Tribe": "https://github.com/bitcoin-tribe",
  "Ledger Bitcoin App": "https://github.com/LedgerHQ/app-bitcoin",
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
  if (desc.includes("webapp") || desc.includes("web app") || desc.includes("webln"))
    techs.push("web");
  if (desc.includes("wasm")) techs.push("wasm");
  if (desc.includes("sql")) techs.push("sql");
  if (desc.includes("nix")) techs.push("nix");
  if (desc.includes("swift") || desc.includes("ios")) techs.push("swift");
  if (desc.includes("nostr")) techs.push("nostr");
  if (desc.includes("bip")) techs.push("bip");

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
  if (desc.includes("payment") || org.includes("btcpay") || org.includes("alby"))
    topics.push("Payment Processing");
  if (org.includes("mining") || desc.includes("mining")) topics.push("Mining");
  if (desc.includes("design")) topics.push("Design");
  if (desc.includes("cli")) topics.push("CLI");
  if (desc.includes("mobile") || desc.includes("ios")) topics.push("Mobile");

  return [...new Set(topics)];
}

async function importSoB2023Manual() {
  try {
    await mongoose.connect(process.env.MONGO_URI!);
    console.log("✅ Connected to MongoDB");

    // Group projects by organization
    const orgMap = new Map<string, StudentProject[]>();

    for (const project of sob2023Data) {
      const orgName = project.organization;
      if (!orgMap.has(orgName)) {
        orgMap.set(orgName, []);
      }
      orgMap.get(orgName)!.push(project);
    }

    console.log(
      `📊 Processing ${orgMap.size} organizations with ${sob2023Data.length} projects...`
    );

    // Clear existing SoB 2023 data
    await Organization.updateMany(
      { "participation.program": "SoB", "participation.years": 2023 },
      { $pull: { participation: { program: "SoB", years: 2023 } } }
    );
    console.log("🗑️  Cleared existing SoB 2023 participation data");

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

      if (existingOrg) {
        // Update existing organization
        const sobParticipation = existingOrg.participation.find((p) => p.program === "SoB");

        if (sobParticipation) {
          if (!sobParticipation.years.includes(2023)) {
            sobParticipation.years.push(2023);
            sobParticipation.years.sort((a, b) => b - a);
          }

          if (!sobParticipation.yearData) {
            sobParticipation.yearData = {};
          }
          sobParticipation.yearData[2023] = {
            projects_url:
              orgUrls[orgName] || `https://www.summerofbitcoin.org/program-details/2023`,
            num_projects: projectData.length,
            projects: projectData,
          };
        } else {
          existingOrg.participation.push({
            program: "SoB",
            years: [2023],
            yearData: {
              2023: {
                projects_url:
                  orgUrls[orgName] || `https://www.summerofbitcoin.org/program-details/2023`,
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
          url: orgUrls[orgName] || `https://www.summerofbitcoin.org/program-details/2023`,
          description: `${orgName} - Summer of Bitcoin 2023 organization. ${projects.length} student${projects.length > 1 ? "s" : ""} contributed.`,
          category: "Other",
          topics: Array.from(allTopics),
          technologies: Array.from(allTechnologies),
          participation: [
            {
              program: "SoB" as const,
              years: [2023],
              yearData: {
                2023: {
                  projects_url:
                    orgUrls[orgName] || `https://www.summerofbitcoin.org/program-details/2023`,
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
      console.log("✅ Successfully imported new SoB 2023 organizations!");
    }

    console.log(`✅ Successfully imported Summer of Bitcoin 2023 data!`);
    console.log(`   - ${orgMap.size} organizations`);
    console.log(`   - ${sob2023Data.length} student projects`);
    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error importing data:", error);
    process.exit(1);
  }
}

importSoB2023Manual();
