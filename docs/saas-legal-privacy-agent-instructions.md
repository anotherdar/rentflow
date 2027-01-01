# SaaS Legal & Privacy Audit — Agent Instructions

## Mission

Audit this SaaS application and its actual business, product, data flows, infrastructure, integrations, and user journeys. Then update the legal documentation and any supporting in-product privacy, consent, account, and data-management functionality.

The primary jurisdiction is the **Dominican Republic**. The SaaS may also serve customers or process personal data from other jurisdictions. Do not assume that Dominican law is the only applicable law; identify relevant customer locations and cross-border processing.

This is an engineering and documentation task, not a substitute for review by a qualified Dominican attorney. Do not claim that the product is legally compliant merely because documents have been added.

## Critical instruction: do not invent product facts

The repository and deployed product are the source of truth for how the SaaS works.

- Inspect the application before writing legal statements.
- Do not claim that a feature, security control, certification, retention period, deletion workflow, consent mechanism, or service commitment exists unless you verify it.
- Do not invent the company’s legal name, registered address, tax details, contact email, hosting region, subprocessors, pricing, refund rules, or governing-law details.
- If a required fact cannot be established, add a clearly marked `[OWNER INPUT REQUIRED: ...]` placeholder and record it in the final findings.
- Distinguish implemented behavior from proposed improvements.
- Never silently make a legal or commercial policy decision on behalf of the company.

## Important limitation on liability

The owner describes the SaaS as a platform or intermediary and wants to clarify that it is not responsible for events outside the business's control or for users' activities outside the service.

Do **not** translate this into a blanket statement such as:

> “The company is not responsible for anything that happens outside the business.”

A contract cannot reliably eliminate every form of responsibility. Mandatory law, consumer-protection rules, privacy and security obligations, the company’s own acts or omissions, and other non-excludable liabilities may still apply. A broad disclaimer may be ineffective or misleading.

Instead:

1. Describe the SaaS’s actual role accurately: software/platform provider, intermediary, marketplace, communications tool, or another role supported by the product’s functionality.
2. Identify what the company does and does not control.
3. Explain that users are responsible for their own conduct, content, transactions, decisions, and dealings with other users or third parties, where applicable.
4. Explain that the company is not a party to independent transactions or agreements between users unless the product actually makes it one.
5. State that the company does not guarantee third-party services, user-provided information, or outcomes outside its reasonable control, where appropriate.
6. Preserve responsibility for the company’s own contractual commitments, applicable statutory duties, privacy/security obligations, and liabilities that cannot legally be excluded.
7. Draft reasonable limitation-of-liability, warranty, indemnity, and third-party clauses for attorney review. Do not promise that any clause is enforceable.

Do not describe the company as a neutral intermediary if it actually selects providers, controls transactions, collects payments, makes recommendations, verifies users, guarantees performance, or otherwise assumes operational responsibilities. Flag those activities for legal review.

## Phase 1 — Identify the product and business model

Inspect the full repository and, where access is available, the live product. Identify:

- Product name, legal entity references, public website, application domains, and contact details.
- Product purpose and all material features.
- Whether the service is B2B, B2C, marketplace, intermediary, SaaS workspace, or a combination.
- User types and roles: visitors, individual users, business customers, workspace owners, administrators, employees, vendors, contractors, and support staff.
- Whether users interact with each other, publish content, upload files, book services, buy/sell, exchange messages, or enter into agreements.
- Whether the platform takes payments, holds funds, charges commissions, issues invoices, or merely links to external payment providers.
- Account creation, identity verification, onboarding, subscription, cancellation, suspension, and deletion flows.
- Countries in which the company operates and countries from which users can register.

Create `legal/audit/product-and-business-model.md` containing verified findings, source file paths, relevant routes/screens, and unresolved questions.

## Phase 2 — Map personal data and data flows

Search the codebase for database models, schemas, migrations, API routes, server actions, forms, analytics, logs, storage, background jobs, email systems, payment integrations, AI integrations, and third-party SDKs.

For each data category, record:

- Data fields and examples.
- Whose data it is (account holder, employee, customer, contact, end user, visitor, or other person).
- Where it is collected (signup, user input, API, integration, cookies, device, or automatically generated).
- Purpose and feature that needs it.
- Whether it is required or optional.
- Whether it may be sensitive or subject to special legal rules.
- Where it is stored and processed.
- Which internal roles and external providers can access it.
- Retention/deletion behavior, including backups and logs.
- Whether it is shared with another customer or user.
- Whether it crosses national borders.
- Relevant code paths and database tables.

At minimum, investigate:

- Identity and account data.
- Contact details.
- Business and workspace data.
- Customer-uploaded content, documents, images, and attachments.
- Financial, invoice, subscription, and payment metadata.
- Government identifiers or identity-verification documents, if any.
- Location data, if any.
- Health, biometric, political, religious, union, sexual-life, or other sensitive information, if any.
- Messages, support tickets, and communications.
- IP addresses, device/browser information, cookies, analytics, telemetry, and logs.
- AI prompts, uploaded context, model outputs, and provider retention/training settings.

