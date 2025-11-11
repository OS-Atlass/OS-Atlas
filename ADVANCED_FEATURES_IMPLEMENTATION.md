# Advanced Features Implementation Guide

## ✅ Completed Backend Features

### 1. Updated Organization Schema (`backend/models/Organization.ts`)
Added new fields:
- `contribution_types` - Array of contribution types (Code, Documentation, Design, etc.)
- `project_scope` - Object with sizes and difficulty
- `mentor_profile` - Object with timezone, availability, languages
- `stipend` - Object with min/max/currency
- `eligibility` - Array of eligibility options
- `communication_channels` - Array of communication channels
- `onboarding_tags` - Array of onboarding experience tags
- `community_health` - Object with GitHub metrics and beginner-friendly score

### 2. Wishlist System (`backend/models/Wishlist.ts` + `backend/routes/wishlistRoutes.ts`)
API Endpoints:
- `GET /api/wishlist` - Get user's wishlist
- `POST /api/wishlist/add` - Add organization to wishlist
- `POST /api/wishlist/remove` - Remove from wishlist
- `PATCH /api/wishlist/notes` - Update notes for wishlist item
- `GET /api/wishlist/check/:organizationId` - Check if in wishlist

### 3. Compare Feature (`backend/routes/organizationRoutes.ts`)
API Endpoint:
- `POST /api/organizations/compare` - Compare up to 5 organizations side-by-side

### 4. Community Health Script (`backend/scripts/updateCommunityHealth.ts`)
Fetches and calculates:
- Average response time
- Last commit/PR dates
- Open/closed issues count
- Contributors count
- Good first issues count
- Beginner-friendly score (1-5)
- Documentation checks (CONTRIBUTING.md, CODE_OF_CONDUCT.md)

Run with: `npm run update:health`

### 5. Enhanced Filtering (`backend/routes/organizationRoutes.ts`)
New filter parameters:
- `contribution_type` - Filter by contribution type
- `difficulty` - Filter by difficulty level
- `eligibility` - Filter by eligibility
- `communication_channel` - Filter by communication channels
- `min_score` - Filter by minimum beginner-friendly score

## ✅ Completed Frontend Features

### 1. Enhanced FilterSidebar (`frontend/components/FilterSidebar.tsx`)
New filter sections:
- 🎯 Contribution Type
- 📊 Difficulty Level
- ✅ Eligibility
- 💬 Communication Channels
- ⭐ Minimum Beginner Score (slider)

Collapsible sections with search functionality for better UX.

## 🚧 Remaining Tasks

### Frontend Tasks:

#### 1. Update `frontend/app/page.tsx`
Need to add state management for new filters:
```typescript
const [selectedContributionTypes, setSelectedContributionTypes] = useState<string[]>([])
const [selectedDifficulties, setSelectedDifficulties] = useState<string[]>([])
const [selectedEligibility, setSelectedEligibility] = useState<string[]>([])
const [selectedCommunicationChannels, setSelectedCommunicationChannels] = useState<string[]>([])
const [minScore, setMinScore] = useState<number | null>(null)
```

Update API call to include new filters in query params.

#### 2. Update `frontend/lib/api.ts`
Add new fields to `Organization` interface:
```typescript
export interface Organization {
  // ... existing fields ...
  contribution_types?: string[]
  project_scope?: {
    sizes?: string[]
    difficulty?: string
  }
  mentor_profile?: {
    timezone?: string
    availability?: string[]
    languages?: string[]
  }
  stipend?: {
    min?: number
    max?: number
    currency?: string
  }
  eligibility?: string[]
  communication_channels?: string[]
  onboarding_tags?: string[]
  community_health?: {
    avg_response_time_days?: number
    beginner_friendly_score?: number
    good_first_issues_count?: number
    has_contributing_guide?: boolean
    has_code_of_conduct?: boolean
    // ... other fields
  }
}
```

