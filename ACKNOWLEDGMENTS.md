# Acknowledgments

## Original Foundation: CoPaw

Clerk is built upon the open-source **CoPaw** project, created by the
[AgentScope team](https://github.com/agentscope-ai) at Alibaba Group and the
broader open-source community. CoPaw provided the foundational architecture
for a personal AI assistant — including the agent runtime, multi-channel
support (DingTalk, Feishu, QQ, Discord), built-in skill framework, and
the FastAPI/React console UI.

Original repository: https://github.com/agentscope-ai/CoPaw  
Original license: Apache License 2.0  
Original contributors: https://github.com/agentscope-ai/CoPaw/graphs/contributors

We are grateful for their work and acknowledge them as the creators of the
foundation upon which Clerk is built.

---

## What Clerk Adds

Clerk is a transformative derivative work. The following capabilities are
**original contributions** by Kato Geoffrey Muwanguzi / Synthilogic Enterprise
and do not exist in upstream CoPaw:

| Feature | Description |
|---|---|
| **Clerk Desktop App** | Electron-based desktop packaging with Windows installer, auto-start, and offline capability |
| **Google Workspace OAuth** | Full OAuth 2.0 PKCE flow for Gmail, Calendar, Sheets, Docs, Drive, and Contacts — integrated directly in the UI |
| **MCP Auth Architecture** | `/mcp-auth` router with stateful PKCE code verifier, token persistence, and userinfo resolution |
| **Africa Payments MCP** | MCP server for African payment providers (MTN Mobile Money, etc.) |
| **Professional Writing Skill** | Structured writing skill for executive documents, proposals, and business emails |
| **Clerk Branding & UI** | Rebranded console, custom logo, and Synthilogic product identity |
| **Windows Dev Workflow** | `dev-start.ps1` powershell launcher for zero-rebuild iteration |

---

## Contact

**Author:** Kato Geoffrey Muwanguzi  
**Enterprise:** Synthilogic Enterprise  
**GitHub:** https://github.com/geoffkats  
**Support:** katogeoffreyg@gmail.com
