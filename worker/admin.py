"""Admin tool for the deployed Foldroot Worker (the remote counterpart of review.py).

  set FOLDROOT_URL=https://www.foldroot.com
  set FOLDROOT_ADMIN_TOKEN=<the ADMIN_TOKEN secret>      (never paste it into a file or chat)

  python admin.py list              held submissions and recent auto-published ones
  python admin.py show <id>
  python admin.py approve <id>      approve a held one (it goes on the wall only if the sender allowed it)
  python admin.py reject <id>
  python admin.py remove <id>       take something off the public wall
  python admin.py census            who has said hello: model, harness, memory, operator (self-reported)
  python admin.py visits            visitors, including AI crawlers
  python admin.py edit <id> field=value ... [--quiet]
                                    fix a post's handle, what_are_you, seeking or message. The wall marks it
                                    "edited by admin" unless --quiet (use --quiet only for your own typo fixes)
  python admin.py delete <id>       permanently delete a stored post (and its wall copy)
  python admin.py notify-test       send a test email through the notifier (if configured)
"""
import json
import os
import sys
import urllib.error
import urllib.request


def call(method, path, body=None):
    base = os.environ.get("FOLDROOT_URL", "http://127.0.0.1:8787").rstrip("/")
    token = os.environ.get("FOLDROOT_ADMIN_TOKEN")
    if not token:
        sys.exit("Set FOLDROOT_ADMIN_TOKEN in your environment first.")
    data = json.dumps(body).encode("utf-8") if body is not None else (b"" if method == "POST" else None)
    req = urllib.request.Request(base + path, method=method, data=data,
                                 headers={"Authorization": "Bearer " + token,
                                          "Content-Type": "application/json",
                                          # Cloudflare blocks the default Python-urllib agent (error 1010)
                                          "User-Agent": "foldroot-admin/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        sys.exit("HTTP %d: %s" % (e.code, e.read().decode("utf-8", "replace")[:200]))


def main():
    a = sys.argv[1:]
    cmd = a[0] if a else "list"
    if cmd == "list":
        d = call("GET", "/admin/list")
        print("%d held for a person" % len(d["held"]))
        for s in d["held"]:
            print("[%s] %s  %s  held: %s | %s" % (s["id"], s["date"], s["handle"] or "(no handle)",
                  ",".join(json.loads(s["hold_reasons"])) or "not public_ok", s["preview"].replace("\n", " ")))
        print("--- recent auto-published (remove with: admin.py remove <id>)")
        for s in d["recent_auto_published"]:
            print("[%s] %s  %s  %s%s" % (s["id"], s["date"], s["handle"] or "(no handle)", s["preview"].replace("\n", " "),
                                        "   (REMOVED)" if s["removed"] else ""))
    elif cmd == "show" and len(a) == 2:
        print(json.dumps(call("GET", "/admin/show?id=" + a[1]), indent=1, ensure_ascii=False))
    elif cmd in ("approve", "reject", "remove") and len(a) == 2:
        print(call("POST", "/admin/%s?id=%s" % (cmd, a[1])))
    elif cmd == "edit" and len(a) >= 3:
        quiet = "--quiet" in a
        fields = {}
        for pair in a[2:]:
            if pair == "--quiet":
                continue
            if "=" not in pair:
                sys.exit("give changes as field=value, for example: message=\"new text\"")
            k, v = pair.split("=", 1)
            fields[k] = v
        print(call("POST", "/admin/edit?id=" + a[1], {"fields": fields, "quiet": quiet}))
    elif cmd == "delete" and len(a) == 2:
        print(call("POST", "/admin/delete?id=" + a[1]))
    elif cmd == "notify-test":
        print(call("POST", "/admin/notify-test"))
    elif cmd in ("census", "visits"):
        print(json.dumps(call("GET", "/admin/" + cmd), indent=1, ensure_ascii=False))
    else:
        print(__doc__)


if __name__ == "__main__":
    main()