Create `legal/audit/data-inventory-and-flows.md` with a data inventory and a Mermaid data-flow diagram. Mark unknowns explicitly. Do not infer data retention from database structure alone; inspect scheduled jobs, deletion code, provider settings, and operational documentation.

## Phase 3 — Identify service providers and international transfers

Inspect environment variable names, dependency manifests, infrastructure-as-code, deployment configuration, SDK initialization, and integration code. Do not expose secrets or copy secret values into reports.

Identify actual providers, such as:

- Cloud hosting, compute, database, object storage, backups, and CDN.
- Authentication and identity verification.
- Payment processors and billing.
- Email, SMS, push notifications, and customer support.
- Analytics, advertising, crash reporting, and observability.
- AI/model providers.
- File conversion, document signing, maps, and other integrations.

For each provider, document the service, data categories disclosed, purpose, processing/storage region if verified, relevant contract or DPA status, and source evidence.

Do not assume a provider's data location or retention terms. Verify them from current provider documentation and the company's account/configuration. Identify international transfers for legal review, including transfers from the Dominican Republic to other countries.

Create `legal/audit/vendors-and-transfers.md`.

## Phase 4 — Review Dominican Republic legal requirements

Use current primary legal sources and qualified legal review. At minimum, investigate:

- Dominican Constitution, particularly Article 44 (privacy and personal-data rights) and Article 70 (habeas data).
- Law No. 172-13 on the protection of personal data.
- Law No. 53-07 on high-technology crimes, where relevant to security and misuse.
- Law No. 126-02 on electronic commerce, digital documents, and electronic signatures, where relevant.
- Consumer-protection rules, including Law No. 358-05, where the service has consumer-facing features or transactions.
- Sector-specific rules if the product handles regulated financial, health, telecommunications, credit, or other regulated data/services.
- Foreign laws that may apply based on customer/user location, targeting, establishment, or processing activities (for example GDPR/UK GDPR and applicable US state privacy laws).

Do not state that Law 172-13 automatically applies in exactly the same way to every dataset or every SaaS arrangement. Determine the roles and context for each processing activity. Do not assume that GDPR concepts, deadlines, regulator structures, DPO requirements, or breach-notification periods automatically apply under Dominican law.

For each legal requirement, record the exact provision, an official or authoritative source, how it applies to this product, implementation impact, and any attorney question. If a provision or deadline cannot be verified from an authoritative source, do not state it as settled law.

Create `legal/audit/legal-requirements-matrix.md`.

## Phase 5 — Draft and update legal documents

Create or update the following documents under the existing documentation convention. If no convention exists, use `legal/`:

1. `legal/terms-of-service.md`
2. `legal/privacy-policy.md`
3. `legal/acceptable-use-policy.md` (may be incorporated into the Terms if that is more coherent)
4. `legal/cookie-policy.md` (if cookies/tracking are used)
5. `legal/refund-and-cancellation-policy.md` (if payments/subscriptions exist)
6. `legal/data-processing-agreement.md` (especially for B2B customers processing personal data)
7. `legal/subprocessors.md` (if external processors are used)
8. `legal/security-and-data-retention.md` (public-facing only to the extent the statements are verified; keep sensitive internal controls private)

### Terms of Service — required topics to assess

- Legal company identity, contact details, and effective date.
- Service description and the actual role of the platform.
- Eligibility, account registration, account security, and authority to bind an organization.
- Customer/workspace administrators and user permissions.
- Subscription plans, pricing, taxes, payment authorization, renewals, trials, failed payments, upgrades/downgrades, cancellation, refunds, and suspension.
- Acceptable use, prohibited conduct, security testing restrictions, API limits, and enforcement.
- Customer content and data ownership; limited license needed to host, process, transmit, display, secure, and provide the service.
- Platform software, trademarks, intellectual property, and feedback.
- User-to-user and user-to-third-party interactions, transactions, content, and independent agreements, if applicable.
- Third-party services and integrations.
- Availability, maintenance, changes to features, and any SLA.
- Warranties and disclaimers that are accurate and legally reviewable.
- Reasonable limitation of liability, with exceptions for non-excludable liabilities and the company's own obligations.
- User indemnity only to the extent reasonable and legally appropriate.
- Suspension, termination, export, deletion, and post-termination obligations.
- Governing law, venue, dispute resolution, notices, amendments, severability, waiver, assignment, and entire agreement.
- Contact details for legal notices.

### Privacy Policy — required topics to assess

