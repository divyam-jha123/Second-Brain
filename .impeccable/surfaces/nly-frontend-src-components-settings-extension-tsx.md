---
version: 1
slug: "nly-frontend-src-components-settings-extension-tsx"
primary_target: "brainly-frontend/src/components/settings/extension.tsx"
related_targets: []
---

# Extension settings

Mode: Operate

Audience: someone opening Settings → Extension, either on the free plan or already Pro.

Job: tell them whether the browser extension is available to them, and give the one next action.

Free: the extension is a Pro feature. The card is an upgrade. Action: Upgrade to Pro, which opens the Plan section in this same dialog.

Pro, not installed: the extension is still rolling out. They are first in line. Action: Message us for early access (mailto to the support address). Do not offer a store install that does not exist.

Pro, connected: the extension is already talking to this browser. Say so, and how to save. No upgrade and no early-access ask.

Constraints: gate on the billing entitlement `extension`, which is true for Premium. If the plan cannot be read, say that and do not show the free upgrade. Light and dark both ship. Copy stays concrete and second-person.

Memorable moment: the plan decides the card. Free sees a lock and Upgrade to Pro. Pro sees priority access and a way to ask for the install link.
