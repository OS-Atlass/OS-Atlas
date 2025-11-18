# How to Import Organizations JSON into MongoDB

This guide shows you how to import the `organizations_mongodb.json` file into your MongoDB database.

## File Location
- JSON file: `backend/sql/organizations_mongodb.json`
- Contains: 113 LFX organizations from SQL backup

---

## Method 1: Using MongoDB Compass (Easiest - GUI)

1. **Open MongoDB Compass**
   - Download from: https://www.mongodb.com/try/download/compass
   - Connect to your MongoDB database

2. **Navigate to your database**
   - Select your database (e.g., `open-source-tracker`)
   - Select the `organizations` collection

3. **Import the file**
   - Click **"Add Data"** button (top right)
   - Select **"Import File"**
   - Choose `organizations_mongodb.json`
   - Select **"JSON"** as file type
   - Click **"Import"**

4. **Verify**
   - Check that 113 documents were imported
   - Verify organizations appear in the collection

---

## Method 2: Using mongoimport (Command Line)

### Prerequisites
- MongoDB tools installed
- Connection string to your database

### Command

```bash
cd backend/sql

# Using connection string
mongoimport --uri="mongodb://localhost:27017/open-source-tracker" \
  --collection=organizations \
  --file=organizations_mongodb.json \
  --jsonArray \
  --drop

# Or using connection string with authentication
mongoimport --uri="mongodb://username:password@host:port/database" \
  --collection=organizations \
  --file=organizations_mongodb.json \
  --jsonArray \
  --drop
```

### Options Explained
- `--uri`: Your MongoDB connection string
- `--collection`: Target collection name (`organizations`)
- `--file`: Path to JSON file
- `--jsonArray`: File contains JSON array
- `--drop`: Drop collection before importing (optional - removes existing data)

### Without --drop flag
If you want to keep existing data and only add new organizations:

```bash
mongoimport --uri="your-connection-string" \
  --collection=organizations \
  --file=organizations_mongodb.json \
  --jsonArray
```

---

## Method 3: Using MongoDB Shell (mongosh)

1. **Open MongoDB Shell**
   ```bash
   mongosh "your-connection-string"
   ```

2. **Switch to your database**
   ```javascript
   use open-source-tracker
   ```

3. **Import the JSON file**
   ```javascript
   // Read and parse the JSON file
   const fs = require('fs');
   const orgs = JSON.parse(fs.readFileSync('./sql/organizations_mongodb.json', 'utf8'));
   
   // Insert all organizations
   db.organizations.insertMany(orgs);
   ```

   Or use the insert script:
   ```javascript
   load('./sql/organizations_mongodb_insert.js')
   ```

---

## Method 4: Using Node.js Script

Run the import script:

```bash
cd backend
npm run import:all:orgs
```

This will:
- Read the SQL backup
- Import all organizations
- Update existing ones
- Create new ones

---

## Method 5: Using MongoDB Compass Query Bar

1. Open MongoDB Compass
2. Connect to your database
3. Select `organizations` collection
4. Click on the query bar
5. Paste this query (after reading the JSON file):

```javascript
// First, read the file content
// Then use insertMany in the query bar
db.organizations.insertMany([...paste JSON array here...])
```

---

## Important Notes

### ⚠️ Before Importing

1. **Backup your database** (if you have existing data)
   ```bash
   mongodump --uri="your-connection-string" --out=./backup
   ```

2. **Check for duplicates**
   - The import script handles duplicates automatically
   - If using mongoimport, existing organizations might create duplicates
   - Use `--drop` flag only if you want to replace all data

3. **Verify your connection string**
   - Format: `mongodb://username:password@host:port/database`
   - Or: `mongodb+srv://username:password@cluster.mongodb.net/database`

### ✅ After Importing

1. **Verify the import**
   ```bash
   npm run verify:all:orgs
   ```

2. **Check for duplicates**
   ```bash
   npm run check:duplicates
   ```

3. **Count organizations**
   ```javascript
   // In MongoDB shell
   db.organizations.countDocuments({"participation.program": "LFX"})
   ```

---

## Troubleshooting

### Error: "E11000 duplicate key error"
- **Solution**: Organizations already exist. Use update instead of insert:
  ```bash
  npm run import:all:orgs  # This handles updates automatically
  ```

### Error: "Connection refused"
- **Solution**: Check your MongoDB connection string and ensure MongoDB is running

### Error: "File not found"
- **Solution**: Make sure you're in the correct directory:
  ```bash
  cd backend/sql
  ls -la organizations_mongodb.json
  ```

### Imported but not showing
- **Solution**: 
  - Refresh MongoDB Compass
  - Check if you're looking at the correct database/collection
  - Verify the filter: `{"participation.program": "LFX"}`

---

## Recommended Method

**For first-time import**: Use **Method 1 (MongoDB Compass)** - it's the easiest and most visual.

**For automated/scripted import**: Use **Method 4 (Node.js script)** - it handles duplicates and updates automatically.

---

## Quick Import Command (Copy-Paste Ready)

Replace `YOUR_CONNECTION_STRING` with your actual MongoDB connection string:

```bash
cd backend/sql
mongoimport --uri="YOUR_CONNECTION_STRING" \
  --collection=organizations \
  --file=organizations_mongodb.json \
  --jsonArray
```

