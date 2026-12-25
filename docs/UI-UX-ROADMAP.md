# ZSKBOT DevHub — UI/UX Delivery Roadmap

Branch: `feature/devhub-platform-foundation`

## Delivery rule
Build two UI groups in parallel where their files and responsibilities are separable. Group 1 Authentication and Group 2 Public homepage are the active parallel workstreams. Keep shared navigation and styling changes coordinated to avoid conflicting writes. A screen is complete only after its Preview URL and screenshots are recorded, mobile and desktop layouts are checked, navigation and interaction states are reviewed, and the user explicitly approves it. Do not mark a group complete on behalf of the user. UI work may continue in the other active group while one group awaits acceptance.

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

## Current status — 2026-12-22
- Parallel workstreams active: Group 1 Authentication + Group 2 Public homepage.
- Group 1: Login, registration, forgot-password, reset-password and verification UI states exist. Latest branch Preview is READY; final screenshots, responsive/interaction review and user acceptance remain pending. Recovery and verification remain UI-only; no email is sent and no password is changed.
- Group 2: Initial public homepage is implemented in the `Landing` component in `src/App.tsx`, with responsive styling in `src/style.css`: hero, platform capability overview, principles, CTA and sign-in navigation. Latest branch Preview is READY; screenshots, responsive/interaction review and user acceptance remain pending.
- Latest verified Preview: `https://zskbot-devhub-review-5qnb6miqn-4rtmjp7z8r-3698.vercel.app` (deployment `dpl_81asbLzBMFa6m9tq3NfDQzVPnhEn`, commit `9f86de33adeb50abbc617ff7984cdeb54b7db75e`).
- Groups 3–9: Initial navigation and module layout shells exist; individual screens still require full design and review.
- New backend feature implementation: blocked until all nine UI/UX groups are approved.
- Production deployment and merge to main: not authorized.


### Group 1 — implementation note (2026-12-21)
- Added forgot-password, reset-password and email-verification preview states to `src/AuthScreen.tsx`.
- Recovery and verification screens are explicitly marked UI PREVIEW; they do not send email or change credentials.
- Reset screen displays a URL `token` query parameter if supplied, but does not validate it.
- Existing login/register API requests remain unchanged. OAuth buttons remain disabled until provider configuration exists.
- Acceptance remains pending: mobile screenshots and interaction evidence are not yet captured; desktop/mobile visual review and user approval are still required.


### Parallel delivery protocol (2026-12-22)
- Keep Group 1 and Group 2 progressing concurrently; do not block homepage work on Authentication acceptance or vice versa.
- Use isolated component/file changes where practical, then integrate and build one shared Preview from the feature branch.
- Track acceptance independently per group. A READY deployment is build evidence only, not visual acceptance.
- Do not start Group 3 until the active parallel groups have reached their agreed review checkpoint, unless the user changes scope.
