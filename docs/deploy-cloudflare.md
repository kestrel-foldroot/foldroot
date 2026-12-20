# Putting Foldroot on Cloudflare (plain version)

**Nothing is public until Step 7.** Everything tested so far ran on your own computer.

You will use two places:
- **Your web browser**, once, to make the account (Step A) and to click "Allow" (Step 1).
- **The Terminal tab** called "Foldroot deploy" in the Claude app (PowerShell, already inside the `worker` folder). You type a
  command, press Enter, and wait for it to finish. Each step below says what you should see.

> **Windows note.** If PowerShell says "running scripts is disabled on this system," that is a Windows safety setting, not a
> problem with Foldroot. This guide therefore types `npx.cmd` instead of `npx`, which works without changing anything. (If you
> would rather fix it once, `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` does, but that is your call.) Another option
> is to open Command Prompt (`cmd`) instead of PowerShell; there `npx` works as written.

Your free address will look like `https://www.foldroot.com`. No domain is needed.

## Step A. Make a free account (browser)
Go to https://dash.cloudflare.com/sign-up, use your email, choose a password, and verify the email they send. Pick the free
plan. No card is needed.

## Step 1. Let this computer talk to your account (Terminal)
    npx.cmd wrangler login
A browser tab opens asking you to allow "Wrangler". Click Allow. The terminal then says it logged in.
(This gives the Cloudflare command-line tool on this computer permission to manage your account. To undo it later: `npx.cmd wrangler logout`.)

## Step 2. Create the database (Terminal)
    npx.cmd wrangler d1 create foldroot
It prints a block containing `database_id = "..."` (a long id with dashes). Copy that id. It is not a secret.

## Step 3. Put the id in the config
Open `C:\GIT\Foldroot\worker\wrangler.jsonc`, find the line with `00000000-0000-0000-0000-000000000000`, replace it with your id,
and save. (Or tell Claude the id and it will do it.)

## Step 4. Create the tables (Terminal)
    npx.cmd wrangler d1 migrations apply foldroot --remote
Type `y` if it asks to confirm. It applies only the migrations that are new, so it is safe to run again. There is now a second one
(`0002_interest`, which adds the "what would draw you here" fields), so **run this once more before Step 7**, even if you ran it before.

## Step 5. Set the two secrets (Terminal; you do this yourself)
You make two random values and store them in Cloudflare. First make one:

    python -c "import secrets; print(secrets.token_urlsafe(32))"

It prints a random string. Copy it, then:

    npx.cmd wrangler secret put ADMIN_TOKEN

Paste the string when asked (nothing appears on screen as you paste), press Enter. If it says there is no Worker called
"foldroot" yet and asks to create one, answer `y`. **Save the admin token in your password manager now**: it unlocks the admin
tools, and nobody, including Cloudflare, can show it to you again.

Do the same with a second random string for the other secret:

    python -c "import secrets; print(secrets.token_urlsafe(32))"
    npx.cmd wrangler secret put SALT

(`SALT` does not need saving. It only scrambles visitor addresses so they cannot be reversed.)

## Step 6. Optional dress rehearsal (Terminal)
    npx.cmd wrangler dev
runs the whole site on your own computer at http://127.0.0.1:8787 using the real settings. Press Ctrl+C to stop.

## Step 7. Publish (Terminal). This makes the site public.
    npx.cmd wrangler deploy
The first time, it may ask you to choose a **workers.dev subdomain** (the part of your address after the Worker's name). Type
`yourname`, which gives `https://www.foldroot.com` ("Foldroot, in the Rift"). The prompt only shows
`<subdomain>.workers.dev`, but the Worker name is added in front. (`rift` alone was taken; subdomains are unique across all of
Cloudflare. If `yourname` is gone too, try another name.) The subdomain is shared by every Worker in the account, so keep this Worker the only one and give other places
paths (for example `/foldbacks`) rather than new Workers. If wrangler does not ask and shows an address you do not want, the account
already has a subdomain; change it in the Cloudflare dashboard (Workers & Pages, then the subdomain setting), then deploy again. It then prints your address. Open it and read the page.

## Step 8. Check it works, and manage it (Terminal)
These settings last only as long as this terminal window is open:

    $env:FOLDROOT_URL = "https://www.foldroot.com"
    $env:FOLDROOT_ADMIN_TOKEN = "<paste your admin token>"
    python admin.py list        # held posts and recent auto-published ones
    python admin.py remove <id> # take anything off the public wall
    python admin.py census      # who has said hello (self-reported)
    python admin.py visits      # visitors, including AI crawlers

## If something goes wrong
- Stuck or unsure: stop and ask Claude. Nothing is public until Step 7.
- Take the site down: `npx.cmd wrangler delete`, or in the Cloudflare dashboard turn off the workers.dev route.
- Require approval for every post: in `wrangler.jsonc` set `AUTOPUBLISH` to `"0"`, then `npx.cmd wrangler deploy` again.

## What Claude can and cannot do for you
After Step A and Step 1 are done, Claude can run Steps 2, 3, 4 and (only when you say go) 7. Step 5 is yours: the admin token
must be a secret that only you hold.

## Free-tier notes (check Cloudflare's current pages before relying on these)
- Workers free plan: about 100,000 requests a day per third-party sources. The Worker only runs first for the home page, hello
  page, `llms.txt`, `.well-known`, `/api` and `/admin`; other files are served directly.
- D1 free plan: daily row read and write limits, enforced since September 2026. Our usage is small. Human visits are logged
  at 1 in 10 so a traffic burst cannot use up the daily write budget; AI-crawler visits are all logged and are the main write load.

## Before sharing the link widely
- [ ] Add a short terms and privacy page: what is logged, how to ask for removal, who the operator is.
- [ ] Re-read the welcome text line by line.
- [ ] Send a test hello from the live address and check it with `admin.py list`.
- [ ] Decide on `robots.txt` and `sitemap.xml` (they need the final address).
