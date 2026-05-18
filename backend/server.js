require('dotenv').config()
const express = require('express')
const cors = require('cors')
const axios = require('axios')

const app = express()
const PORT = process.env.PORT || 4000

app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }))
app.use(express.json())

// ─── Jira Auth Header ─────────────────────────────────────────────────────────
const jiraAuth = () => ({
  Authorization: `Basic ${Buffer.from(
    `${process.env.JIRA_EMAIL}:${process.env.JIRA_API_TOKEN}`
  ).toString('base64')}`,
  'Content-Type': 'application/json',
  Accept: 'application/json',
})

const JIRA = process.env.JIRA_BASE_URL
const XRAY = process.env.XRAY_BASE_URL || 'https://xray.cloud.getxray.app'

// ─── Xray Token Cache ─────────────────────────────────────────────────────────
let xrayToken = null
let xrayTokenExpiry = 0

async function getXrayToken() {
  if (xrayToken && Date.now() < xrayTokenExpiry) return xrayToken
  const res = await axios.post(`${XRAY}/api/v2/authenticate`, {
    client_id: process.env.XRAY_CLIENT_ID,
    client_secret: process.env.XRAY_CLIENT_SECRET,
  })
  xrayToken = res.data
  xrayTokenExpiry = Date.now() + 55 * 60 * 1000 // 55 min
  return xrayToken
}

const sendXrayGraphQL = async (token, query) => {
  const response = await axios.post(
    `${XRAY}/api/v2/graphql`,
    { query },
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    }
  )

  if (response.data?.errors?.length) {
    const message = response.data.errors
      .map((error) => error.message || 'GraphQL error')
      .join('; ')
    const error = new Error(message)
    error.response = { status: 500, data: { message } }
    throw error
  }

  return response.data.data
}

const addXrayTestStepGraphQL = async (issueId, step, token) => {
  const query = `mutation { addTestStep(issueId: "${issueId}", step: { action: ${JSON.stringify(
    step.action || ''
  )}, data: ${JSON.stringify(step.data || '')}, result: ${JSON.stringify(
    step.expectedResult || ''
  )} }) { id action data result } }`

  return sendXrayGraphQL(token, query)
}

// ─── Health ───────────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => res.json({ status: 'ok' }))

// ─── Config Validation ────────────────────────────────────────────────────────
app.get('/api/config/validate', async (req, res) => {
  const issues = []
  if (!process.env.JIRA_BASE_URL) issues.push('JIRA_BASE_URL missing')
  if (!process.env.JIRA_EMAIL) issues.push('JIRA_EMAIL missing')
  if (!process.env.JIRA_API_TOKEN) issues.push('JIRA_API_TOKEN missing')
  if (!process.env.XRAY_CLIENT_ID) issues.push('XRAY_CLIENT_ID missing')
  if (!process.env.XRAY_CLIENT_SECRET) issues.push('XRAY_CLIENT_SECRET missing')

  if (issues.length > 0) return res.status(400).json({ valid: false, issues })

  try {
    await axios.get(`${JIRA}/rest/api/3/myself`, { headers: jiraAuth() })
    await getXrayToken()
    res.json({ valid: true })
  } catch (err) {
    res.status(400).json({
      valid: false,
      issues: [err.response?.data?.message || err.message],
    })
  }
})

// ─── Jira: Get Projects ───────────────────────────────────────────────────────
app.get('/api/jira/projects', async (req, res) => {
  try {
    const response = await axios.get(
      `${JIRA}/rest/api/3/project/search?maxResults=50`,
      { headers: jiraAuth() }
    )
    const projects = response.data.values.map((p) => ({
      id: p.id,
      key: p.key,
      name: p.name,
      avatarUrl: p.avatarUrls?.['48x48'],
    }))
    res.json(projects)
  } catch (err) {
    res.status(err.response?.status || 500).json({
      error: err.response?.data?.message || err.message,
    })
  }
})

