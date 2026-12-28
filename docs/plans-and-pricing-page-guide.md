# Plans and Pricing Page --- Product & UX Specification

RentFlow uses this as a layout guide. Product rules live in [agency-billing-plan.md](agency-billing-plan.md). This cut has no stored prices, no card checkout, and no annual discount. Paid plans use cash. Billing periods are Monthly, Every 6 months, and Yearly. New agencies start on Free. `/plans` does not change a plan.

## 1. Purpose

A good Plans and Pricing page helps users understand the available
plans, compare what is included, identify the plan that fits their
needs, and confidently choose or upgrade.

The page should make four questions easy to answer:

-   How much does it cost?
-   What is included?
-   What are the limits?
-   What happens when I subscribe?

## 2. Recommended page structure

The recommended structure for a modern SaaS pricing page is:

1.  Page heading and introduction
2.  Billing-period selector
3.  Pricing cards
4.  Detailed feature comparison
5.  Frequently asked questions
6.  Final call to action

``` mermaid
flowchart TD
    A["Plans & Pricing page"] --> B["Heading and introduction"]
    B --> C["Monthly / Yearly selector"]
    C --> D["Pricing cards"]
    D --> E["Feature comparison"]
    E --> F["Frequently asked questions"]
    F --> G["Final call to action"]
    G --> H["Registration or checkout"]
```

### 2.1 Page heading and introduction

Explain what users are choosing and why.

Include:

-   A clear title, such as **Plans & Pricing**.
-   A short description of the service's value.
-   A monthly/yearly billing selector.
-   A clear indication of any annual discount.

### 2.2 Pricing cards

Pricing cards are the main decision-making area. Each card should
include:

  -----------------------------------------------------------------------
  Element                             Description
  ----------------------------------- -----------------------------------
  Plan name                           For example: Free, Basic, Pro,
                                      Business, or Enterprise

  Price                               The amount charged for the selected
                                      billing period

  Billing period                      Per month, per year, or another
                                      applicable interval

  Description                         Who the plan is intended for

  Call to action                      For example: Get started, Choose
                                      Pro, or Contact sales

  Features                            The main capabilities included

  Limits                              Usage, storage, seats, projects, or
                                      other restrictions
  -----------------------------------------------------------------------

Users should be able to identify quickly:

-   What they are paying.
-   What they receive.
-   Which limitations apply.
-   What happens after selecting the plan.

A recommended plan can be highlighted with a subtle visual distinction
and a label such as **Most Popular**. Avoid making every plan look
equally prominent.

### 2.3 Feature comparison table

Pricing cards should communicate the most important differences at a
glance. A comparison table provides the details users need before making
a decision.

Example only --- replace these values with the application's actual
plans and limits:

  Feature                Free       Pro      Business
  --------------------- ------- ----------- -----------
  Projects                 3     Unlimited   Unlimited
  Storage                1 GB      50 GB      500 GB
  Team members             1         5       Unlimited
  Analytics              Basic   Advanced    Advanced
  Priority support        ---       ---      Included
  Custom integrations     ---    Included    Included

Use consistent wording and units. Explain any limits that may be
unclear, and do not imply that a feature is unlimited when it has a
practical or contractual cap.

### 2.4 Frequently asked questions

Use the FAQ to address questions that could prevent a user from
subscribing.

Suggested questions:

-   Can I change my plan later?
-   Can I cancel at any time?
-   What happens when my subscription expires?
-   Are refunds available?
-   Are there additional fees or taxes?
-   Which payment methods are supported?
-   Can I switch between monthly and yearly billing?
-   When does a plan change take effect?

Answers should reflect the application's actual billing rules and
provider behavior.

### 2.5 Final call to action

After users review the plans and FAQs, provide a clear next step.

Possible copy:

> Ready to get started? Choose the plan that works for you.

The CTA should lead to the appropriate registration, checkout, or
sales-contact flow.

