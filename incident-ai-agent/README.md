## Agentic SDN Incident Triage Console

Interactive blueprint for building an autonomous troubleshooting fabric around SDN controllers and data center nodes. The UI simulates the full lifecycle:

- Ingest incidents and notes coming from ticketing systems.
- Load playbook steps from Excel workbooks.
- Execute an LLM-guided workflow that reasons over command output.
- Produce a final verdict + remediation bundle ready to sync back into your incident manager.

The architectural guidance leans on Azure services (Event Grid, Logic Apps, Durable Functions, Cosmos DB, Azure OpenAI) working alongside MCP-governed connectors for command execution.

## Running Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Excel Playbook Template

The uploader accepts `.xlsx` files with the following headers (case-insensitive):

| Column         | Description                                                          | Required |
| -------------- | -------------------------------------------------------------------- | -------- |
| `Id`           | Unique identifier for the step. Auto-generated if omitted.           | No       |
| `Category`     | Logical grouping such as `Telemetry` or `Controller Sync`.           | No       |
| `Symptom`      | Regex pattern used to match incidents (title, description, metadata).| Yes      |
| `Command`      | Command to execute through MCP connector. Supports `{{node}}`, `{{controller}}`, `{{incidentId}}` templates. | Yes |
| `Success Cue`  | Regex evaluated against command output to follow the success branch. | Yes      |
| `Failure Cue`  | Regex for failure branch.                                            | No       |
| `OnSuccess`    | Next step id after a success cue.                                    | No       |
| `OnFailure`    | Next step id after a failure cue.                                    | No       |
| `AutomationHint` | Notes about whether the step can be automated.                    | No       |
| `Notes`        | Freeform annotations.                                                | No       |

Any unrecognised columns are ignored, so you can keep existing artifacts without edits.

## Simulated Workflow

When you press **Execute playbook**:

1. The agent finds the step whose `Symptom` pattern matches the incident context.
2. Commands are rendered with incident-specific values (`{{node}}`, etc.).
3. Output is simulated with deterministic heuristics so you can iterate offline.
4. The agent follows `OnSuccess` / `OnFailure` branches until it reaches a terminal verdict.
5. The UI renders the full log, rationale, and remediation bundle that should be pushed back to your ticketing system.

Extend `src/lib/agent.ts` to swap in real MCP command execution and analytics hooks.

## Production Hardening Ideas

- Persist playbooks in Cosmos DB with vector embeddings for semantic retrieval.
- Use Azure Durable Functions to orchestrate looped reasoning with GPT-4o.
- Run the command execution surface inside Azure Container Apps with workload identities.
- Govern high-risk actions using MCP policies plus Azure Policy.
- Ship transcripts and verdicts into Azure Data Explorer for monitoring and fine-tuning.

## Deploying

```
npm run build
vercel deploy --prod --yes --token $VERCEL_TOKEN --name agentic-55219888
```

Wait a few seconds after deploy, then verify:

```
curl https://agentic-55219888.vercel.app
```

Repeat verification up to three times if DNS hasn’t propagated yet.