// ─── Jira: Search Issues ──────────────────────────────────────────────────────
app.get('/api/jira/issues', async (req, res) => {
  const { project, query } = req.query
  if (!project) return res.status(400).json({ error: 'project key required' })

  const jql = query
    ? `project = ${project} AND text ~ "${query}" ORDER BY updated DESC`
    : `project = ${project} ORDER BY updated DESC`

  try {
    const response = await axios.get(
      `${JIRA}/rest/api/3/search?jql=${encodeURIComponent(jql)}&maxResults=30&fields=summary,status,issuetype,priority`,
      { headers: jiraAuth() }
    )
    const issues = response.data.issues.map((i) => ({
      id: i.id,
      key: i.key,
      summary: i.fields.summary,
      status: i.fields.status?.name,
      type: i.fields.issuetype?.name,
      priority: i.fields.priority?.name,
    }))
    res.json(issues)
  } catch (err) {
    res.status(err.response?.status || 500).json({
      error: err.response?.data?.message || err.message,
    })
  }
})

// ─── Jira: Get Issue Types ────────────────────────────────────────────────────
app.get('/api/jira/issuetypes/:projectKey', async (req, res) => {
  const { projectKey } = req.params
  try {
    const response = await axios.get(
      `${JIRA}/rest/api/3/project/${projectKey}`,
      { headers: jiraAuth() }
    )
    const types = (response.data.issueTypes || []).map((t) => ({
      id: t.id,
      name: t.name,
      subtask: t.subtask,
    }))
    res.json(types)
  } catch (err) {
    res.status(err.response?.status || 500).json({
      error: err.response?.data?.message || err.message,
    })
  }
})

// ─── Xray: Create Test ────────────────────────────────────────────────────────
const buildJiraDescription = (text) => {
  const lines = text.split(/\r?\n/)
  const content = []
  let bulletItems = []

  const flushBulletItems = () => {
    if (bulletItems.length > 0) {
      content.push({
        type: 'bulletList',
        content: bulletItems,
      })
      bulletItems = []
    }
  }

  for (const line of lines) {
    if (line.startsWith('- ')) {
      bulletItems.push({
        type: 'listItem',
        content: [
          {
            type: 'paragraph',
            content: [{ type: 'text', text: line.slice(2) }],
          },
        ],
      })
      continue
    }

    flushBulletItems()
    content.push({
      type: 'paragraph',
      content: line ? [{ type: 'text', text: line }] : [],
    })
  }

  flushBulletItems()

  return {
    type: 'doc',
    version: 1,
    content,
  }
}

app.post('/api/xray/tests', async (req, res) => {
  const { projectKey, summary, description, testType, steps, labels } = req.body

  if (!projectKey || !summary) {
    return res.status(400).json({ error: 'projectKey and summary required' })
  }

  try {
    const token = await getXrayToken()

    // Build test definition based on type
    const testDefinition = {
      summary,
      project: { key: projectKey },
      issuetype: { name: 'Test' },
      labels: labels || [],
    }

    if (description) {
      testDefinition.description = buildJiraDescription(description)
    }

    // Create the Jira issue first (Xray tests are Jira issues)
    const jiraRes = await axios.post(
      `${JIRA}/rest/api/3/issue`,
      { fields: testDefinition },
      { headers: jiraAuth() }
    )

    const testIssueKey = jiraRes.data.key
    const testIssueId = jiraRes.data.id

    if (steps && steps.length > 0) {
      const stepPromises = steps.map((step) =>
        addXrayTestStepGraphQL(testIssueId, step, token)
      )
      await Promise.all(stepPromises)
    }

    res.json({
      success: true,
      issueKey: testIssueKey,
      issueUrl: `${JIRA}/browse/${testIssueKey}`,
    })
  } catch (err) {
    console.error('Xray create error:', err.response?.data || err.message)
    res.status(err.response?.status || 500).json({
      error:
        err.response?.data?.error || err.response?.data?.message || err.message,
    })
  }
})

