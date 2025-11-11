import dotenv from "dotenv";
import mongoose from "mongoose";
import Organization from "../../models/Organization.js";
import slugify from "slugify";

dotenv.config();

interface StudentProject {
  studentName: string;
  projectDescription: string;
  organization: string;
  mentor?: string;
  university?: string;
  country?: string;
  projectLink?: string;
}

const sob2021Data: StudentProject[] = [
  {
    studentName: "Aarush Bhat",
    projectDescription: "Improvements to utreexo.",
    organization: "Utreexo",
    mentor: "Calvin Kim",
    university: "Vellore Institute of Technology",
    country: "India",
    projectLink: "https://github.com/mit-dci/utreexo/commits?author=r-ush",
  },
  {
    studentName: "Aastha Joshi",
    projectDescription:
      "Improvements to Bitcoin core by code refactoring, performance optimization and benchmarking.",
    organization: "Bitcoin Core",
  },
  {
    studentName: "Abhik Banerjee",
    projectDescription:
      "Enable Last Hop Hints in routing from Payer to Payee based on Lightning Invoice (Bolt 11).",
    organization: "LDK",
  },
  {
    studentName: "Abhishek Anantharam",
    projectDescription:
      "Build an interactive interface for JoinMarket to enable end-users make Coinjoin transactions easily, using Flask and react.js.",
    organization: "JoinMarket",
  },
  {
    studentName: "Aditee Singh",
    projectDescription: "Implement keysend in LDK to allow lightning payments without invoices.",
    organization: "LND",
  },
  {
    studentName: "Aditya Sharma",
    projectDescription:
      "Implementing a web socket in native JavaScript for communicating with LN nodes, decoding/creating messages and BOLT12 offers/invoice_request/invoices.",
    organization: "Core Lightning",
  },
  {
    studentName: "Aman Gupta",
    projectDescription:
      "Implement a react native library in Photon-SDK based on Bitcoin-Wallet-UI kit.",
    organization: "Photon-SDK",
  },
  {
    studentName: "Aman Rojjha",
    projectDescription: "Add support for Taproot in rust-miniscript library.",
    organization: "Rust miniscript",
  },
  {
    studentName: "Arnab Sen",
    projectDescription:
      "Improve support for User Statically Defined Tracing (USDT) in Bitcoin core by adding new tracepoints and scripts and leveraging eBPF (extended Berkeley Packet Filter) technology.",
    organization: "Bitcoin Core",
  },
  {
    studentName: "Ayush Jain",
    projectDescription: "Improve support for file upload and management in BTCPayServer",
    organization: "BTCPayServer & NBXplorer",
  },
  {
    studentName: "D Sivaram",
    projectDescription:
      "Improvements to test coverage for the chacha20 streamcipher and SchnorrSig implementation in bitcoin core. Work on human-readable error messages and CSV benchmark outputs for the secp256k1 library used by Bitcoin core.",
    organization: "libsecp256k1",
  },
  {
    studentName: "Dhruv Joshi",
    projectDescription: "Implement various SIGHASH methods in Electrum wallet.",
    organization: "Electrum Wallet",
  },
  {
    studentName: "Dipto Chakrabarty",
    projectDescription: "Reviewing, testing and fixing issues in Utreexo project.",
    organization: "Utreexo",
  },
  {
    studentName: "Hani Mohammed",
    projectDescription: "CLI improvements for Specter Desktop.",
    organization: "Specter Desktop",
  },
  {
    studentName: "Harsh Ghodkar",
    projectDescription: "Reviewing, testing and fixing issues in Bitcoin core.",
    organization: "Bitcoin Core",
  },
  {
    studentName: "Harshit Goyal",
    projectDescription: "Reviewing, testing and fixing issues in Bitcoin core.",
    organization: "Bitcoin Core",
  },
  {
    studentName: "Hemanth Krishna",
    projectDescription:
      "Contributing to v14.0-beta release for LND and improvements in watchtowers.",
    organization: "LND",
  },
  {
    studentName: "Kirandevraj",
    projectDescription: "Optimizing performance of descriptor wallets in Bitcoin core.",
    organization: "Bitcoin Core",
  },
  {
    studentName: "Manan Sharma",
    projectDescription: "Improvements to BTCPayServer & NBXplorer.",
    organization: "BTCPayServer & NBXplorer",
  },
  {
    studentName: "Mohit Bhat",
    projectDescription: "Improvements to Padawan wallet.",
    organization: "Padawan Wallet",
  },
  {
    studentName: "Naiza Singla",
    projectDescription: "Improvements to mempool and package relay in Bitcoin core.",
    organization: "Bitcoin Core",
  },
  {
    studentName: "Neha Kumari",
    projectDescription: "Lightning application to send and receive payments using LND nodes.",
    organization: "LND",
  },
  {
    studentName: "Nikhil Bartwal",
    projectDescription:
      "Add block re-org capability to the signet network, fix faucet's incompatibility with custom signet and improve documentation.",
    organization: "Bitcoin Core",
  },
  {
    studentName: "Pradyuman Verma",
    projectDescription:
      "Improvements to bcoin project in areas of test coverage, prune node services, compact block filters and BIP49 and BIP84 implementation.",
    organization: "bcoin",
  },
  {
    studentName: "Prakash Choudhary",
    projectDescription:
      "Developing fuzz test to prove that the Bitcoin core implementation of streamcipher chacha20 is the same as the reference implementation by D.J. Bernstein and improvements to BIP324.",
    organization: "Bitcoin Core",
  },
  {
    studentName: "Pranab Pandey",
    projectDescription: "Improvements to wallet RPC for accurate fee estimation.",
    organization: "Bitcoin Core",
  },
  {
    studentName: "Prateek Sancheti",
    projectDescription: "Improvements to bitcoin-core GUI i.e., bitcoin-qt.",
    organization: "Bitcoin Core",
  },
  {
    studentName: "Priyansh Rastogi",
    projectDescription:
      "Reviewing, testing and fixing issues in Mempool.space. Developing and integrating a Lightning Network Explorer.",
    organization: "Mempool.space",
  },
  {
    studentName: "Purva Chaudhari",
    projectDescription: "Develop functional tests for Test Feeler Connections in Bitcoin core.",
    organization: "Bitcoin Core",
  },
  {
    studentName: "Raj Maheshwari",
    projectDescription:
      "Improving the test coverage for bcoin, and updating it to be at par with the latest improvements in Bitcoin core such as bech32m addresses, BIP49, BIP84, pruned node services and other taproot features.",
    organization: "bcoin",
  },
  {
    studentName: "Rishabh",
    projectDescription: "Add a Lightning Network explorer to Mempool.space.",
    organization: "Mempool.space",
  },
  {
    studentName: "Ritick Goenka",
    projectDescription:
      "Reviewing, testing and fixing issues in Bitcoin core. Developing tests for mempool ancestor/descendant limits.",
    organization: "Bitcoin Core",
  },
  {
    studentName: "Rohit Ranjan",
    projectDescription:
      "Profile Guided Optimization (PGO) i.e., using profiling and instrumentation techniques to analyze run time statistics and integrate it in Bitcoin core.",
    organization: "Bitcoin Core",
  },
  {
    studentName: "Sandipan Dey",
    projectDescription: "Add support for Bech32 address and Taproot in Bitcoin Dev Kit.",
    organization: "Bitcoin Dev Kit",
  },
  {
    studentName: "Shashank Karmakar",
    projectDescription:
      "Adding enhanced logger, supporting CPFP (child-pays-for-parent) feature and BOLT12 in RTL.",
    organization: "RTL",
  },
  {
    studentName: "Shashwat Vangani",
    projectDescription: "Improvements to bitcoin-core GUI i.e., bitcoin-qt.",
    organization: "Bitcoin Core",
  },
  {
    studentName: "Shobhitaa Barik",
    projectDescription: "Developing a JavaScript webapp to remotely control a JoinMarket instance.",
    organization: "JoinMarket",
  },
  {
    studentName: "Shorya Kumar",
    projectDescription:
      "Improvements to Bitcoin core by code refactoring, performance optimization and benchmarking.",
    organization: "Bitcoin Core",
  },
  {
    studentName: "Shreyansh Yadav",
    projectDescription: "Add support for multiple peer-to-peer connections in bitcoin-s.",
    organization: "Bitcoin-S",
  },
  {
    studentName: "Shruthii RG",
    projectDescription:
      "Implement mempool for Bitcoin-S to enable a robust and fault tolerant p2p network.",
    organization: "Bitcoin-S",
  },
  {
    studentName: "Shubham Kumar",
    projectDescription: "Improvements to Zeus.",
    organization: "LDK",
  },
  {
    studentName: "Shubham Samrat",
    projectDescription: "Rust implementation of the Revault protocol.",
    organization: "Revault",
  },
  {
    studentName: "Shubhankar Gambhir",
    projectDescription: "Reviewing, testing and fixing issues in Bitcoin core.",
    organization: "Bitcoin Core",
  },
  {
    studentName: "Siddhant Chawla",
    projectDescription: "GUI improvements to Electrum wallet.",
    organization: "Electrum Wallet",
  },
  {
    studentName: "Sriram Devata",
    projectDescription:
      "Introduce a -nomempool runtime option to run a Bitcoin node without the mempool, and add a fuzz target for orphan transaction handling to detect potential security issues.",
    organization: "Bitcoin Core",
  },
  {
    studentName: "stratospher",
    projectDescription: "Fuzz testing improvements to Bitcoin core.",
    organization: "Bitcoin Core",
  },
  {
    studentName: "Sunidhi Sharma",
    projectDescription: "Improvements to Padawan wallet.",
    organization: "Padawan Wallet",
  },
  {
    studentName: "Tushar Singla",
    projectDescription: "CLI improvements for Specter Desktop.",
    organization: "Specter Desktop",
  },
  {
    studentName: "Vaibhav Garg",
    projectDescription: "Rust implementation of the Revault protocol.",
    organization: "Revault",
  },
  {
    studentName: "Vibhav Sharma",
    projectDescription: "Node.js implementation of LN.",
    organization: "node-lightning",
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
};

// Extract technologies from project descriptions
function extractTechnologies(description: string, orgName: string): string[] {
  const techs: string[] = [];
  const desc = description.toLowerCase();
  const org = orgName.toLowerCase();

  // Common Bitcoin/Lightning technologies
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
  if (desc.includes("webapp") || desc.includes("web app")) techs.push("web");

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
  if (desc.includes("explorer") || org.includes("mempool")) topics.push("Block Explorer");
  if (desc.includes("payment") || org.includes("btcpay")) topics.push("Payment Processing");

  return [...new Set(topics)];
}

async function importSoB2021Manual() {
  try {
    await mongoose.connect(process.env.MONGO_URI!);
    console.log("✅ Connected to MongoDB");

    // Group projects by organization
    const orgMap = new Map<string, StudentProject[]>();

    for (const project of sob2021Data) {
      const orgName = project.organization;
      if (!orgMap.has(orgName)) {
        orgMap.set(orgName, []);
      }
      orgMap.get(orgName)!.push(project);
    }

    console.log(
      `📊 Processing ${orgMap.size} organizations with ${sob2021Data.length} projects...`
    );

    // Clear existing SoB 2021 data
    await Organization.updateMany(
      { "participation.program": "SoB", "participation.years": 2021 },
      { $pull: { participation: { program: "SoB", years: 2021 } } }
    );
    console.log("🗑️  Cleared existing SoB 2021 participation data");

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
        title: p.projectDescription.split(".")[0] || p.projectDescription.substring(0, 100),
        description: p.projectDescription,
        student_name: p.studentName,
        project_url: p.projectLink,
      }));

      // Check if organization already exists
      const existingOrg = await Organization.findOne({ slug: uniqueSlug });

      if (existingOrg) {
        // Update existing organization
        const sobParticipation = existingOrg.participation.find((p) => p.program === "SoB");

        if (sobParticipation) {
          if (!sobParticipation.years.includes(2021)) {
            sobParticipation.years.push(2021);
            sobParticipation.years.sort((a, b) => b - a);
          }

          if (!sobParticipation.yearData) {
            sobParticipation.yearData = {};
          }
          sobParticipation.yearData[2021] = {
            projects_url:
              orgUrls[orgName] || `https://www.summerofbitcoin.org/program-details/2021`,
            num_projects: projectData.length,
            projects: projectData,
          };
        } else {
          existingOrg.participation.push({
            program: "SoB",
            years: [2021],
            yearData: {
              2021: {
                projects_url:
                  orgUrls[orgName] || `https://www.summerofbitcoin.org/program-details/2021`,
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
          url: orgUrls[orgName] || `https://www.summerofbitcoin.org/program-details/2021`,
          description: `${orgName} - Summer of Bitcoin 2021 organization. ${projects.length} project${projects.length > 1 ? "s" : ""} completed.`,
          category: "Other",
          topics: Array.from(allTopics),
          technologies: Array.from(allTechnologies),
          participation: [
            {
              program: "SoB" as const,
              years: [2021],
              yearData: {
                2021: {
                  projects_url:
                    orgUrls[orgName] || `https://www.summerofbitcoin.org/program-details/2021`,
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
      console.log("✅ Successfully imported new SoB 2021 organizations!");
    }

    console.log(`✅ Successfully imported Summer of Bitcoin 2021 data!`);
    console.log(`   - ${orgMap.size} organizations`);
    console.log(`   - ${sob2021Data.length} projects`);
    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error importing data:", error);
    process.exit(1);
  }
}

importSoB2021Manual();
