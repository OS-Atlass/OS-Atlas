import dotenv from "dotenv";
import fetch from "node-fetch";

// Load environment variables
dotenv.config();

const API_BASE_URL =
  process.env.API_BASE_URL || "https://os-atlas-backend-689708011722.us-central1.run.app";

// Sample GitHub webhook payloads for testing
const samplePRMergedPayload = {
  action: "closed",
  pull_request: {
    id: 123456789,
    number: 123,
    title: "Add awesome new feature",
    html_url: "https://github.com/testorg/testrepo/pull/123",
    merged: true,
    state: "closed",
    user: {
      id: 987654321,
      login: "testuser",
      avatar_url: "https://github.com/avatars/u/987654321",
      html_url: "https://github.com/testuser",
    },
  },
  repository: {
    id: 456789123,
    name: "testrepo",
    full_name: "testorg/testrepo",
    html_url: "https://github.com/testorg/testrepo",
    owner: {
      id: 123456789,
      login: "testorg",
      avatar_url: "https://github.com/avatars/u/123456789",
    },
  },
};

const samplePRClosedPayload = {
  action: "closed",
  pull_request: {
    id: 123456790,
    number: 124,
    title: "Fix critical bug",
    html_url: "https://github.com/testorg/testrepo/pull/124",
    merged: false,
    state: "closed",
    user: {
      id: 987654321,
      login: "testuser",
      avatar_url: "https://github.com/avatars/u/987654321",
      html_url: "https://github.com/testuser",
    },
  },
  repository: {
    id: 456789123,
    name: "testrepo",
    full_name: "testorg/testrepo",
    html_url: "https://github.com/testorg/testrepo",
    owner: {
      id: 123456789,
      login: "testorg",
      avatar_url: "https://github.com/avatars/u/123456789",
    },
  },
};

const sampleIssueAssignedPayload = {
  action: "assigned",
  issue: {
    id: 123456791,
    number: 456,
    title: "Implement user authentication",
    html_url: "https://github.com/testorg/testrepo/issues/456",
    state: "open",
    user: {
      id: 111222333,
      login: "issueauthor",
      avatar_url: "https://github.com/avatars/u/111222333",
    },
  },
  assignee: {
    id: 987654321,
    login: "testuser",
    avatar_url: "https://github.com/avatars/u/987654321",
  },
  repository: {
    id: 456789123,
    name: "testrepo",
    full_name: "testorg/testrepo",
    html_url: "https://github.com/testorg/testrepo",
    owner: {
      id: 123456789,
      login: "testorg",
      avatar_url: "https://github.com/avatars/u/123456789",
    },
  },
};

async function testWebhookEndpoint(endpoint: string, payload: any, eventType: string) {
  try {
    console.log(`\n🧪 Testing ${endpoint} with ${eventType} event...`);

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-GitHub-Event": eventType,
        // Note: In production, you'd need to generate proper HMAC signature
        // For testing, you might want to temporarily disable signature verification
      },
      body: JSON.stringify(payload),
    });

    const responseText = await response.text();

    if (response.ok) {
      console.log(`✅ ${endpoint} responded successfully`);
      console.log(`📄 Response: ${responseText}`);
    } else {
      console.log(`❌ ${endpoint} failed with status ${response.status}`);
      console.log(`📄 Response: ${responseText}`);
    }

    return response.ok;
  } catch (error) {
    console.error(`❌ Error testing ${endpoint}:`, error);
    return false;
  }
}

async function testHealthEndpoint() {
  try {
    console.log(`\n🏥 Testing health endpoint...`);

    const response = await fetch(`${API_BASE_URL}/api/webhooks/health`);
    const data = await response.json();

    if (response.ok) {
      console.log(`✅ Health endpoint is working`);
      console.log(`📄 Response:`, JSON.stringify(data, null, 2));
    } else {
      console.log(`❌ Health endpoint failed with status ${response.status}`);
    }

    return response.ok;
  } catch (error) {
    console.error(`❌ Error testing health endpoint:`, error);
    return false;
  }
}