## 3. Core functionality

  -----------------------------------------------------------------------
  Functionality                       Expected behavior
  ----------------------------------- -----------------------------------
  Billing toggle                      Switch displayed prices between
                                      monthly and yearly billing

  Plan selection                      Start the correct registration,
                                      checkout, or sales flow

  Current plan                        Clearly identify the authenticated
                                      user's active plan

  Upgrade                             Let eligible users move to a higher
                                      tier

  Downgrade                           Let eligible users switch to a
                                      lower tier and explain when the
                                      change takes effect

  Cancellation                        Explain the cancellation date,
                                      access changes, and any applicable
                                      renewal rules

  Responsive layout                   Work on mobile, tablet, and desktop

  Authentication                      Handle both logged-in and
                                      logged-out visitors

  Payment status                      Communicate pending, successful,
                                      and failed payment states

  Error handling                      Explain recoverable errors and
                                      provide a next step
  -----------------------------------------------------------------------

### 3.1 Billing-period selection

The billing selector should update the prices and billing labels
consistently across all pricing cards.

``` mermaid
flowchart TD
    A["User opens pricing page"] --> B["Load available plans"]
    B --> C["Default billing period"]
    C --> D["Display plan prices"]
    D --> E{"User changes billing period?"}
    E -- "No" --> F["Keep current prices"]
    E -- "Yes" --> G["Update prices and billing labels"]
    G --> H["Keep selected plan information consistent"]
    F --> I["User selects a plan"]
    H --> I
```

If an annual discount is advertised, show the actual annual charge and
explain whether it is billed upfront. Do not show a monthly equivalent
in a way that hides the amount charged at checkout.

### 3.2 Plan selection and checkout

The plan-selection flow should preserve the selected plan and billing
period throughout registration and checkout.

``` mermaid
flowchart TD
    A["Visitor views plans"] --> B["Selects a plan"]
    B --> C{"Authenticated?"}
    C -- "No" --> D["Sign up or sign in"]
    C -- "Yes" --> E["Continue to checkout"]
    D --> F["Return to selected plan"]
    F --> E
    E --> G["Review plan and billing details"]
    G --> H["Confirm payment"]
    H --> I{"Payment result"}
    I -- "Successful" --> J["Activate or update subscription"]
    I -- "Pending" --> K["Show pending status"]
    I -- "Failed" --> L["Show error and recovery options"]
    J --> M["Show confirmation and subscription details"]
```

The checkout should clearly show:

-   Selected plan.
-   Billing frequency.
-   Amount due now.
-   Renewal amount and date, when applicable.
-   Taxes or additional charges, where applicable.
-   Relevant cancellation and renewal terms.

Do not treat a client-side success screen as proof of payment.
Subscription activation should follow confirmation from the payment or
billing system.

## 4. Subscription management experience

For SaaS applications, consider separating public plan discovery from
subscription management.

-   **Plans and Pricing** helps visitors and customers compare plans and
    choose one.
-   **Subscription Management** helps authenticated customers manage an
    existing subscription.

The subscription management area should provide:

-   Current plan and subscription status.
-   Next billing date or renewal date.
-   Payment history and invoices, if supported.
-   Payment-method management, if supported.
-   Upgrade and downgrade actions.
-   Cancellation and reactivation options, if supported.

### 4.1 Subscription lifecycle

The exact lifecycle depends on the billing provider and product rules.
The following is a conceptual flow; define the real transitions before
implementation.

``` mermaid
stateDiagram-v2
    [*] --> NoSubscription
    NoSubscription --> CheckoutPending: Select plan
    CheckoutPending --> Active: Payment confirmed
    CheckoutPending --> PaymentFailed: Payment fails
    PaymentFailed --> CheckoutPending: Retry payment
    Active --> Active: Renewal succeeds
    Active --> PastDue: Renewal payment fails
    PastDue --> Active: Payment recovered
    PastDue --> Canceled: Subscription canceled or expires
    Active --> ChangeScheduled: Downgrade scheduled
    ChangeScheduled --> Active: Change takes effect
    Active --> Canceled: Cancellation takes effect
    Canceled --> CheckoutPending: Subscribe again
```

