import dotenv from "dotenv";
import mongoose from "mongoose";
import axios from "axios";
import Organization, { IOrganization, IParticipation } from "../models/Organization.js";
import slugify from "slugify";

dotenv.config();

interface SoBProject {
  id: string;
  fields: {
    Name?: string;
    Description?: string;
    Project?: string;
    Years?: string[];
    University?: string;
    Mentor?: string;
    Organization?: string;
    [key: string]: any;
  };
}

interface SoBOrganization {
  name: string;
  url?: string;
  description?: string;
  image_url?: string;
  category?: string;
  topics?: string[];
  technologies?: string[];
  projects?: Array<{
    title: string;
    student_name?: string;
    description?: string;
    project_url?: string;
  }>;
}

async function fetchSoB2021FromAirtable(): Promise<SoBOrganization[]> {
  const organizations: Map<string, SoBOrganization> = new Map();
  
  try {
    // Airtable base ID and table name from the website
    const airtableBaseId = "appX7FFuCrAihbphb";
    const airtableTableName = "Projects";
    const airtableUrl = `https://api.airtable.com/v0/${airtableBaseId}/${airtableTableName}`;
    
    console.log(`🔍 Fetching Summer of Bitcoin 2021 data from Airtable...`);
    
    // Try to fetch from Airtable API (may require authentication)
    // If this fails, we'll fall back to web scraping
    let projects: SoBProject[] = [];
    
    try {
      const response = await axios.get(airtableUrl, {
        headers: {
          'Authorization': `Bearer ${process.env.AIRTABLE_API_KEY || ''}`,
          'User-Agent': 'Mozilla/5.0'
        },
        params: {
          filterByFormula: "FIND('2021', {Years}) > 0",
          maxRecords: 500
        },
        timeout: 30000
      });
      
      projects = response.data.records || [];
      console.log(`✅ Fetched ${projects.length} projects from Airtable API`);
    } catch (apiError: any) {
      console.log(`⚠️  Airtable API access failed (${apiError.message}), trying web scraping...`);
      
      // Fallback: Try to scrape from the website
      return await scrapeSoB2021FromWebsite();
    }
    
    // Process projects and group by organization
    for (const project of projects) {
      const orgName = project.fields.Organization || project.fields.Name || "Unknown Organization";
      const projectName = project.fields.Project || project.fields.Name || "";
      const description = project.fields.Description || "";
      
      if (!organizations.has(orgName)) {
        organizations.set(orgName, {
          name: orgName,
          description: description,
          projects: [],
          technologies: [],
          topics: ["Bitcoin", "Open Source"],
        });
      }
      
      const org = organizations.get(orgName)!;
      
      if (projectName) {
        org.projects = org.projects || [];
        org.projects.push({
          title: projectName,
          student_name: project.fields.University || undefined,
          description: description,
        });
      }
      
      // Extract technologies from project name/description
      const techKeywords = ["bitcoin", "lightning", "bdk", "core", "rust", "python", "javascript", "c++", "c"];
      const text = `${projectName} ${description}`.toLowerCase();
      for (const tech of techKeywords) {
        if (text.includes(tech) && !org.technologies?.includes(tech)) {
          org.technologies = org.technologies || [];
          org.technologies.push(tech);
        }
      }
    }
    
  } catch (error: any) {
    console.error(`❌ Error fetching from Airtable: ${error.message}`);
    throw error;
  }
  
  return Array.from(organizations.values());
}