async function testDevelopmentEndpoints() {
  try {
    console.log(`\n🔧 Testing development endpoints...`);

    // Test PR merged notification
    const prMergedResponse = await fetch(`${API_BASE_URL}/api/webhooks/test/pr-merged`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        username: "testuser", // Replace with actual username from your database
        orgName: "Test Organization",
        prNumber: 123,
        prUrl: "https://github.com/test/repo/pull/123",
      }),
    });

    if (prMergedResponse.ok) {
      console.log(`✅ Test PR merged endpoint working`);
    } else {
      console.log(`❌ Test PR merged endpoint failed: ${prMergedResponse.status}`);
      console.log(`📄 Response: ${await prMergedResponse.text()}`);
    }

    // Test issue assigned notification
    const issueAssignedResponse = await fetch(`${API_BASE_URL}/api/webhooks/test/issue-assigned`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        username: "testuser", // Replace with actual username from your database
        orgName: "Test Organization",
        issueNumber: 456,
        issueUrl: "https://github.com/test/repo/issues/456",
      }),
    });

    if (issueAssignedResponse.ok) {
      console.log(`✅ Test issue assigned endpoint working`);
    } else {
      console.log(`❌ Test issue assigned endpoint failed: ${issueAssignedResponse.status}`);
      console.log(`📄 Response: ${await issueAssignedResponse.text()}`);
    }
  } catch (error) {
    console.error(`❌ Error testing development endpoints:`, error);
  }
}

async function runWebhookTests() {
  console.log(`🚀 Starting webhook integration tests...`);
  console.log(`🌐 API Base URL: ${API_BASE_URL}`);

  let passedTests = 0;
  let totalTests = 0;

  // Test health endpoint
  totalTests++;
  if (await testHealthEndpoint()) {
    passedTests++;
  }

  // Test development endpoints (if in development mode)
  if (process.env.NODE_ENV === "development") {
    console.log(`\n🔧 Running development-only tests...`);
    await testDevelopmentEndpoints();
  }

  // Test webhook endpoints (without signature verification for testing)
  console.log(`\n⚠️  Note: The following tests will fail signature verification in production.`);
  console.log(`   For production testing, you need to generate proper HMAC signatures.`);

  totalTests++;
  if (
    await testWebhookEndpoint(
      "/api/webhooks/github/pullrequest",
      samplePRMergedPayload,
      "pull_request"
    )
  ) {
    passedTests++;
  }

  totalTests++;
  if (
    await testWebhookEndpoint(
      "/api/webhooks/github/pullrequest",
      samplePRClosedPayload,
      "pull_request"
    )
  ) {
    passedTests++;
  }

  totalTests++;
  if (
    await testWebhookEndpoint("/api/webhooks/github/issues", sampleIssueAssignedPayload, "issues")
  ) {
    passedTests++;
  }

  totalTests++;
  if (await testWebhookEndpoint("/api/webhooks/github", samplePRMergedPayload, "pull_request")) {
    passedTests++;
  }

  // Test ping event
  const pingPayload = {
    zen: "Design for failure.",
    hook_id: 123456789,
    repository: samplePRMergedPayload.repository,
  };

  totalTests++;
  if (await testWebhookEndpoint("/api/webhooks/github", pingPayload, "ping")) {
    passedTests++;
  }

  // Summary
  console.log(`\n📊 Test Results:`);
  console.log(`✅ Passed: ${passedTests}/${totalTests} tests`);

  if (passedTests === totalTests) {
    console.log(`🎉 All tests passed! Webhook integration is working correctly.`);
  } else {
    console.log(`⚠️  Some tests failed. Check the logs above for details.`);
    console.log(`💡 Common issues:`);
    console.log(`   - Server not running on ${API_BASE_URL}`);
    console.log(`   - GITHUB_WEBHOOK_SECRET not configured (signature verification)`);
    console.log(`   - Database connection issues`);
    console.log(`   - Test user 'testuser' doesn't exist in database`);
  }

  console.log(`\n📚 Next steps:`);
  console.log(`   1. Set up actual GitHub webhooks using the setup guide`);
  console.log(`   2. Configure GITHUB_WEBHOOK_SECRET environment variable`);
  console.log(`   3. Test with real GitHub events (create PR, assign issue)`);
  console.log(`   4. Monitor webhook delivery in GitHub repository settings`);
}

// Run the tests
runWebhookTests().catch(console.error);
