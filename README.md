# SplitMate – Smart Group Expense Manager

SplitMate is a React Native (Expo) app for sharing expenses with friends, roommates and travel groups. You record who paid for what, and it works out each person's balance, shows who owes whom, and suggests the fewest payments needed to settle up.

> **Local-first:** all data lives on the device (AsyncStorage). SplitMate **records** settlements between friends. It does **not** process payments or connect to any bank.

## Features

| Area | What it does |
| --- | --- |
| **Welcome & auth** | Register and log in with form validation (name, email format, password length, matching confirmation, duplicate email). One-tap **demo account** with realistic sample data. Passwords are stored as salted SHA-256 hashes on the device. |
| **Dashboard** | Total group expenses, your share, **you owe** and **owed to you**, a 6-month spending chart and recent transactions. |
| **Groups** | Create groups in four categories (**Travel, Roommates, Food, Events**), add and remove members, rename or recategorise, view a group's expenses, balances and members, and delete a group. |
| **Add expense** | Title, amount, group, payer, participants, **equal or custom split**, category, date and notes, with live validation. Expenses can also be edited and deleted. |
| **Balances** | Individual net balances, a direct **who-owes-whom** view, **simplified settlement suggestions**, and **mark as settled** for full or partial payments, with undo. |
| **Activity (history)** | Search by title, group, payer or notes. Filter by category, date range (this month, 30 days, 3 months, this year) and group. Tap any item for details. |
| **Insights (analytics)** | Monthly spending bar chart, category donut chart and each person's contribution (paid vs. share). Switch between group totals and **my share**, for all groups or just one. |
| **Profile** | Edit name, email and avatar colour. Settings for currency (₹ $ € £), changing the password, resetting or clearing data, and deleting the account. Log out. |

### How the money math works

- **Integer cents everywhere.** Amounts are parsed from text into integer minor units (`"12.05"` becomes `1205`) and never handled as floats, so every sum is exact.
- **Equal split:** `floor(total / n)` each, and the leftover cents go one each to the first participants. ₹1000 split three ways is 333.34 + 333.33 + 333.33, which adds back to exactly 1000.
- **Custom split:** the shares must add up to the total exactly. The form shows the amount left to assign (or the overshoot) as you type.
- **Net balance** per member = what they paid − their shares + settlements they paid − settlements they received. The nets of a group always sum to zero.
- **Who owes whom:** each participant owes the payer their share. These debts are netted per pair, and circular debts (A→B→C→A) are cancelled, so this view never contradicts the net balances.
- **Simplified settlements:** the largest debtor is repeatedly matched with the largest creditor. This takes at most *n − 1* payments and clears every balance exactly.
- Owe and owed totals are summed **per group**, because a debt in one group is a separate obligation from a debt in another.

All of this lives in [`src/lib/calculations.ts`](src/lib/calculations.ts) as pure functions with unit tests, including a randomised property test.

## Tech stack

- **Expo SDK 58** · **React Native 0.88** · **TypeScript** (strict)
- **Expo Router** (file-based routing, protected routes, JS tabs)
- **@react-native-async-storage/async-storage** for persistence
- **react-native-chart-kit** + **react-native-svg** for charts
- **expo-crypto** for password hashing · **@expo/vector-icons** (Ionicons)

## Getting started

### Prerequisites

- Node.js 20+ (tested with Node 24) and npm
- One of the following:
  - the **Expo Go** app on your phone (iOS/Android)
  - an Android emulator or iOS simulator
  - a web browser

### Install and run

```bash
git clone <your-repo-url> splitmate
cd splitmate
npm install
npx expo start
```

Then press:

- `a` to open on an Android emulator,
- `i` for the iOS simulator (macOS only),
- `w` for the web browser,

or scan the QR code with Expo Go.

### Scripts