Update `fetchOrganizations` to include new filter params.

#### 3. Update `frontend/components/OrganizationCard.tsx`
Add community health badges:
```tsx
{/* Beginner-Friendly Score Badge */}
{organization.community_health?.beginner_friendly_score && (
  <div className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
    ⭐ {organization.community_health.beginner_friendly_score}/5
  </div>
)}

{/* Response Time Badge */}
{organization.community_health?.avg_response_time_days && 
 organization.community_health.avg_response_time_days <= 3 && (
  <div className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
    ⚡ Fast Response
  </div>
)}

{/* Good First Issues Badge */}
{organization.community_health?.good_first_issues_count && 
 organization.community_health.good_first_issues_count > 0 && (
  <div className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
    🎯 {organization.community_health.good_first_issues_count} Beginner Issues
  </div>
)}
```

#### 4. Create Wishlist Components

**a. `frontend/components/WishlistButton.tsx`**
- Heart icon button to add/remove from wishlist
- Shows filled heart if in wishlist
- Requires authentication

**b. `frontend/app/wishlist/page.tsx`**
- Protected route showing user's wishlist
- Display all saved organizations
- Allow removal and notes editing

#### 5. Create Compare Page

**`frontend/app/compare/page.tsx`**
- Side-by-side comparison of organizations
- Compare fields: programs, technologies, community health, stipend, etc.
- Allow selecting 2-5 organizations from main page

### Backend Tasks:

#### 6. Populate Sample Data
Run scripts to populate new fields:
```bash
# Update community health for all organizations with GitHub URLs
npm run update:health

# Manually update some organizations with sample data for:
# - contribution_types
# - project_scope.difficulty
# - eligibility
# - communication_channels
# - mentor_profile
# - stipend
```

## Usage Guide

### For Users:
1. **Filter by Contribution Type**: Find orgs that need documentation, design, or code
2. **Filter by Difficulty**: Match your skill level (Beginner/Intermediate/Advanced)
3. **Filter by Communication**: Find orgs using your preferred chat platform
4. **Filter by Beginner Score**: Find welcoming communities with good documentation
5. **Add to Wishlist**: Save interesting organizations for later
6. **Compare Organizations**: Compare side-by-side before applying

### For Admins:
1. **Update Community Health**: Run `npm run update:health` periodically (weekly recommended)
2. **Manual Data Enrichment**: Add contribution types, difficulties, etc. through MongoDB or admin panel
3. **Monitor GitHub API Rate Limits**: With token: 5000 requests/hour, Without: 60 requests/hour

## API Documentation

### Wishlist APIs
```
GET    /api/wishlist                      - Get user's wishlist
POST   /api/wishlist/add                  - Add to wishlist
       Body: { organization_id, notes? }
POST   /api/wishlist/remove               - Remove from wishlist
       Body: { organization_id }
PATCH  /api/wishlist/notes                - Update notes
       Body: { organization_id, notes }
GET    /api/wishlist/check/:orgId         - Check if in wishlist
```

### Organization APIs
```
GET    /api/organizations                 - List with filters
       Query params: search, program, year, category, technology, topic,
                    contribution_type, difficulty, eligibility, 
                    communication_channel, min_score, page, limit
POST   /api/organizations/compare         - Compare organizations
       Body: { slugs: string[] }           - Max 5 slugs
GET    /api/organizations/:slug           - Get single organization
```

## Next Steps

1. ✅ Backend schema and APIs complete
2. ✅ FilterSidebar component updated
3. ⏳ Update main page state management
4. ⏳ Update api.ts types
5. ⏳ Add badges to OrganizationCard
6. ⏳ Create wishlist components
7. ⏳ Create compare page
8. ⏳ Populate sample data

## Notes

- All new features are backward compatible
- Existing organizations will work fine without new fields
- Community health data is cached and updated periodically
- Wishlist requires user authentication
- Compare feature works client-side with API data


