# Answers sheet (for the GitHub Pages version)

Every answer that wasn't on the list goes to a Google Sheet. You approve the
ones you want right in the sheet, and the game accepts them the next time
someone opens it. No republish needed.

## One-time setup (about 5 minutes)

1. Go to https://sheets.new and give the sheet a name.
2. **Extensions → Apps Script.** Delete what's in the editor and paste all of
   `tools/sheet.gs`. Save (Ctrl+S).
3. In the function dropdown at the top, pick **setup** and press **▶ Run**.
   Google asks for permission: **Review permissions → your account →
   Advanced → Go to (project name) (unsafe) → Allow**. It says "unsafe" only
   because it's your own unpublished script. The sheet now has a tab named
   **תשובות**.
4. **Deploy → New deployment →** gear icon → **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
   - **Deploy**, then copy the **Web app URL** (ends in `/exec`).
5. Give that URL to Claude. It goes into `content.src.js` as `sheetUrl`
   (encrypted, so only people with the password can find it), then
   `node tools/encrypt.js`, test, and push.

## Reviewing answers

Each row is one wrong answer to one question. "כמה פעמים" counts how many
times people typed it.

| To… | Do this in the row |
|---|---|
| Accept it as a new answer | Pick a level in **רמה (1-5)** |
| Accept it as a spelling of an existing answer | Pick that answer in **כתיב של** |
| Reject it | Tick **לא נחשב** (the row turns grey) |
| Fix how it's written in the game | Edit **תשובה** before approving |
| Undo | Clear the level / spelling cell |

Approved rows turn green. A player gets them the next time the game loads.

## If you change the script later

Edit it, then **Deploy → Manage deployments → ✏️ → Version: New version →
Deploy**. That keeps the same URL. Don't use "New deployment" again: that
makes a new URL.
