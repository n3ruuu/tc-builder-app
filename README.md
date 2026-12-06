# QA Test Case Assistant

A local web app for turning user stories and acceptance criteria into reviewable High-Level Test Cases (HLTCs), expanding them into Detailed Low-Level Test Cases (DLTCs), and exporting the results as an Xray-compatible CSV.

This README is also the product and implementation brief for Kiro. Treat the requirements below as the expected behavior when creating, completing, or changing the application. Preserve existing behavior unless a requirement explicitly calls for correcting it.

## Product goal

Help a QA analyst create useful manual test coverage from requirements, review and edit the cases, and prepare a CSV for import into Xray. The primary AI workflow uses Kiro to prepare JSON that the user pastes into the app. Optional server-backed AI providers may also be configured, but they are not required when using Kiro.

## User workflow

1. **Provide requirements.** Paste a user story, acceptance criteria, and relevant constraints. An example story can be inserted for exploration.
2. **Generate or load HLTCs.** Ask Kiro to generate HLTC JSON, then load it in the app, or load previously prepared test cases from pasted JSON or CSV.
3. **Review HLTCs.** Edit summaries, remove unwanted cases, and add cases manually. Review the coverage before expanding it.
4. **Generate DLTCs.** Expand every remaining HLTC into a detailed script. Process one HLTC per AI request to keep prompts small and limit provider timeouts.
5. **Review and edit DLTCs.** Check and edit metadata, Action, Data, and Expected Result. Each step's Data and Expected Result must align with its Action.
6. **Export.** Download all valid test cases as an Xray CSV and import the file into Xray after reviewing it.

## Functional requirements

### 1. Requirements input and modes

- Provide a **Generate with AI** mode with a multiline field for the story, acceptance criteria, and constraints.
- Provide a **Fill example** action with a realistic story and acceptance criteria.
- Provide a **Start without AI** mode for loading test data prepared outside the app.
- The manual mode accepts pasted JSON, Xray CSV, or a supported pipe-delimited table. It is not a Jira/Xray integration or a file-upload flow.
- Provide an example JSON template action using the current form's metadata where available.
- Show whether the built-in server AI is connected. If it is unavailable, explain that the user can configure an approved provider or use manual mode.
- Show clear validation and error messages for missing story text, unsupported pasted data, and AI/provider failures.
- Kiro's copy/paste workflow must work without configuring a server-backed AI provider.

### Using Kiro AI (primary workflow)

Kiro is used as a separate assistant; it is not directly connected to the app's `/api/generate` endpoint. No server-backed AI provider or API key is needed for this workflow.

1. Open the project in Kiro and provide the relevant user story, acceptance criteria, and constraints in the Kiro chat.
2. Ask Kiro to create HLTCs using the requirements in this README and return **only valid JSON**. Use the exact Xray field names and this shape:

   ```json
   {
     "testCases": [
       {
         "Issue ID": "1",
         "Test Repository Path": "01 ENTICA",
         "Summary": "BPM_Validate if internal user <action>",
         "Description": "Describe the scenario being verified.",
         "Priority": "Medium",
         "Component": "BPM, User Driven Workflow",
         "Assignee": "",
         "Affects Version": "2026-2",
         "Test Type": "Manual",
         "Test Phase": "UAT",
         "Test Browser": "Chrome",
         "Test Case Type": "Functional Test",
         "Action": [],
         "Data": "",
         "Expected Result": ""
       }
     ]
   }
   ```

   Request 8–12 relevant HLTCs, the correct `BPM_` or `CP_` summary prefix, and no invented behavior. If both internal and external users need coverage, ask for separate cases for each.
3. Copy Kiro's JSON. In the app, choose **Start without AI**, paste the JSON into **Paste XRAY JSON or CSV**, and select **Load test cases**.
4. Review, edit, add, or delete the HLTCs in the app.
5. To prepare detailed scripts with Kiro, ask it to expand each reviewed HLTC into one DLTC at a time. Require the exact Xray fields, preserve the Issue ID and metadata, return 4–8 Action steps, and provide `Data` and `Expected Result` arrays with one entry per Action.
6. Paste the resulting DLTC JSON into the app and load it. Review the scripts and export the Xray CSV.

Keep confidential or restricted information out of Kiro or any other external AI service unless company policy allows it.

### 2. HLTC generation

- Generate **8 to 12** meaningful high-level test cases from the supplied story and criteria.
- Cover relevant positive, negative, boundary, permission, security, and workflow scenarios without inventing features that are not in the requirements.
- Use these exact summary formats:
  - Internal user: `BPM_Validate if internal user <action>`
  - Client or external user: `CP_Validate if external user <action>`
