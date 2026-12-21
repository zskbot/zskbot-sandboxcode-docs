# ZSKBOT DevHub — UI/UX Delivery Roadmap

Branch: `feature/devhub-platform-foundation`

## Delivery rule
Complete and review all UI/UX screens before implementing new business workflows, API integrations, or backend modules. A screen is complete only after its Preview URL and screenshots are recorded, mobile and desktop layouts are checked, navigation and interaction states are reviewed, and the user explicitly approves it. Do not mark a group complete on behalf of the user.

## Groups and screen inventory

### Group 1 — Authentication
- [ ] Login
- [ ] Registration
- [x] Forgot password — UI preview only; API not connected
- [x] Reset password — UI preview only; token/API validation not connected
- [x] Verification preview, basic validation and auth error state — email delivery/API not connected

### Group 2 — Public homepage
- [ ] Homepage
- [ ] Product introduction
- [ ] Feature overview
- [ ] Contact and navigation

### Group 3 — Dashboard and navigation
- [ ] Dashboard overview
- [ ] Sidebar and mobile navigation
- [ ] Notifications
- [ ] Personal profile
- [ ] Account settings

### Group 4 — Workspace and repositories
- [ ] Workspace list
- [ ] Workspace detail
- [ ] Repository list
- [ ] Repository detail
- [ ] Members and permissions

### Group 5 — Code Workspace
- [ ] Code editor
- [ ] File explorer
- [ ] Search and command palette
- [ ] Git changes
- [ ] Code review

### Group 6 — Terminal and Runtime
- [ ] Terminal
- [ ] Runtime status
- [ ] Process manager
- [ ] Environment variables
- [ ] Package manager

### Group 7 — AI Workspace
- [ ] AI chat workspace
- [ ] Model selector
- [ ] Tool execution
- [ ] Conversation history
- [ ] Agent settings

### Group 8 — CI/CD and project delivery
- [ ] Pipelines
- [ ] Pipeline detail
- [ ] Merge requests
- [ ] Issues
- [ ] Activity and audit log

### Group 9 — Security, docs and final polish
- [ ] Code security
- [ ] Documentation
- [ ] Admin settings
- [ ] Access control
- [ ] Mobile responsive and UI polish

## Acceptance record template
For every group, add:
- Preview URL:
- Screenshot(s):
- Mobile check:
- Desktop check:
- Navigation / interaction check:
- Issues remaining:
- User approval: Pending

## Current status — 2026-12-21
- Group 1: Existing auth UI and Preview exist; final user acceptance is pending.
- Group 2: Initial public homepage exists; Preview build and visual acceptance are pending.
- Groups 3–9: Initial navigation and module layout shells are being prepared; individual screens still require full design and review.
- New backend feature implementation: blocked until all nine UI/UX groups are approved.
- Production deployment and merge to main: not authorized.


### Group 1 — implementation note (2026-12-21)
- Added forgot-password, reset-password and email-verification preview states to `src/AuthScreen.tsx`.
- Recovery and verification screens are explicitly marked UI PREVIEW; they do not send email or change credentials.
- Reset screen displays a URL `token` query parameter if supplied, but does not validate it.
- Existing login/register API requests remain unchanged. OAuth buttons remain disabled until provider configuration exists.
- Acceptance remains pending: mobile screenshots and interaction evidence are not yet captured; desktop/mobile visual review and user approval are still required.