Use the billing provider's actual statuses and event semantics. For
example, cancellation may be immediate or scheduled for the end of the
paid period.

## 5. UX and content guidelines

1.  **Highlight the recommended plan.** Use a restrained visual
    treatment and a clear label such as Most Popular.
2.  **Avoid overwhelming users.** Keep the most important features in
    the cards and put detailed differences in the comparison table.
3.  **Be transparent.** Disclose limits, exclusions, renewal rules, and
    additional charges.
4.  **Make pricing predictable.** Explain billing frequency, upfront
    charges, taxes, and renewal dates.
5.  **Use descriptive CTAs.** Prefer "Choose Pro" over a vague
    "Continue" when the action is plan selection.
6.  **Show the current plan.** Authenticated users should be able to
    identify their active subscription.
7.  **Explain plan changes.** State whether upgrades, downgrades, and
    cancellations take effect immediately or later.
8.  **Design for small screens.** Ensure cards, comparison details, and
    billing controls remain usable on mobile.
9.  **Support accessible interaction.** Provide keyboard access, visible
    focus states, readable contrast, and labels for controls.
10. **Avoid misleading defaults.** Do not preselect paid options or
    obscure the total amount due.

## 6. Suggested page wireframe

``` mermaid
flowchart TB
    subgraph Page["Plans and Pricing"]
        A["Header: Plans designed for your needs"]
        B["Short value proposition"]
        C["Monthly / Yearly billing selector"]
        subgraph Cards["Pricing cards"]
            D["Free plan"]
            E["Pro plan — recommended"]
            F["Business plan"]
        end
        G["Compare all features"]
        H["Feature comparison table"]
        I["Frequently asked questions"]
        J["Final call to action"]
        K["Footer"]
        A --> B --> C
        C --> Cards
        Cards --> G --> H --> I --> J --> K
    end
```

## 7. Implementation checklist

### Content and pricing

-   [ ] Confirm the plan names and intended audiences.
-   [ ] Confirm monthly and annual prices.
-   [ ] Confirm whether annual billing is charged upfront.
-   [ ] Document included features for every plan.
-   [ ] Document all usage limits and exclusions.
-   [ ] Confirm taxes, fees, renewal rules, and cancellation terms.
-   [ ] Identify whether a free trial or free tier exists.
-   [ ] Confirm which plan, if any, should be highlighted.

### UI and interactions

-   [ ] Build responsive pricing cards.
-   [ ] Add a monthly/yearly selector.
-   [ ] Update prices and billing labels when the selector changes.
-   [ ] Add clear plan-selection CTAs.
-   [ ] Add a detailed feature comparison table.
-   [ ] Add an FAQ section.
-   [ ] Add a final CTA.
-   [ ] Show the current plan to authenticated users.
-   [ ] Provide loading, empty, error, and success states.
-   [ ] Check keyboard navigation and mobile usability.

### Subscription and payment flows

-   [ ] Preserve the selected plan through sign-up and checkout.
-   [ ] Display a complete order summary before payment.
-   [ ] Handle successful, pending, and failed payments.
-   [ ] Activate subscriptions only after trusted payment confirmation.
-   [ ] Implement upgrade and downgrade rules.
-   [ ] Explain when plan changes take effect.
-   [ ] Implement cancellation and renewal behavior.
-   [ ] Display subscription status and billing dates.
-   [ ] Provide payment history or invoices if supported.
-   [ ] Test payment retries, duplicate events, and interrupted
    checkout.

## 8. Final recommendation

Start with the pricing cards, billing selector, feature comparison, and
clear checkout flow. These are the essential parts of the experience.
Add subscription management as a separate authenticated area, then
expand the FAQ and supporting content based on real customer questions.

The example plan names, prices, limits, and features in this document
are illustrative. Replace them with verified product and billing
information before publishing.