- If both user types need separate coverage, create separate cases using the appropriate exact format for each.
- Give each HLTC a concise Summary and a Description explaining the behavior or scenario being verified.
- HLTCs are objectives, not scripts: Action is empty, and Data and Expected Result are empty.
- Assign sequential Issue IDs in generated output. Keep the project defaults listed under [Xray fields and defaults](#xray-fields-and-defaults).
- Require the AI response to be JSON. The app should parse the supported response formats described below and report an actionable error if it cannot read the response.

### 3. HLTC review and management

- Display all loaded or generated cases in a review list. Do not require checkbox selection; DLTC generation applies to every case in the list.
- Allow the user to edit each Summary before generating scripts.
- Allow the user to remove a case and add a blank/manual case.
- Renumber Issue IDs after deletion so they are sequential.
- Provide **Clear all** to remove the current test cases and return to the HLTC stage.
- Show the number of cases and distinct Issue IDs.
- Preserve edits when moving between stages and when reloading the page.

### 4. DLTC generation and review

- Generate one DLTC for each remaining HLTC, in order, sending one HLTC per provider request.
- Show progress while generating, including which script is being processed.
- Preserve each HLTC's Issue ID and Xray metadata.
- Keep the DLTC Summary and Description aligned with their source HLTC.
- Generate 4 to 8 ordered manual Action steps per DLTC.
- Generate one Data value and one Expected Result for every Action step. Use an empty Data value when a step needs no test data.
- Do not add product behavior that is not supported by the source HLTC or user story.
- Report provider errors, unparsable responses, or missing generated cases and identify the affected HLTC. Do not silently treat a failed generation as successful.
- Allow the user to expand/collapse scripts and edit their metadata and step content.
- In the editor, use one Action, Data, and Expected Result line per step. Keep step data and expected results aligned to their Action line when edited or exported.
- After successful DLTC generation, open the generated scripts for review and make CSV export available.

### 5. Manual data import and parsing

Accept these input shapes:

- JSON array of case objects.
- JSON object with a `testCases` array or a `rows` array.
- Xray CSV with the 15 headers below. Preserve quoted fields, commas, quotes, and embedded line breaks.
- A pipe table with a `Summary` or `Title` column; recognize optional step, expected result, precondition, and priority columns when present.
- JSON may use the exact Xray header names or the app's normalized field names (for example `Summary` or `summary`, `Action` or `steps`).
- Ignore surrounding Markdown JSON code fences and tolerate a trailing comma when safely parseable.
- For CSV exports where one test case has multiple step rows, use the row with the Summary to begin a case and attach subsequent Action rows to that case.
- If pasted input is empty, malformed, or has no usable cases, leave the current data intact and show an understandable error.

### 6. Xray CSV export

- Export every valid case in the current list; there is no checkbox-based selection.
- Export exactly these columns in this order:

  1. Issue ID
  2. Test Repository Path
  3. Summary
  4. Description
  5. Priority
  6. Component
  7. Assignee
  8. Affects Version
  9. Test Type
  10. Test Phase
  11. Test Browser
  12. Test Case Type
  13. Action
  14. Data
  15. Expected Result

- Write one CSV row per Action step. Write the test case's metadata only on the first step row; leave those metadata cells blank on continuation rows.
- If a case has no Action steps, still write one row so its metadata and summary are not lost.
- Align each Action with the Data and Expected Result at the same step index. Use the case-level Data or Expected Result in the first or last row, respectively, only when no aligned step value is available.
- Quote CSV fields and escape quotes correctly. Support commas, quotes, CR/LF, and Unicode. Include a UTF-8 byte-order mark if needed for spreadsheet compatibility.
- Use a descriptive filename such as `xray-test-cases.csv`.
- Show a clear message if there is nothing valid to export.
- **Known completion gap:** the current code contains a CSV serializer and download handler, but the UI does not currently render a button that calls the download handler. Kiro must expose and verify the download action after DLTC review. Do not show misleading instructions about selecting or ticking cases.

## Xray fields and defaults

Every case uses the following fields:

| Xray field | Default / expected value |
| --- | --- |
| Issue ID | Sequential string, starting at `1` |
| Test Repository Path | `01 ENTICA` |
| Summary | Required high-level objective |
| Description | Scenario or behavior being verified |
| Priority | `Medium`; allowed values: `High`, `Medium`, `Low` |
| Component | `BPM, User Driven Workflow` |
| Assignee | Empty |
| Affects Version | `2026-2` |
| Test Type | `Manual`; editor may also allow `Automated` |
| Test Phase | `UAT` |
| Test Browser | `Chrome` |
| Test Case Type | `Functional Test` |
| Action | Empty for HLTC; ordered steps for DLTC |
| Data | Empty for HLTC; values aligned with DLTC steps |
| Expected Result | Empty for HLTC; results aligned with DLTC steps |

JSON examples should use the exact Xray field names:

```json
{
  "testCases": [
    {
      "Issue ID": "1",
      "Test Repository Path": "01 ENTICA",
      "Summary": "BPM_Validate if internal user resets password via email",
      "Description": "Verify the internal user's password reset workflow.",
      "Priority": "Medium",
      "Component": "BPM, User Driven Workflow",
      "Assignee": "",
      "Affects Version": "2026-2",
      "Test Type": "Manual",
      "Test Phase": "UAT",
      "Test Browser": "Chrome",
      "Test Case Type": "Functional Test",
      "Action": [
        "Open the Forgot Password page",
        "Enter a registered internal-user email"
      ],
      "Data": ["", "internal.user@example.com"],
      "Expected Result": [
        "The Forgot Password page opens",
        "A password reset link is sent"
      ]
    }
  ]
}
```

## AI provider requirements

The browser sends prompts to the local Express endpoint `POST /api/generate`; provider credentials stay on the server and must never be embedded in client-side code.

Optional server-backed providers:

- **Anthropic** (`AI_PROVIDER=anthropic`): Claude Messages API; requires `ANTHROPIC_API_KEY`; default model `claude-sonnet-4-5`.
- **OpenAI-compatible** (`AI_PROVIDER=openai`): `/chat/completions` endpoint; requires `AI_BASE_URL`, `AI_API_KEY`, and `AI_MODEL`. This includes compatible hosted or locally served endpoints.

These providers are optional and are separate from Kiro. If using Kiro's copy/paste workflow, configure no provider and use **Start without AI**.

Server requirements:

- `GET /api/health` reports whether AI is ready and which provider is selected. It must not reveal secrets.
- `POST /api/generate` accepts a prompt and returns generated text as JSON.
- Reject missing prompts and unconfigured providers with a useful HTTP error.
- Handle provider failures explicitly and return a useful error without exposing API keys.
- Limit request-body and prompt size; the current server uses a 200 KB JSON body limit and a 20,000-character prompt limit.
- Configure the selected provider in `.env`, based on `.env.example`. Never commit `.env` or real credentials.

Example `.env` settings for optional server-backed providers:

```text
# Anthropic
AI_PROVIDER=anthropic
ANTHROPIC_API_KEY=replace-with-your-key
ANTHROPIC_MODEL=claude-sonnet-4-5

# Or an OpenAI-compatible provider
AI_PROVIDER=openai
AI_BASE_URL=https://your-approved-provider.example/v1
AI_API_KEY=replace-with-your-key
AI_MODEL=your-model-name
```

Only configure and use providers approved for the data being processed. Do not paste confidential or restricted content into an external AI service unless company policy permits it.

## User interface and persistence

- Use a clear, responsive workspace layout that works at mobile and desktop widths.
- Present the main flow in order: source requirements, review cases, then review/export scripts.
- Provide light and dark themes. Initially follow the operating-system theme unless the user has chosen a theme; persist the user's theme choice.
- Persist the current story/form and test cases in browser `localStorage` so a refresh does not discard work. Handle unavailable or invalid local storage without crashing.
- Do not persist provider secrets in browser storage.
- Provide loading states and disable conflicting generation actions while requests are in progress.
- Keep controls keyboard-accessible and provide labels/accessible names for interactive controls.
- Make the privacy boundary clear: the app does not connect directly to Jira or Xray; CSV import/export is file-based.

## Technical baseline

- Frontend: React 19, Vite, Tailwind CSS 4.
- Backend: Node.js and Express 5, using native `fetch` for provider requests.
- JavaScript ES modules.
- `src/App.jsx` contains the main UI and workflow.
- `src/lib.js` contains prompts, response parsing/normalization, JSON examples, and CSV serialization.
- `server/index.js` serves the API and production frontend.
- `vite.config.js` proxies `/api` requests to `http://localhost:3001` during development.
- Keep changes focused, reuse existing helpers, and do not add dependencies unless required.

## Setup and commands

Requirements: Node.js 20+. Kiro users can use the manual JSON workflow without configuring a server-backed AI provider.

Install dependencies and run the development app in two terminals:

```bash
npm install
npm run dev:server
npm run dev
```

Open the Vite URL printed in the terminal. The Vite server proxies API requests to the Express server on port 3001.

Build and run the production server:

```bash
npm run build
npm start
```

The production server listens on `http://localhost:3001` by default. Change `PORT` in `.env` to use another port.

## Acceptance checklist for Kiro

- [ ] A user can enter a story and acceptance criteria, insert the example, and generate 8–12 HLTCs when an AI provider is configured.
- [ ] HLTC summaries use the correct internal/external prefixes, and generated cases do not invent unsupported behavior.
- [ ] A user can load supported JSON, CSV, or pipe-table data without AI.
- [ ] A user can edit summaries, add and delete cases, and see sequential Issue IDs after deletion.
- [ ] DLTC generation processes every remaining HLTC one at a time, shows progress, preserves metadata, and creates 4–8 aligned steps per case.
- [ ] Generation and parsing failures are visible and do not silently discard existing cases.
- [ ] A user can edit metadata and DLTC steps, with Data and Expected Result aligned to Action.
- [ ] A visible download control exports all cases in the exact 15-column Xray order, with one row per action and correct CSV escaping.
- [ ] Story and test-case work survives a page refresh; theme preference is retained.
- [ ] AI credentials remain server-side, provider errors are handled safely, and no direct Jira/Xray integration is implied.
- [ ] `npm run build` succeeds.

## Explicit non-goals

- No direct Jira or Xray API connection, authentication, synchronization, or issue creation.
- No automatic execution of test cases or browser automation.
- No server-side database, multi-user account system, or cloud storage.
- No guarantee that AI-generated cases are correct; a QA analyst must review them before import.
- No requirement to upload files in the current manual workflow; users paste JSON/CSV into the app.