// ─── Xray: Normalize Test Item ──────────────────────────────────────────────
const normalizeXrayTest = (test) => {
  const jiraKey = test.jira?.key || test.key || ''
  const jiraSummary = test.jira?.summary || test.summary || ''
  const status =
    test.status?.name ||
    test.jira?.fields?.status?.name ||
    test.jira?.status?.name ||
    ''
  const steps = test.steps || test.jira?.steps || []

  return {
    id: test.id || test.jira?.id || jiraKey,
    key: jiraKey,
    summary: jiraSummary,
    status,
    testType: test.testType || 'Manual',
    steps,
    jira: {
      key: jiraKey,
      summary: jiraSummary,
      status,
    },
  }
}

const normalizeJiraTest = (issue) => ({
  id: issue.id,
  key: issue.key,
  summary: issue.fields.summary || '',
  status: issue.fields.status?.name || '',
  testType: 'Manual',
  steps: [],
  jira: {
    key: issue.key,
    summary: issue.fields.summary || '',
    status: issue.fields.status?.name || '',
  },
})

const normalizeXrayTestDetail = (test) => {
  const jiraKey = test.jira?.key || test.key || test.issueKey || ''
  const jiraSummary =
    test.jira?.summary || test.summary || test.issue?.fields?.summary || ''
  const status =
    test.status?.name ||
    test.jira?.fields?.status?.name ||
    test.jira?.status?.name ||
    test.issue?.fields?.status?.name ||
    ''
  const steps = Array.isArray(test.steps)
    ? test.steps.map((step) => ({
        action: step.action || step.description || '',
        data: step.data || step.testData || '',
        expectedResult: step.expectedResult || step.result || '',
      }))
    : Array.isArray(test.jira?.steps)
      ? test.jira.steps.map((step) => ({
          action: step.action || step.description || '',
          data: step.data || step.testData || '',
          expectedResult: step.expectedResult || step.result || '',
        }))
      : []

  return {
    id: test.id || test.jira?.id || jiraKey,
    key: jiraKey,
    summary: jiraSummary,
    status,
    testType: test.testType || 'Manual',
    steps,
    jira: {
      key: jiraKey,
      summary: jiraSummary,
      status,
    },
  }
}

const fetchJiraTestDetail = async (testKey) => {
  const response = await axios.get(
    `${JIRA}/rest/api/3/issue/${encodeURIComponent(testKey)}?fields=summary,status`,
    { headers: jiraAuth() }
  )
  return {
    id: response.data.id,
    key: response.data.key,
    summary: response.data.fields.summary || '',
    status: response.data.fields.status?.name || '',
    testType: 'Manual',
    steps: [],
    jira: {
      key: response.data.key,
      summary: response.data.fields.summary || '',
      status: response.data.fields.status?.name || '',
    },
  }
}

const fetchJiraIssueId = async (issueKey) => {
  const response = await axios.get(
    `${JIRA}/rest/api/3/issue/${encodeURIComponent(issueKey)}?fields=id`,
    { headers: jiraAuth() }
  )
  return response.data.id
}

const fetchXrayTestStepsGraphQL = async (testKey) => {
  const token = await getXrayToken()
  const issueId = await fetchJiraIssueId(testKey)
  const response = await axios.post(
    `${XRAY}/api/v2/graphql`,
    {
      query: `{ getTest(issueId: \"${issueId}\") { steps { id action data result } } }`,
    },
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    }
  )

  const testData = response.data?.data?.getTest
  const steps = Array.isArray(testData?.steps)
    ? testData.steps.map((step) => ({
        action: step.action || step.description || '',
        data: step.data || step.testData || '',
        expectedResult: step.result || step.expectedResult || '',
      }))
    : []

  return {
    id: testKey,
    key: testKey,
    summary: '',
    status: '',
    testType: 'Manual',
    steps,
    jira: {
      key: testKey,
      summary: '',
      status: '',
    },
  }
}

