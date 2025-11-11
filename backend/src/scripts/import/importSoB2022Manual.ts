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

const sob2022Data: StudentProject[] = [
  {
    studentName: "Adithya Vardhan",
    projectDescription: "Fix frontend-related issues and improve the overall design",
    organization: "Alby",
  },
  {
    studentName: "Aditya Gite",
    projectDescription: "Visualize Utreexo Algorithms",
    organization: "Utreexo",
  },
  {
    studentName: "Aditya Sharma",
    projectDescription: "Static channel backups for c-lightning",
    organization: "Core Lightning",
  },
  {
    studentName: "Akanksha Kashyap",
    projectDescription:
      "Bitcoin Core - Functional test for coin selection, Bitcoin Core - Functional test for coin selection, Hexa Wallet - Improving UTXO selection",
    organization: "Bitcoin Core",
  },
  {
    studentName: "Aman Kumar Kashyap",
    projectDescription:
      "Bitcoin-s multipeer neutrino, Price of Anarchy in Selfish Routing on the Lightning Network, Access tokens for the REST API, Tapscript Compiler in miniscript",
    organization: "Rust miniscript",
  },
  {
    studentName: "Andreas Kouloumos",
    projectDescription:
      "Transaction Conflicts in simulaterawtransaction, Add Benchmarks to the libutreexo library",
    organization: "Utreexo",
  },
  {
    studentName: "Aniket Rochwani",
    projectDescription: "Use the hash of phone number to uniquely identify a wallet owner",
    organization: "Hexawallet",
  },
  {
    studentName: "Animesh Bilthare",
    projectDescription: "Transaction Conflicts in simulaterawtransaction",
    organization: "Bitcoin Core",
  },
  {
    studentName: "Ankur Patil",
    projectDescription:
      "Unit test automation framework for Bitcoin wallet , Test Automation, Test Automation, Exploring the Lightning Network, Make payment transactions smart with structured metadata, Access tokens for the REST API, Fix frontend-related issues and improve the overall design, Access tokens for the REST API",
    organization: "Specter Desktop",
  },
  {
    studentName: "Anmol Sharma",
    projectDescription: "Implement branch-and-bound coin selection in bcoin wallet",
    organization: "bcoin",
  },
  {
    studentName: "Arsalan Thoker",
    projectDescription:
      "Memory outsourcing for hardware wallets, Plugin Support for lndart.clightning, Plugin Support for lndart.clightning, Plugin Support for rust-clightnining-rpc, Generalize rust-teos to support different SQL engines, Plugin Support for lndart.clightning, Use LND as a PayJoin client, Use LND as a PayJoin client, Generalize rust-teos to support different SQL engines",
    organization: "The Eye of Satoshi",
  },
  {
    studentName: "Atharva Sharad Amritkar",
    projectDescription: "Building a nix module for MiniMint",
    organization: "Fedimint",
  },
  {
    studentName: "Autumn Domingo",
    projectDescription: "Designing Padawan Wallet | Design",
    organization: "Padawan Wallet",
  },
  {
    studentName: "Ayomide Yusuf",
    projectDescription:
      "Bitcoin and Friends – Secure chat like interface for the interaction between wallets | Design",
    organization: "Hexawallet",
  },
  {
    studentName: "Ayush Anand",
    projectDescription:
      "Update bcoin networking protocol: pruning and compact blocks, Implement compact block filter service and Neutrino client in bcoin",
    organization: "bcoin",
  },
  {
    studentName: "César Alvarez Vallero",
    projectDescription:
      "Improving Coinselection in BDK, Real-Time Stream of Blocks API, lnprototest in LDK, Foundations of Open Source Development",
    organization: "Bitcoin Dev Kit",
  },
  {
    studentName: "Davison Souza",
    projectDescription:
      "Bitcoin Core - Functional test for coin selection, Batch Verification Interface in libsecp256k1, Rust Utreexo library",
    organization: "Utreexo",
  },
  {
    studentName: "Dhananjay Purohit",
    projectDescription: "Content distribution proxy implementing the LSATs spec",
    organization: "Alby",
  },
  {
    studentName: "Dhruv Baliyan",
    projectDescription: "Add api to generate child keys from master key",
    organization: "Bitcoin Dev Kit",
  },
  {
    studentName: "Eduardo Quintana Miranda",
    projectDescription:
      "Cross testing in libsecp256k1, Batch Verification Interface in libsecp256k1, Efficient Min Convex Cost Flow Solver for Lightning Network Payment Delivery",
    organization: "Lightning Network",
  },
  {
    studentName: "Gautam Jajoo",
    projectDescription: "Plugin Support for rust-clightnining-rpc",
    organization: "Core Lightning",
  },
  {
    studentName: "Goutam Verma Verma",
    projectDescription: "Breez Podcast Player Enhancements, Eclair Node Monitoring",
    organization: "Eclair",
  },
  {
    studentName: "Harsh Singhal",
    projectDescription:
      "Designing Padawan Wallet | Design, Design System for Torq | Design, Rethink Payment Transaction Lists | Design, Rethinking the digital presence of Bitcoin Core | Design, Design System for Torq | Design",
    organization: "LN Capital",
  },
  {
    studentName: "Harshit Varma",
    projectDescription: "Spotbit Specter plugin",
    organization: "Specter Desktop",
  },
  {
    studentName: "Himanshu Goel",
    projectDescription: "Designing Padawan Wallet | Design",
    organization: "Padawan Wallet",
  },
  {
    studentName: "Jatin Gupta",
    projectDescription:
      "Update bcoin RPC API and add tests, Update bcoin networking protocol: pruning and compact blocks, Implement compact block filter service and Neutrino client in bcoin",
    organization: "bcoin",
  },
  {
    studentName: "Jessica Alexandra Jide",
    projectDescription:
      "Bitcoin and Friends – Secure chat like interface for the interaction between wallets | Design",
    organization: "Hexawallet",
  },
  {
    studentName: "Jing Liu",
    projectDescription: "Add fuzz target for txorphanage",
    organization: "Bitcoin Core",
  },
  {
    studentName: "Juhie Chandra",
    projectDescription:
      "Bitcoin and Friends – Secure chat like interface for the interaction between wallets | Design, A wallet that teaches bitcoin as you use them | Design , A wallet that teaches bitcoin as you use them | Design",
    organization: "Hexawallet",
  },
  { studentName: "Jurvis Tan", projectDescription: "Improve Payment Routing", organization: "LDK" },
  {
    studentName: "Kavan Desai",
    projectDescription:
      "Implement a GUI for Importing to the Wallet, Convert non-wallet tests to use Python MiniWallet, Tor Support, Plugin Support for lndart.clightning, Breez Point-of-Sale Enhancements, Breez Podcast Player Enhancements, Plugin Support for lndart.clightning",
    organization: "Core Lightning",
  },
  {
    studentName: "Khaled Emara",
    projectDescription: "Choosing a better DB for electrs",
    organization: "Electrs",
  },
  {
    studentName: "kolby moroz Liebl",
    projectDescription: "Implement a GUI for Importing to the Wallet",
    organization: "Bitcoin Core",
  },
  {
    studentName: "Krystal A Maughan Maughan",
    projectDescription: "Price of Anarchy in Selfish Routing on the Lightning Network",
    organization: "Lightning Network",
  },
  {
    studentName: "Kunal Jain",
    projectDescription:
      "Price of Anarchy in Selfish Routing on the Lightning Network, Implement PrunedBlockchain backend: RPC on pruned node",
    organization: "Bitcoin Dev Kit",
  },
  {
    studentName: "Leonardo Cumplido",
    projectDescription:
      "Convert non-wallet tests to use Python MiniWallet, Routing Node research and automation, Add a cool Specter plugin",
    organization: "LN Capital",
  },
  {
    studentName: "Leonardo Souza",
    projectDescription: "Real-Time Stream of Blocks API, Mempool.space integration in BDK",
    organization: "Bitcoin Dev Kit",
  },
  {
    studentName: "Lorenzo Bonazzi",
    projectDescription:
      "Improve examples and documentation, General codebase improvement, Explore Coinbase Negotiator role",
    organization: "Stratum Mining",
  },
  {
    studentName: "Manmeet Singh",
    projectDescription: "Graphical Wallet for MiniMint using WASM",
    organization: "Fedimint",
  },
  {
    studentName: "Mayank Modi",
    projectDescription: "rust-hwi improvements, Get Galoy instance running on Azure or AWS",
    organization: "Galoy",
  },
  {
    studentName: "Micky Yun Chan",
    projectDescription: "LN spec tests for lnprototest, lnprototest in LDK",
    organization: "Lightning Network",
  },
  {
    studentName: "Mohammad Warid",
    projectDescription: "Update bcoin networking protocol: pruning and compact blocks",
    organization: "bcoin",
  },
  {
    studentName: "omer yacine Yacine",
    projectDescription:
      "Manual CPFP for Revault managers, Improve Payment Routing, Add Lightning as transport for rust-teos",
    organization: "The Eye of Satoshi",
  },
  {
    studentName: "Pavan Joshi",
    projectDescription:
      "Make payment transactions smart with structured metadata, WebLN Support, WebLN Support",
    organization: "Alby",
  },
  {
    studentName: "Pedro Felix",
    projectDescription:
      "BDK descriptor improvements: Add a generic descriptor trait, Implement PrunedBlockchain backend: RPC on pruned node, rust-hwi improvements, Implement basic spending policy APIs",
    organization: "Bitcoin Dev Kit",
  },
  {
    studentName: "Piyush Kumar",
    projectDescription: "rust-hwi improvements",
    organization: "Bitcoin Dev Kit",
  },
  {
    studentName: "Prakhar Saxena",
    projectDescription: "General codebase improvement, lnprototest in LDK",
    organization: "LDK",
  },
  {
    studentName: "Pranshu Kumar Agrawal",
    projectDescription: "Review and test bcoin PR#811 Replace-by-fee, add feature to wallet",
    organization: "bcoin",
  },
  {
    studentName: "Precious Enyi",
    projectDescription: "Designing Padawan Wallet | Design, Designing Padawan Wallet | Design",
    organization: "Padawan Wallet",
  },
  {
    studentName: "Precious Ndubueze Ndubueze",
    projectDescription: "Plugin Support for lndart.clightning",
    organization: "Core Lightning",
  },
  {
    studentName: "Priyansh Rastogi",
    projectDescription: "Improve the LND wallet kit , Batch chain backend requests in lnd",
    organization: "LND",
  },
  {
    studentName: "Raj Maheshwari",
    projectDescription: "Add full Taproot validation to bcoin full node and wallet",
    organization: "bcoin",
  },
  {
    studentName: "SAI KRISHNA KISHORE CHALLAPALLI",
    projectDescription:
      "Update bcoin networking protocol: pruning and compact blocks, Better address setup , Proof of ownership of bitcoin funds, Access tokens for the REST API, Refactor BDK Integration tests",
    organization: "Bitcoin Dev Kit",
  },
  {
    studentName: "Samay Kothari",
    projectDescription:
      "Implement downloading blocks from multiple peers in utreexod/btcd, Improve Payment Routing, Mempool.space integration in BDK",
    organization: "Utreexo",
  },
  {
    studentName: "Sanjay Singh Rajpoot",
    projectDescription:
      "RTL-Quickpay Browser extension, Review and test bcoin PR#811 Replace-by-fee, add feature to wallet, WebLN Support, RTL-Quickpay Browser extension, Test Automation",
    organization: "RTL",
  },
  {
    studentName: "Santhosh Anguluri",
    projectDescription: "Refactor BDK Integration tests",
    organization: "Bitcoin Dev Kit",
  },
  {
    studentName: "Saranya Satheesh",
    projectDescription:
      "Rethink Payment Transaction Lists | Design, A wallet that teaches bitcoin as you use them | Design , Bitcoin and Friends – Secure chat like interface for the interaction between wallets | Design",
    organization: "Alby",
  },
  {
    studentName: "Sebastian Alscher",
    projectDescription: "Price of Anarchy in Selfish Routing on the Lightning Network",
    organization: "Lightning Network",
  },
  {
    studentName: "Shantanu Gaikwad",
    projectDescription: "Embedded Validating Lightning Signer Demo, UTXO Set Oracle",
    organization: "VLS",
  },
  {
    studentName: "Shaswat Gupta Gupta",
    projectDescription:
      "Use PGP keys to prove an address belongs to you , Use the hash of phone number to uniquely identify a wallet owner , Build advanced bitcoin features on Padawan Wallet, Implement compact block filter service and Neutrino client in bcoin, Access tokens for the REST API, Build advanced bitcoin features on Padawan Wallet",
    organization: "bcoin",
  },
  {
    studentName: "Shlok Pandey",
    projectDescription:
      "Access tokens for the REST API, Make payment transactions smart with structured metadata, Bring the Alby Browser Wallet to Mobile, Bring the Alby Browser Wallet to Mobile, Foundations of Open Source Development, Hexa Wallet – Split bill, split expenses, Bring the Alby Browser Wallet to Mobile, Hexa Wallet – Split bill, split expenses, Packaging new applications into CADR, Loans plugin, Loans plugin, Loans plugin, Access tokens for the REST API, Add a cool Specter plugin",
    organization: "Specter Desktop",
  },
  {
    studentName: "Shreyansh Yadav",
    projectDescription: "Bitcoin-s multipeer neutrino",
    organization: "Bitcoin-S",
  },
  {
    studentName: "Sivaram Dhakshinamoorthy",
    projectDescription: "Batch Verification Interface in libsecp256k1",
    organization: "libsecp256k1",
  },
  {
    studentName: "Songlin Jiang",
    projectDescription: "Polishing CADR-guide, CI for CADR, Packaging new applications into CADR",
    organization: "Cryptoanarchy Debian",
  },
  {
    studentName: "Swapnil Tripathi",
    projectDescription: "Improve examples and documentation, Plugin Support for lndart.clightning",
    organization: "Core Lightning",
  },
  {
    studentName: "Utkarsh Shendge",
    projectDescription: "Breez Podcast Player Enhancements",
    organization: "Breez",
  },
  {
    studentName: "Vaibhav Dixit",
    projectDescription:
      "Handle database migrations, Improving Coinselection in BDK, Refactor BDK Integration tests, Access tokens for the REST API, Review and test bcoin PR#811 Replace-by-fee, add feature to wallet, Proof of Reserves for Open Source Bitcoin Banking",
    organization: "Galoy",
  },
  {
    studentName: "Vatsal Mehta",
    projectDescription: "Use the hash of phone number to uniquely identify a wallet owner",
    organization: "Hexawallet",
  },
  {
    studentName: "Vibhav Sharma",
    projectDescription:
      "Watchtower insights , Batch chain backend requests in lnd , Improve the LND wallet kit",
    organization: "LND",
  },
  {
    studentName: "Vinayak Sharma",
    projectDescription: "Exploring the Lightning Network",
    organization: "Esplora Block Explorer",
  },
  {
    studentName: "Yetong Tang Tang",
    projectDescription: "Build advanced bitcoin features on Padawan Wallet",
    organization: "Padawan Wallet",
  },
  {
    studentName: "yogendra sankhla Sankhla",
    projectDescription: "Access tokens for the REST API, Loans plugin, Warden Specter plugin",
    organization: "Specter Desktop",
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
  "Mempool.space": "https://github.com/mempool/mempool",
  bcoin: "https://github.com/bcoin-org/bcoin",
  "Bitcoin Dev Kit": "https://github.com/bitcoindevkit/bdk",
  RTL: "https://github.com/Ride-The-Lightning/RTL",
  JoinMarket: "https://github.com/JoinMarket-Org/joinmarket-clientserver",
  "Bitcoin-S": "https://github.com/bitcoin-s/bitcoin-s",
  Revault: "https://github.com/revault/practical-revault",
  Zeus: "https://github.com/ZeusLN/zeus",
  "node-lightning": "https://github.com/lightninglabs/node-lightning",
  Alby: "https://github.com/getAlby/lightning-browser-extension",
  Hexawallet: "https://github.com/bithyve/hexa",
  "The Eye of Satoshi": "https://github.com/talaia-labs/rust-teos",
  Fedimint: "https://github.com/fedimint/fedimint",
  Eclair: "https://github.com/ACINQ/eclair",
  "LN Capital": "https://github.com/lncapital",
  Electrs: "https://github.com/romanz/electrs",
  "Lightning Network": "https://github.com/lightningnetwork",
  "Stratum Mining": "https://github.com/stratum-mining",
  Galoy: "https://github.com/GaloyMoney/galoy",
  VLS: "https://github.com/lightningdevkit/validating-lightning-signer",
  Breez: "https://github.com/breez/breezmobile",
  "Esplora Block Explorer": "https://github.com/Blockstream/esplora",
  "Cryptoanarchy Debian": "https://github.com/cryptoanarchy-deb",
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

  return [...new Set(topics)];
}

async function importSoB2022Manual() {
  try {
    await mongoose.connect(process.env.MONGO_URI!);
    console.log("✅ Connected to MongoDB");

    // Group projects by organization
    const orgMap = new Map<string, StudentProject[]>();

    for (const project of sob2022Data) {
      const orgName = project.organization;
      if (!orgMap.has(orgName)) {
        orgMap.set(orgName, []);
      }
      orgMap.get(orgName)!.push(project);
    }

    console.log(
      `📊 Processing ${orgMap.size} organizations with ${sob2022Data.length} projects...`
    );

    // Clear existing SoB 2022 data
    await Organization.updateMany(
      { "participation.program": "SoB", "participation.years": 2022 },
      { $pull: { participation: { program: "SoB", years: 2022 } } }
    );
    console.log("🗑️  Cleared existing SoB 2022 participation data");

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

      // Create project data - split multiple projects in description
      const projectData: any[] = [];
      for (const p of projects) {
        // Split by comma to get individual projects
        const projectParts = p.projectDescription
          .split(",")
          .map((s) => s.trim())
          .filter((s) => s.length > 0);
        for (const part of projectParts) {
          if (part.length > 5) {
            // Only add meaningful project descriptions
            projectData.push({
              title: part.split("|")[0].trim().substring(0, 200), // Remove "| Design" suffix
              description: p.projectDescription,
              student_name: p.studentName,
            });
          }
        }
      }

      // Check if organization already exists
      const existingOrg = await Organization.findOne({ slug: uniqueSlug });

      if (existingOrg) {
        // Update existing organization
        const sobParticipation = existingOrg.participation.find((p) => p.program === "SoB");

        if (sobParticipation) {
          if (!sobParticipation.years.includes(2022)) {
            sobParticipation.years.push(2022);
            sobParticipation.years.sort((a, b) => b - a);
          }

          if (!sobParticipation.yearData) {
            sobParticipation.yearData = {};
          }
          sobParticipation.yearData[2022] = {
            projects_url:
              orgUrls[orgName] || `https://www.summerofbitcoin.org/program-details/2022`,
            num_projects: projectData.length,
            projects: projectData,
          };
        } else {
          existingOrg.participation.push({
            program: "SoB",
            years: [2022],
            yearData: {
              2022: {
                projects_url:
                  orgUrls[orgName] || `https://www.summerofbitcoin.org/program-details/2022`,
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
          url: orgUrls[orgName] || `https://www.summerofbitcoin.org/program-details/2022`,
          description: `${orgName} - Summer of Bitcoin 2022 organization. ${projects.length} student${projects.length > 1 ? "s" : ""} contributed.`,
          category: "Other",
          topics: Array.from(allTopics),
          technologies: Array.from(allTechnologies),
          participation: [
            {
              program: "SoB" as const,
              years: [2022],
              yearData: {
                2022: {
                  projects_url:
                    orgUrls[orgName] || `https://www.summerofbitcoin.org/program-details/2022`,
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
      console.log("✅ Successfully imported new SoB 2022 organizations!");
    }

    console.log(`✅ Successfully imported Summer of Bitcoin 2022 data!`);
    console.log(`   - ${orgMap.size} organizations`);
    console.log(`   - ${sob2022Data.length} student projects`);
    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error importing data:", error);
    process.exit(1);
  }
}

importSoB2022Manual();