| Command | Purpose |
| --- | --- |
| `npm start` | Start the Expo dev server |
| `npm run android` / `ios` / `web` | Start and open on a platform |
| `npm test` | Run the unit tests for the expense math (Node's built-in test runner) |
| `npm run typecheck` | TypeScript type check (`tsc --noEmit`) |
| `npx expo-doctor` | Check that dependencies and config are healthy |

### Demo account

On the welcome screen, tap **Try the demo**, or log in with:

```
Email:    demo@splitmate.app
Password: demo1234
```

The demo includes three groups (Goa Trip, Flat 4B, Friday Dinners), 17 expenses over the past few months (some with custom splits) and two settlements. **Settings → Reset demo data** restores it at any time.

## Project structure

```
splitmate/
├── src/
│   ├── app/                    # Expo Router routes (each file is a screen)
│   │   ├── _layout.tsx         # Root stack, providers, auth guards, dialog host
│   │   ├── index.tsx           # Entry redirect (welcome or home)
│   │   ├── welcome.tsx  login.tsx  register.tsx
│   │   ├── (tabs)/             # Bottom navigation
│   │   │   ├── _layout.tsx     # Tab bar with the central "+" button
│   │   │   ├── home.tsx        # Dashboard
│   │   │   ├── groups.tsx      # Group list + category filter
│   │   │   ├── add.tsx         # Add expense
│   │   │   ├── balances.tsx    # Balances + settlements
│   │   │   └── history.tsx     # Activity: search & filters
│   │   ├── group/new.tsx       # Create group
│   │   ├── group/[id].tsx      # Group detail: expenses / balances / members
│   │   ├── expense/new.tsx     # Add expense to a specific group
│   │   ├── expense/[id].tsx    # Expense details
│   │   ├── expense/edit/[id].tsx
│   │   ├── analytics.tsx       # Insights & charts
│   │   ├── profile.tsx  edit-profile.tsx  settings.tsx
│   ├── components/
│   │   ├── ui.tsx              # Design-system primitives (Button, Input, Card, Chip…)
│   │   ├── domain.tsx          # ExpenseRow, GroupCard, DebtRow, StatTile
│   │   ├── ExpenseForm.tsx     # Shared add/edit form (equal & custom splits)
│   │   ├── GroupBalances.tsx   # Balances + who-owes-whom + settle actions
│   │   ├── SettleUp.tsx        # "Record a payment" sheet
│   │   ├── charts.tsx          # Bar / donut / horizontal-bar chart wrappers
│   │   ├── DialogHost.tsx      # In-app confirm/notify dialogs
│   │   └── ScreenHeader.tsx
│   ├── context/AppContext.tsx  # App state, auth, CRUD actions, persistence
│   └── lib/
│       ├── calculations.ts     # Pure money math (splits, balances, simplification)
│       ├── selectors.ts        # Per-group and overall summaries
│       ├── analytics.ts        # Monthly and category aggregations
│       ├── storage.ts          # AsyncStorage wrapper
│       ├── demo.ts             # Demo data generator
│       ├── format.ts           # Money/date formatting, validation helpers
│       ├── dialogs.ts  theme.ts  types.ts
├── tests/calculations.test.ts  # Unit + property tests for the math
├── app.json  package.json  tsconfig.json
```

### Data model

```ts
Group      { id, name, category: 'Travel'|'Roommates'|'Food'|'Events', members: Member[] }
Expense    { id, groupId, title, amount /*cents*/, paidBy, splitType: 'equal'|'custom',
             shares: { memberId, amount /*cents*/ }[], category, date, notes? }
Settlement { id, groupId, from, to, amount /*cents*/, date }
```

Storage keys: `splitmate:users`, `splitmate:session` and `splitmate:data:<userId>`. Each user's groups, expenses and settlements are kept separately.

## Testing

### Automated

```bash
npm test          # 10 tests: parsing, equal/custom splits, balances, settlements,
                  # cycle cancellation, and a 300-round randomised property test
npm run typecheck
```

### Manual end-to-end flow

These steps were checked on the web build at a mobile viewport:

1. **Register:** submit the empty form and check the inline errors. Then create an account; you land on an empty dashboard.
2. **Create a group:** Groups → **+** → name it "Weekend Trip", pick **Travel**, and add **Bob** and **Carol**. Adding "bob" a second time is rejected.
3. **Equal split:** Add expense → "Hotel", ₹1000, paid by You, split equally. The preview shows 333.34 / 333.33 / 333.33. After saving, the group says *You are owed ₹666.66*.
4. **Custom split:** "Fuel", ₹600, paid by Bob, with custom amounts You 100 / Bob 200 / Carol 250. Saving is blocked ("₹50.00 left"). Fix Carol's share to 300 and save.
5. **Balances:** You +566.66, Bob +66.67, Carol −633.33. The suggested payments are Carol → You ₹566.66 and Carol → Bob ₹66.67.
6. **Settle:** record a partial payment of ₹300 from Carol to You; your balance drops to ₹266.66. Settle the rest of both debts and you get *Everyone is settled up*.
7. **Persistence:** reload the app (or restart Expo Go). You are still logged in and all data is still there.
8. **History:** search "rent", then add the *Last 30 days* filter to see the empty state and **Clear filters**.
9. **Insights:** switch groups and *Group spending / My share*, and check the charts update.
10. **Profile:** edit your name, change the currency, log out and log back in.

## Notes and limitations

- Auth is **local to the device**. It separates profiles on a shared device; it is not a security boundary. A real backend would be needed for multi-device sync and for sharing groups with other users.
- Changing the currency changes only the symbol shown. Amounts are not converted.
- When running on the **web** in development, React may log an `Invalid DOM property transform-origin` warning. It comes from react-native-svg's web renderer, is harmless, and does not appear on iOS or Android.

## Roadmap ideas

- Cloud sync and invites (e.g. Supabase or Firebase)
- Percentage and shares-based splits, multiple payers
- Receipt photos, recurring expenses, CSV export
- Dark mode

## License

[MIT](LICENSE)
