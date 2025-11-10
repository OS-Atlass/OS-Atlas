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

// Search GitHub API for organization
async function searchGitHubAPI(orgName: string): Promise<string | null> {
  if (!process.env.GITHUB_TOKEN) return null;
  
  try {
    // Try searching for the organization name as a user/org
    const searchQuery = encodeURIComponent(orgName);
    
    // First try to find the organization/user
    const orgResponse = await axios.get(
      `https://api.github.com/search/users?q=${searchQuery}+type:org&per_page=5`,
      {
        headers: {
          Accept: "application/vnd.github.v3+json",
          Authorization: `token ${process.env.GITHUB_TOKEN}`,
        },
        timeout: 5000,
      }
    );

    if (orgResponse.data.items && orgResponse.data.items.length > 0) {
      // Get the most relevant organization
      const org = orgResponse.data.items[0];
      return org.html_url;
    }
    
    // If no org found, try searching repositories
    const repoResponse = await axios.get(
      `https://api.github.com/search/repositories?q=${searchQuery}+in:name&sort=stars&order=desc&per_page=5`,
      {
        headers: {
          Accept: "application/vnd.github.v3+json",
          Authorization: `token ${process.env.GITHUB_TOKEN}`,
        },
        timeout: 5000,
      }
    );

    if (repoResponse.data.items && repoResponse.data.items.length > 0) {
      // Get the most popular repository and return its owner's GitHub URL
      const repo = repoResponse.data.items[0];
      return repo.owner.html_url;
    }
  } catch (error: any) {
    if (error.response?.status === 403 || error.response?.status === 429) {
      // Rate limited - will be handled by delay
      return null;
    }
  }
  
  return null;
}

// Try to find GitHub URL by scraping the organization's website
async function findGitHubOnWebsite(url: string): Promise<string | null> {
  if (!url || !url.startsWith('http')) return null;
  
  try {
    const response = await axios.get(url, {
      timeout: 10000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      maxRedirects: 5,
    });

    const html = response.data;
    
    // Look for GitHub links in the HTML
    const githubPatterns = [
      /href=["'](https?:\/\/github\.com\/[^"']+)["']/gi,
      /https?:\/\/github\.com\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9_.-]+/g,
      /github\.com\/([a-zA-Z0-9_-]+)\/([a-zA-Z0-9_.-]+)/g,
    ];

    for (const pattern of githubPatterns) {
      const matches = html.match(pattern);
      if (matches && matches.length > 0) {
        for (const match of matches) {
          // Clean up the match (remove quotes, etc.)
          const cleanMatch = match.replace(/["']/g, '').trim();
          const githubUrl = extractGitHubUrl(cleanMatch);
          if (githubUrl) {
            return githubUrl;
          }
        }
      }
    }
  } catch (error: any) {
    // Silently fail
  }
  
  return null;
}

// Comprehensive mapping of organization names to GitHub URLs
const knownGitHubUrls: Record<string, string> = {
  // Bitcoin/Lightning Network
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
  
  // Major Open Source Organizations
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
  "QEMU": "https://github.com/qemu",
  "PostgreSQL": "https://github.com/postgres",
  "MariaDB": "https://github.com/MariaDB",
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
  "Homebrew": "https://github.com/Homebrew",
  "Docker": "https://github.com/docker",
  "Kubernetes": "https://github.com/kubernetes",
  "Ansible": "https://github.com/ansible",
  "TensorFlow": "https://github.com/tensorflow",
  "PyTorch": "https://github.com/pytorch",
  "React": "https://github.com/facebook/react",
  "Vue.js": "https://github.com/vuejs",
  "Angular": "https://github.com/angular",
  
  // Additional common ones
  "Ceph Foundation": "https://github.com/ceph",
  "52°North Initiative for Geospatial Open Source Software GmbH": "https://github.com/52North",
  "AOSSIE": "https://github.com/aossie",
  "ArchC": "https://github.com/ArchC",
  "BeagleBoard.org": "https://github.com/beagleboard",
  "BioJS": "https://github.com/biojs",
  "BRL-CAD": "https://github.com/BRL-CAD",
  "BuildmLearn": "https://github.com/BuildmLearn",
  "Catrobat": "https://github.com/Catrobat",
  "CERN SFT": "https://github.com/cern-sft",
  "Chapel": "https://github.com/chapel-lang",
  "CiviCRM": "https://github.com/civicrm",
  "CloudCV": "https://github.com/CloudCV",
  "coreboot": "https://github.com/coreboot",
  "CVXPY": "https://github.com/cvxpy",
  "Discourse": "https://github.com/discourse",
  "FOSSASIA": "https://github.com/fossasia",
  "GNU Octave": "https://github.com/gnu-octave",
  "GNU Radio": "https://github.com/gnuradio",
  "GPAC": "https://github.com/gpac",
  "gRPC": "https://github.com/grpc",
  "Jitsi": "https://github.com/jitsi",
  "Libvirt": "https://github.com/libvirt",
  "Liquid Galaxy project": "https://github.com/LiquidGalaxy",
  "MuseScore": "https://github.com/musescore",
  "NumFOCUS": "https://github.com/numfocus",
  "OpenCV": "https://github.com/opencv",
  "Oppia Foundation": "https://github.com/oppia",
  "OSGeo": "https://github.com/OSGeo",
  "R project for statistical computing": "https://github.com/r-project",
  "ReactOS": "https://github.com/reactos",
  "Sage Mathematical Software System": "https://github.com/sagemath",
  "Scala": "https://github.com/scala",
  "ScummVM": "https://github.com/scummvm",
  "Sugar Labs": "https://github.com/sugarlabs",
  "SymPy": "https://github.com/sympy",
  "TEAMMATES @ National University of Singapore": "https://github.com/teammates",
  "The FreeBSD Project": "https://github.com/freebsd",
  "The Julia Language": "https://github.com/JuliaLang",
  "The LLVM Compiler Infrastructure": "https://github.com/llvm",
  "The NetBSD Foundation": "https://github.com/NetBSD",
  "The Wine Project": "https://github.com/winehq",
  "X.Org Foundation": "https://github.com/Xorg",
  "Zulip": "https://github.com/zulip",
};

async function findGitHubUrlsComprehensive() {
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
      // 5. Try to find GitHub on organization's website
      if (!githubUrl && org.url) {
        try {
          console.log(`🔍 Searching organization website for GitHub link...`);
          githubUrl = await findGitHubOnWebsite(org.url);
          if (githubUrl) {
            console.log(`✅ Found on website: ${githubUrl}`);
          }
        } catch (error: any) {
          // Silently fail
        }
      }
      // 6. Try GitHub API search
      if (!githubUrl && process.env.GITHUB_TOKEN) {
        try {
          console.log(`🔍 Searching GitHub API...`);
          githubUrl = await searchGitHubAPI(org.name);
          if (githubUrl) {
            console.log(`✅ Found via GitHub API: ${githubUrl}`);
          }
          // Delay to avoid rate limits (5000 requests/hour for authenticated)
          await new Promise((resolve) => setTimeout(resolve, 1000));
        } catch (error: any) {
          if (error.response?.status === 403 || error.response?.status === 429) {
            console.log(`⚠️  Rate limited, waiting...`);
            await new Promise((resolve) => setTimeout(resolve, 5000));
          }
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

findGitHubUrlsComprehensive();


