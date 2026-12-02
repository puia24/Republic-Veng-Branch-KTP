# Security Specification — Republic Veng Branch KTP Firestore Rules

## 1. Data Invariants
1. All public branch content collections (`notices`, `group_news`, `programs`, `hruaitute`, `nun_tuihalte_tan`, `group_stats`, `missionaries`) are readable publicly (`get`, `list`), while all writes (`create`, `update`, `delete`) are strictly restricted to verified, authorized admins (`puia4mlbb@gmail.com` or verified users listed in `/authorized_admins`).
2. `authorized_admins` contains admin email PII and is **never** publicly readable; `list` is strictly restricted to verified authorized admins, and `get` is restricted to authorized admins or the signed-in user checking their own lowercase email doc ID.
3. Every written document must pass its `isValid[Entity](incoming())` validator with strict `hasAll` / `hasOnly` key allowlists, explicit type checks, and bounded string/array `.size()` limits to prevent shadow fields and payload bloat.
4. Super Admin (`puia4mlbb@gmail.com`) cannot be removed via `delete` on `authorized_admins`.
5. Single-document path variables (`noticeId`, `newsId`, `programId`, `leaderId`, `contactId`, `docId`, `missionaryId`) must pass `isValidId()`, and `adminId` must pass `isValidAdminDocId()`.

## 2. Dirty Dozen Adversarial Payloads (Must All Fail with `PERMISSION_DENIED`)
1. **Unauthenticated Create on Notices**: `{ "title": "Spam", "date": "1 Dec 2026", "description": "Hack" }` (no auth) -> DENIED.
2. **Unverified Email Admin Spoof**: `request.auth.token.email = "puia4mlbb@gmail.com"`, `email_verified = false` -> DENIED.
3. **Non-Admin Signed-In Create on Programs**: signed-in random Google account writing `{ "category": "Inkhawm", "date": "7 Dec 2026" }` -> DENIED.
4. **Shadow Field Injection on Notice**: admin writing `{ "title": "T", "date": "D", "description": "X", "isAdmin": true }` -> DENIED (`hasOnly` rejects `isAdmin`).
5. **Shadow Field Injection on Branch Dinhmun**: `{ "mipa": 10, "hmeichhia": 10, "extraSecret": 999 }` -> DENIED.
6. **Negative Member Count**: `{ "mipa": -5, "hmeichhia": 10 }` -> DENIED (`mipa >= 0`).
7. **ID Poisoning**: path `/notices/../../etc/passwd` or 300-char doc ID -> DENIED (`isValidId`).
8. **Oversized String DoS**: `/notices/n1` with `description` > 5000 chars -> DENIED.
9. **Unbounded Array Attack**: `/programs/p1` with `extraChanvos` list of 100 items -> DENIED (`size() <= 30`).
10. **PII Scraping on `authorized_admins`**: unauthenticated or non-admin `list` on `/authorized_admins` -> DENIED.
11. **Privilege Escalation**: non-admin writing own email to `/authorized_admins/evil@gmail.com` -> DENIED.
12. **Super Admin Deletion**: deleting `/authorized_admins` doc where `email == "puia4mlbb@gmail.com"` -> DENIED.
