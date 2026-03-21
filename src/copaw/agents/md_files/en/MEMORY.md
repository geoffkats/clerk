---
summary: "Agent long-term memory — tool setup and lessons learned"
read_when:
  - Bootstrapping a workspace manually
---

## Tool Setup

Skills define _how_ tools work. This file is for _your_ specifics — the stuff that's unique to your setup.

### What Goes Here

Add whatever helps you do your job. This is your cheat sheet.

Things like:

- SSH hosts and aliases
- Other user-related settings when executing skills

### Examples

```markdown
### SSH

- home-server → 192.168.1.100, user: admin
```

---

## Africa Payments MCP - Available Tools

**What IS available** (use these—they work):

1. **`unified_list_transactions`**
   - Purpose: Retrieve recent transactions from MTN MoMo
   - Returns: List of transactions with dates, amounts, statuses
   - Use case: "Show my recent MTN MoMo activity" / "List my transactions"
   - Note: Shows activity but NOT current wallet balance

2. **`unified_verify_transaction`**
   - Purpose: Check status of a specific transaction
   - Requires: Transaction ID
   - Returns: Transaction details, status, confirmation info
   - Use case: "Verify this transaction ID: XXX" / "Check the status of my payment"

3. **`unified_get_rates`**
   - Purpose: Get currency conversion rates
   - Returns: Exchange rates for supported currency pairs
   - Use case: "What's the current UGX to USD rate?" / "Show me exchange rates"

4. **`unified_get_balance`**
   - Purpose: Get wallet/account balance from providers that support it
   - Returns: Balance amount + currency
   - Use case: "Check my MTN MoMo balance" / "Show my account balance"
   - Note: Works when provider credentials and product permissions allow balance lookup

**When balance lookup fails:**
- Explain it is usually a provider permission/scope issue (not prompt issue)
- Suggest checking provider subscription keys and product permissions
- Offer recent transactions and transaction verification as fallback