async function scrapeSoB2021FromWebsite(): Promise<SoBOrganization[]> {
  const organizations: Map<string, SoBOrganization> = new Map();
  
  try {
    console.log("🌐 Starting web scraping with Puppeteer...");
    const puppeteer = await import("puppeteer");
    const browser = await puppeteer.default.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');
    
    const baseUrl = "https://www.summerofbitcoin.org";
    const programUrl = `${baseUrl}/program-details/2021`;
    
    console.log(`📖 Loading page: ${programUrl}`);
    await page.goto(programUrl, { waitUntil: 'networkidle2', timeout: 60000 });
    
    // Wait for the list to load
    await page.waitForSelector('.sw-js-list-item-container, .sw-js-single-item-container, [class*="list-item"]', { timeout: 30000 }).catch(() => {
      console.log("⚠️  List items not found, trying alternative selectors...");
    });
    
    // Wait a bit for JavaScript to render
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Extract organization data from the page
    const orgData = await page.evaluate(() => {
      const orgs: Array<{
        name: string;
        description: string;
        url: string;
        image_url?: string;
        projects: Array<{ title: string }>;
        technologies: string[];
        topics: string[];
      }> = [];
      
      // Try multiple selectors to find organization items
      const selectors = [
        '.sw-js-list-item-container',
        '.sw-js-single-item-container',
        '[class*="list-item"]',
        '[class*="organization"]',
        '.card',
        'article'
      ];
      
      let items: any[] = [];
      for (const selector of selectors) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const doc = (globalThis as any).document;
        if (doc) {
          const found = doc.querySelectorAll(selector);
          if (found && found.length > 0) {
            items = Array.from(found);
            break;
          }
        }
      }
      
      items.forEach((item: any) => {
        const nameEl = item.querySelector('h1, h2, h3, h4, [class*="name"], [class*="title"]');
        const name = nameEl?.textContent?.trim();
        
        if (name && name.length > 2) {
          const descEl = item.querySelector('p, [class*="description"], [class*="desc"]');
          const description = descEl?.textContent?.trim() || '';
          
          const linkEl = item.querySelector('a[href*="/program-details/2021/r/"]');
          const url = linkEl?.getAttribute('href') || '';
          
          const imgEl = item.querySelector('img');
          const imageUrl = imgEl?.getAttribute('src') || '';
          
          // Extract project/tag information
          const projectEl = item.querySelector('[class*="project"], [class*="tag"]');
          const project = projectEl?.textContent?.trim() || '';
          
          orgs.push({
            name: name,
            description: description,
            url: url.startsWith('http') ? url : `https://www.summerofbitcoin.org${url}`,
            image_url: imageUrl.startsWith('http') ? imageUrl : imageUrl ? `https://www.summerofbitcoin.org${imageUrl}` : undefined,
            projects: project ? [{ title: project }] : [],
            technologies: [],
            topics: ["Bitcoin", "Open Source"],
          });
        }
      });
      
      return orgs;
    });
    
    console.log(`📊 Found ${orgData.length} organizations from page scraping`);
    
    // If we found organizations, process them
    if (orgData.length > 0) {
      for (const org of orgData) {
        if (!organizations.has(org.name)) {
          organizations.set(org.name, org);
        } else {
          // Merge projects if organization already exists
          const existing = organizations.get(org.name)!;
          if (org.projects && org.projects.length > 0) {
            existing.projects = [...(existing.projects || []), ...org.projects];
          }
        }
      }
    } else {
      // Try to extract from page text/JSON data
      const pageContent = await page.content();
      
      // Look for JSON data in script tags
      const jsonMatch = pageContent.match(/collectionSetup\s*=\s*JSON\.parse\(`({[^`]+})`\)/);
      if (jsonMatch) {
        try {
          const config = JSON.parse(jsonMatch[1]);
          console.log("📋 Found Airtable configuration in page");
          // We can use this to understand the data structure
        } catch (e) {
          console.log("⚠️  Could not parse JSON config");
        }
      }
      
      // Try to find any organization names in the page
      const textContent = await page.evaluate(() => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const doc = (globalThis as any).document;
        return doc && doc.body ? doc.body.textContent || '' : '';
      });
      const orgNamePattern = /([A-Z][a-zA-Z\s&]{3,50}(?:Foundation|Project|Organization|Network|Core|Kit|Space|Lab|Studio|Inc|LLC|GmbH)?)/g;
      const matches = textContent.match(orgNamePattern);
      
      if (matches && matches.length > 0) {
        console.log(`📝 Found ${matches.length} potential organization names in page text`);
        // Filter out common false positives
        const validNames = matches.filter((name: string) => 
          !name.includes('Summer of Bitcoin') && 
          name.length > 5 && 
          name.length < 50
        );
        
        for (const name of validNames.slice(0, 20)) { // Limit to first 20
          if (!organizations.has(name)) {
            organizations.set(name, {
              name: name,
              description: "Summer of Bitcoin 2021 organization",
              technologies: [],
              topics: ["Bitcoin", "Open Source"],
              projects: [],
            });
          }
        }
      }
    }
    
    await browser.close();
    
  } catch (error: any) {
    console.error(`❌ Error scraping website: ${error.message}`);
    // Don't throw, return what we have
  }
  
  return Array.from(organizations.values());
}

async function importSoB2021Data() {
  try {
    await mongoose.connect(process.env.MONGO_URI!);
    console.log("✅ Connected to MongoDB");

    // Fetch organizations from Airtable or scrape from website
    const sobOrgs = await fetchSoB2021FromAirtable();
    
    if (sobOrgs.length === 0) {
      console.log("⚠️  No organizations found. The website structure may have changed.");
      console.log("💡 You may need to manually update the scraper or use an API endpoint if available.");
      process.exit(1);
    }
    
    console.log(`📊 Scraped ${sobOrgs.length} organizations from Summer of Bitcoin 2021`);
    
    // Clear existing SoB 2021 data
    await Organization.updateMany(
      { "participation.program": "SoB", "participation.years": 2021 },
      { $pull: { participation: { program: "SoB", years: 2021 } } }
    );
    console.log("🗑️  Cleared existing SoB 2021 participation data");

    const organizationsToInsert: any[] = [];
    const usedSlugs = new Set<string>();

    for (const sobOrg of sobOrgs) {
      // Generate unique slug
      let baseSlug = slugify(sobOrg.name, { lower: true, strict: true });
      let uniqueSlug = baseSlug;
      let counter = 1;
      while (usedSlugs.has(uniqueSlug)) {
        uniqueSlug = `${baseSlug}-${counter}`;
        counter++;
      }
      usedSlugs.add(uniqueSlug);

      // Check if organization already exists
      const existingOrg = await Organization.findOne({ slug: uniqueSlug });
      
      if (existingOrg) {
        // Update existing organization
        const sobParticipation = existingOrg.participation.find(
          (p) => p.program === "SoB"
        );
        
        if (sobParticipation) {
          // Add 2021 to years if not present
          if (!sobParticipation.years.includes(2021)) {
            sobParticipation.years.push(2021);
            sobParticipation.years.sort((a, b) => b - a);
          }
          
          // Add year data
          if (!sobParticipation.yearData) {
            sobParticipation.yearData = {};
          }
          sobParticipation.yearData[2021] = {
            projects_url: sobOrg.url || `https://www.summerofbitcoin.org/program-details/2021`,
            num_projects: sobOrg.projects?.length || 0,
            projects: sobOrg.projects || [],
          };
        } else {
          // Add new SoB participation
          existingOrg.participation.push({
            program: "SoB",
            years: [2021],
            yearData: {
              2021: {
                projects_url: sobOrg.url || `https://www.summerofbitcoin.org/program-details/2021`,
                num_projects: sobOrg.projects?.length || 0,
                projects: sobOrg.projects || [],
              },
            },
          });
        }
        
        // Update other fields
        if (sobOrg.description && !existingOrg.description) {
          existingOrg.description = sobOrg.description;
        }
        if (sobOrg.image_url && !existingOrg.image_url) {
          existingOrg.image_url = sobOrg.image_url;
        }
        if (sobOrg.technologies && sobOrg.technologies.length > 0) {
          existingOrg.technologies = [
            ...new Set([...existingOrg.technologies, ...sobOrg.technologies]),
          ];
        }
        if (sobOrg.topics && sobOrg.topics.length > 0) {
          existingOrg.topics = [
            ...new Set([...existingOrg.topics, ...sobOrg.topics]),
          ];
        }
        
        await existingOrg.save();
        console.log(`✅ Updated existing organization: ${sobOrg.name}`);
      } else {
        // Create new organization
        const newOrg: any = {
          name: sobOrg.name,
          slug: uniqueSlug,
          url: sobOrg.url || `https://www.summerofbitcoin.org/program-details/2021`,
          image_url: sobOrg.image_url,
          description: sobOrg.description || "Summer of Bitcoin 2021 organization",
          category: sobOrg.category || "Other",
          topics: sobOrg.topics || [],
          technologies: sobOrg.technologies || [],
          participation: [
            {
              program: "SoB" as const,
              years: [2021],
              yearData: {
                2021: {
                  projects_url: sobOrg.url || `https://www.summerofbitcoin.org/program-details/2021`,
                  num_projects: sobOrg.projects?.length || 0,
                  projects: sobOrg.projects || [],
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

    console.log("✅ Successfully imported Summer of Bitcoin 2021 data!");
    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error importing data:", error);
    process.exit(1);
  }
}

importSoB2021Data();