const fetchJiraTestIssues = async (project, limit = 20) => {
  const response = await axios.get(
    `${JIRA}/rest/api/3/search/jql?jql=${encodeURIComponent(`project = ${project} AND issuetype = Test ORDER BY created DESC`)}&maxResults=${limit}&fields=summary,status,issuetype,priority,labels`,
    { headers: jiraAuth() }
  )
  return (response.data.issues || []).map(normalizeJiraTest)
}

// ─── Xray: Get Test Detail ───────────────────────────────────────────────────
app.get('/api/xray/tests/:key', async (req, res) => {
  const { key } = req.params
  if (!key) return res.status(400).json({ error: 'test key required' })

  try {
    const graphQLDetail = await fetchXrayTestStepsGraphQL(key)
    return res.json(graphQLDetail)
  } catch (xrayError) {
    const fallbackStatuses = [400, 401, 403, 404, 503, 502, 500]
    if (fallbackStatuses.includes(xrayError.response?.status)) {
      try {
        const jiraDetail = await fetchJiraTestDetail(key)
        return res.json(jiraDetail)
      } catch (jiraError) {
        return res.status(jiraError.response?.status || 500).json({
          error: jiraError.response?.data?.error || jiraError.message,
        })
      }
    }

    return res.status(xrayError.response?.status || 500).json({
      error: xrayError.response?.data?.error || xrayError.message,
    })
  }
})

// ─── Xray: Get Tests for Project ──────────────────────────────────────────────
app.get('/api/xray/tests', async (req, res) => {
  const { project, limit = 20 } = req.query
  if (!project) return res.status(400).json({ error: 'project required' })

  const fetchFromXray = async () => {
    const token = await getXrayToken()
    const response = await axios.get(
      `${XRAY}/api/v2/tests?jql=${encodeURIComponent(`project = ${project} AND issuetype = Test ORDER BY created DESC`)}&limit=${limit}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    )

    const rawData = response.data
    const tests = Array.isArray(rawData)
      ? rawData
      : rawData.tests || rawData.results || rawData.items || []

    return tests.map(normalizeXrayTest)
  }

  try {
    const tests = await fetchFromXray()
    return res.json(tests)
  } catch (xrayError) {
    const fallbackStatuses = [400, 401, 403, 404, 503, 502, 500]
    if (fallbackStatuses.includes(xrayError.response?.status)) {
      try {
        const jiraTests = await fetchJiraTestIssues(project, limit)
        return res.json(jiraTests)
      } catch (jiraError) {
        return res.status(jiraError.response?.status || 500).json({
          error: jiraError.response?.data?.error || jiraError.message,
        })
      }
    }

    return res.status(xrayError.response?.status || 500).json({
      error: xrayError.response?.data?.error || xrayError.message,
    })
  }
})

// ─── Xray: Link Test to Issue ─────────────────────────────────────────────────
app.post('/api/xray/link', async (req, res) => {
  const { testKey, issueKey } = req.body
  if (!testKey || !issueKey)
    return res.status(400).json({ error: 'testKey and issueKey required' })

  try {
    await axios.post(
      `${JIRA}/rest/api/3/issueLink`,
      {
        type: { name: 'Test' },
        inwardIssue: { key: testKey },
        outwardIssue: { key: issueKey },
      },
      { headers: jiraAuth() }
    )
    res.json({ success: true })
  } catch (err) {
    res.status(err.response?.status || 500).json({
      error: err.response?.data?.message || err.message,
    })
  }
})

// ─── Start Server ─────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 Test Case Builder API running on http://localhost:${PORT}`)
  console.log(`   JIRA: ${JIRA || '⚠️  not configured'}`)
  console.log(`   XRAY: ${XRAY}`)
})
