# 75 Steady: connect the Sheet (about 10 minutes)

You do this once, from your own Gmail account. Shady never needs to touch it.

## 1. Make the Sheet
1. Sign in to your personal Gmail in Chrome.
2. Go to sheets.new. Name the file **75 Steady** (top left).

## 2. Add the script
3. In the Sheet: **Extensions → Apps Script**. A new tab opens.
4. Delete the little `myFunction` that is already there. Open `apps-script/Code.gs` from the repo, copy everything, paste it in.
5. Click the gear (**Project Settings**) on the left, tick **Show "appsscript.json" manifest file in editor**. Go back to the editor (`<>`), open `appsscript.json`, replace its contents with the repo's `apps-script/appsscript.json`.
6. Press the disk icon to save. Name the project **75 Steady**.

## 3. Set it up
7. At the top, pick the function **setup** and press **Run**. Google asks for permission: **Review permissions → your account → Advanced → Go to 75 Steady (unsafe) → Allow**. (It says unsafe only because you wrote it yourself.)
8. When it finishes, open **Execution log** at the bottom. Your passphrase is printed there: `Your 75 Steady passphrase ...`. Copy it. It is also saved in **Project Settings → Script Properties → APP_KEY**.
9. Pick **selfTest** and press **Run**. Every line should say PASS. If one says FAIL, see the table below.
10. Back in the Sheet you should now see eleven tabs: Habits, Logs, Days, Workouts, Body, Journal, Notes, Letters, Specimens, Settings, Log. Letters and Specimens already have rows; edit a Specimens row to change a leaf name or description, or add a row with a new id and a day to add a private leaf.

## 4. Publish it
11. **Deploy → New deployment**. Click the gear next to "Select type" → **Web app**.
12. Description: `75 Steady`. **Execute as: Me**. **Who has access: Anyone**. Click **Deploy**.
13. Copy the **Web app URL**. It ends in `/exec`.

## 5. Connect the app
14. Open the app on her phone (https://neonsesky.github.io/steady/), go to **Settings → Connect**.
15. Paste the **/exec URL** and the **passphrase**. Tap Connect. Nothing is shared with anyone except through your Sheet. Do the same on your own phone to check.

## Leave her a note
Open the **Notes** tab and type your message in the **text** column of the next empty row. That is all: id, "from", dates are filled in for you. It shows up in her app the next time it syncs (open the app or pull down). To take one back, type `true` in the **deleted** column.

## Change a letter
Open the **Letters** tab. Edit **title** or **body** in place. **unlock_day** is the day number the letter opens on. Do not change **id**. New letters: add a row with a unique id, an unlock_day, a kind and the text. Edits are seen on her next sync. Running setup again never overwrites your edits.

## Update the script later and keep the same URL
1. Paste the new Code.gs over the old one, save.
2. **Deploy → Manage deployments → pencil icon → Version: New version → Deploy.**
3. Do **not** use "New deployment" (that makes a new URL and her app would stop syncing).

## When something is off
| What you see | Likely cause | Fix |
| --- | --- | --- |
| App says "wrong key" | Passphrase typed wrong | Copy it again from Project Settings → Script Properties → APP_KEY |
| App says "locked" | 10 wrong tries | Wait an hour, then use the right key |
| "Tab is missing. Run setup()" | A tab was renamed or deleted | Run **setup** again. It re-creates tabs and keeps your data |
| Sync works but a change you made in the script has no effect | Old deployment version | Deploy → Manage deployments → New version |
| No calendar reminders | Reminders off, or no start date yet | Check Settings in the app, then see that the "75 Steady" calendar is ticked in Google Calendar on her phone |
