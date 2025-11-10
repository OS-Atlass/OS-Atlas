import dotenv from "dotenv";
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

// Search GitHub API for organization
async function searchGitHub(orgName: string): Promise<string | null> {
  try {
    // Try searching for the organization name
    const searchQuery = encodeURIComponent(orgName);
    const response = await axios.get(
      `https://api.github.com/search/repositories?q=${searchQuery}+in:name&sort=stars&order=desc&per_page=5`,
      {
        headers: {
          Accept: "application/vnd.github.v3+json",
          ...(process.env.GITHUB_TOKEN && {
            Authorization: `token ${process.env.GITHUB_TOKEN}`,
          }),
        },
        timeout: 5000,
      }
    );

    if (response.data.items && response.data.items.length > 0) {
      // Get the most popular repository
      const repo = response.data.items[0];
      return repo.html_url;
    }
  } catch (error: any) {
    // Rate limit or other error - continue without GitHub URL
    if (error.response?.status === 403) {
      console.log(`⚠️  Rate limited for ${orgName}, skipping GitHub search`);
      // If rate limited, wait longer before next request
      await new Promise((resolve) => setTimeout(resolve, 5000));
    } else if (error.response?.status === 429) {
      // Too many requests - wait even longer
      const retryAfter = error.response.headers['retry-after'] || 60;
      console.log(`⚠️  Rate limit exceeded. Waiting ${retryAfter} seconds...`);
      await new Promise((resolve) => setTimeout(resolve, retryAfter * 1000));
    }
  }
  
  return null;
}

// Common GitHub URL patterns for known organizations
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
};

async function findGitHubUrls() {
  try {
    await mongoose.connect(process.env.MONGO_URI!);
    console.log("✅ Connected to MongoDB");

    const organizations = await Organization.find({}).lean();
    console.log(`📊 Processing ${organizations.length} organizations...`);

    let updated = 0;
    let skipped = 0;
    let notFound = 0;

    for (const org of organizations) {
      // Skip if already has GitHub URL
      if (org.github_url) {
        skipped++;
        continue;
      }

      let githubUrl: string | null = null;

      // 1. Check known GitHub URLs
      if (knownGitHubUrls[org.name]) {
        githubUrl = knownGitHubUrls[org.name];
        console.log(`✅ Found known GitHub URL for ${org.name}: ${githubUrl}`);
      }
      // 2. Check if main URL is GitHub
      else if (org.url) {
        githubUrl = extractGitHubUrl(org.url);
        if (githubUrl) {
          console.log(`✅ Extracted GitHub URL from main URL for ${org.name}: ${githubUrl}`);
        }
      }
      // 3. Check blog_url
      if (!githubUrl && org.blog_url) {
        githubUrl = extractGitHubUrl(org.blog_url);
        if (githubUrl) {
          console.log(`✅ Extracted GitHub URL from blog URL for ${org.name}: ${githubUrl}`);
        }
      }
      // 4. Check ideas_url
      if (!githubUrl && org.ideas_url) {
        githubUrl = extractGitHubUrl(org.ideas_url);
        if (githubUrl) {
          console.log(`✅ Extracted GitHub URL from ideas URL for ${org.name}: ${githubUrl}`);
        }
      }
      // 5. Try GitHub API search (only if we have a token to avoid rate limits)
      if (!githubUrl && process.env.GITHUB_TOKEN) {
        console.log(`🔍 Searching GitHub for ${org.name}...`);
        githubUrl = await searchGitHub(org.name);
        if (githubUrl) {
          console.log(`✅ Found GitHub URL via API for ${org.name}: ${githubUrl}`);
        }
        // Longer delay to avoid rate limits (GitHub allows 5000 requests/hour for authenticated users)
        // With 1.2 second delay, we can do ~3000 requests/hour safely
        await new Promise((resolve) => setTimeout(resolve, 1200));
      }

      if (githubUrl) {
        await Organization.updateOne(
          { _id: org._id },
          { $set: { github_url: githubUrl } }
        );
        updated++;
      } else {
        notFound++;
        console.log(`⚠️  Could not find GitHub URL for ${org.name}`);
      }
    }

    console.log("\n📊 Summary:");
    console.log(`✅ Updated: ${updated}`);
    console.log(`⏭️  Skipped (already had GitHub URL): ${skipped}`);
    console.log(`❌ Not found: ${notFound}`);
    console.log("\n✅ GitHub URL finding complete!");

    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error finding GitHub URLs:", error);
    process.exit(1);
  }
}

findGitHubUrls();

