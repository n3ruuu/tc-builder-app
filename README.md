# Xray Cloud – Get Test Steps API

## Prerequisites

- Jira Cloud account on `*.atlassian.net`
- Xray Cloud installed
- Xray API Key (`client_id` + `client_secret`) from **Jira → Xray → Settings → API Keys**

---

## Step 1 — Authenticate

**Method:** `POST`

```
https://us.xray.cloud.getxray.app/api/v2/authenticate
```

**Body → raw → JSON:**

```json
{
  "client_id": "YOUR_CLIENT_ID",
  "client_secret": "YOUR_CLIENT_SECRET"
}
```

**Response:** A plain JWT string — copy it without the surrounding quotes.

---

## Step 2 — Get Test Steps

**Method:** `POST`

```
https://us.xray.cloud.getxray.app/api/v2/graphql
```

**Authorization:** `Bearer Token` → paste token from Step 1

**Headers:**
| Key | Value |
|-----|-------|
| `Content-Type` | `application/json` |

**Body → raw → JSON:**

```json
{
  "query": "{ getTest(issueId: \"XSP-59\") { steps { id action data result } } }"
}
```

**Response:**

```json
{
  "data": {
    "getTest": {
      "steps": [
        {
          "id": "79d5e498-249f-4696-83df-4a06787ab0e2",
          "action": "sdasd",
          "data": "adsdsa",
          "result": "sdaasds"
        }
      ]
    }
  }
}
```

---

## Notes

- Xray Cloud uses **GraphQL only** — the REST steps endpoint is Server/DC only.
- Empty `steps: []` means no steps are defined on that test issue yet.
- Use the `us.` region URL if the default endpoint returns 503.
- Re-authenticate if you get an `Invalid JWT` error.

* light mode