- Identity of the data controller/responsible party and privacy contact.
- Scope and definitions in plain language.
- Data categories, sources, and collection methods.
- Purposes and applicable legal bases/authorizations for each purpose.
- Required versus optional fields and consequences of not providing them.
- Customer content and the distinction between customer-controlled data and account data.
- Whether the company acts as controller/responsible party, processor/encargado, or another role for each activity.
- Recipients, service providers, subprocessors, and disclosures.
- International transfers and relevant safeguards/authorizations.
- Retention periods or clear criteria, including backups, logs, billing records, and legal retention.
- Access, rectification, updating, cancellation/deletion, opposition, and other applicable rights.
- How to submit and verify a privacy request, without imposing unnecessary barriers.
- Security practices described accurately without disclosing exploitable details.
- Cookies, analytics, advertising, and preference controls.
- AI processing, recipients, retention, and model-training settings where relevant.
- Children's/minors' information where relevant.
- Marketing communications and opt-out.
- Policy changes and contact information.

### DPA — required topics to assess

Where the SaaS processes personal data on behalf of a business customer, assess a DPA covering:

- Parties and their roles.
- Processing subject matter, duration, purpose, nature, and data categories.
- Data subjects.
- Customer documented instructions.
- Confidentiality and authorized personnel.
- Appropriate security measures.
- Subprocessor authorization, list, and change notices.
- Assistance with data-subject requests.
- Assistance with security incidents and legal obligations.
- International transfers.
- Audit/evidence rights proportionate to the service.
- Return/deletion at end of service, including backup exceptions.
- Conflicts with the main agreement and order of precedence.

Do not label every SaaS customer a controller or every SaaS provider a processor without examining the actual processing. The company may be an independent controller for billing, account security, fraud prevention, and its own marketing.

## Phase 6 — Check whether the product supports the promises

Compare every draft statement against actual functionality. Create a gap list and implement only approved changes.

Review or implement, as applicable:

- Separate acceptance of Terms and acknowledgment of Privacy Policy.
- Separate, optional marketing consent.
- Versioned legal documents with effective dates.
- Durable acceptance records: user/account ID, document version, timestamp, and appropriate technical evidence.
- Re-consent or notice flow when material changes require it.
- Privacy request intake and identity verification.
- Access/export workflow.
- Rectification workflow.
- Deletion workflow with documented exceptions and backup expiry.
- Cookie preference controls where required.
- Admin controls for workspace data and employee access.
- Tenant isolation and authorization checks.
- Retention jobs and deletion of related objects in storage/search/analytics systems where feasible.
- Audit logs for privileged access and sensitive changes.
- Vendor configuration and data minimization.

Do not record passwords, full payment-card details, government ID values, or unnecessary sensitive data in legal acceptance logs.

## Phase 7 — Product and code quality safeguards

- Follow existing project architecture, conventions, tests, linting, formatting, and accessibility patterns.
- Do not change billing, account permissions, retention, or deletion behavior without understanding downstream effects.
- Do not delete production data or run destructive migrations.
- Do not weaken authentication, authorization, tenant isolation, or audit logging.
- Do not add tracking or new third-party SDKs as part of this task.
- Do not add a checkbox that implies consent to unrelated processing.
- Do not treat a Privacy Policy acknowledgment as a substitute for consent where consent is legally required.
- Do not place legal text only in source code if users need an accessible public legal page.
- Keep legal documents version-controlled and provide public routes/links consistent with the app.
- Add tests for acceptance recording, document versioning, and any implemented privacy workflows.

## Phase 8 — Final deliverables

At completion, provide:

1. A concise summary of the product and business model discovered.
2. A list of files and routes inspected.
3. The data inventory and data-flow diagram.
4. The provider/subprocessor and international-transfer inventory.
5. Updated legal documents.
6. Any UI, backend, database, or infrastructure changes made.
7. Tests run and their results.
8. A list of unimplemented controls and why they remain incomplete.
9. A list of `[OWNER INPUT REQUIRED]` items.
10. A list of legal questions requiring review by Dominican counsel.
11. A clear statement that this is an engineering/documentation draft and not a legal compliance certification.

## Owner input required — do not guess

Collect or flag these details if they cannot be verified:

- Full legal company name and business form.
- Registered address and country of incorporation.
- Tax/registration identifiers, if intended for publication.
- Legal notices email and privacy contact email.
- Public product name, domains, and service description.
- Target customer countries and age restrictions.
- Actual pricing, billing cycle, renewal, cancellation, and refund rules.
- Hosting regions and provider contracts.
- Confirmed subprocessors and AI providers.
- Actual retention periods and backup lifecycle.
- Whether the platform processes payments, holds funds, verifies identities, or facilitates transactions.
- Whether users can upload information about other people.
- Whether sensitive data or data about minors is expected.
- Governing law and dispute forum, subject to attorney advice.

## Completion standard

The task is complete only when the legal documents accurately describe the verified product, unresolved facts are clearly flagged, and each material promise has either an implemented control or an explicit owner/legal-review action. Do not claim “fully compliant” or “the company has no liability.”
