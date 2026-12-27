"""Writes public/github-activity.json: the latest public work on github.com/sanath-upadhya,
for the "Lately on GitHub" strip on the home page. Also writes the number of pull requests
merged in this site's own repo into the "Built with AI" page, between the tags of its
<span data-merged-count>.

Usage: python3 design/build-github-activity.py OUT_FILE COUNT_PAGE [--dry-run]

Run every day by .github/workflows/github-activity.yml. It reads only public data: public,
non-fork, non-archived repos owned by the account, and in each the latest commit that the
account itself made or merged (a merged pull request shows its title; bot commits are left
out). Any failed request stops the run with an error before anything is written, so both files
keep their last good data. A file is only rewritten when its content changes, so a quiet day
makes no commit.
Set GITHUB_TOKEN to raise the API rate limit; nothing private is read either way.

main is protected, so the workflow puts the new data in a pull request from BOT_BRANCH for me to
merge. Those pull requests, and the merge commits they leave, are left out of both numbers here,
or every merge would show up on the strip and raise the count, and start another refresh."""
import json, os, re, sys, urllib.error, urllib.request

USER = "sanath-upadhya"
SITE_REPO = f"{USER}/personal-website"   # the repo whose merged pull requests are counted
COUNT = re.compile(r"(<span data-merged-count>)\d+(</span>)")
SHOW = 5          # repos on the strip
LOOK_AT = 12      # most recently pushed repos to check for a commit by USER
API = "https://api.github.com"
BOT_BRANCH = "bot/github-activity"      # the workflow's own data pull requests come from here
BOT_TITLE = "Refresh GitHub activity"   # their title and commit message


def get(path):
    req = urllib.request.Request(API + path, headers={
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "sanathupadhya.com-github-activity",
    })
    token = os.environ.get("GITHUB_TOKEN")
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.load(r)


def clip(text, n):
    text = " ".join((text or "").split())
    return text if len(text) <= n else text[: n - 1].rstrip() + "\u2026"


def github_url(url):
    if not isinstance(url, str) or not url.startswith(f"https://github.com/{USER}/"):
        raise ValueError(f"unexpected link: {url!r}")
    return url


def latest_own_commit(full_name):
    try:
        commits = get(f"/repos/{full_name}/commits?per_page=30")
    except urllib.error.HTTPError as e:
        if e.code == 409:       # an empty repo has no commits
            return None
        raise
    for c in commits:
        logins = {((c.get(k) or {}).get("login") or "").lower() for k in ("author", "committer")}
        if USER not in logins:
            continue
        lines = [l.strip() for l in c["commit"]["message"].splitlines() if l.strip()]
        if not lines:
            continue
        message = lines[0]
        if len(c.get("parents") or []) > 1:
            # A merged pull request: show its title (the line after "Merge pull request ...").
            if not message.startswith("Merge pull request") or len(lines) < 2:
                continue
            message = lines[1]
        if message.startswith(BOT_TITLE):   # merging the workflow's own data refresh
            continue
        return {
            "message": clip(message, 90),
            "url": github_url(c["html_url"]),
            "date": c["commit"]["committer"]["date"],
        }
    return None


def build():
    repos = get(f"/users/{USER}/repos?type=owner&sort=pushed&per_page=100")
    public = [r for r in repos
              if r.get("private") is False and r.get("visibility") == "public"
              and not r.get("fork") and not r.get("archived") and not r.get("disabled")
              and (r.get("owner") or {}).get("login", "").lower() == USER]
    out = []
    for r in public[:LOOK_AT]:
        commit = latest_own_commit(r["full_name"])
        if not commit:
            continue
        out.append({
            "name": r["name"],
            "url": github_url(r["html_url"]),
            "description": clip(r.get("description"), 120),
            "language": r.get("language") or "",
            "commit": commit,
        })
    out.sort(key=lambda x: x["commit"]["date"], reverse=True)
    out = out[:SHOW]
    if not out:
        raise SystemExit("no public repos with a commit by the account; keeping the old file")
    return {"user": USER, "profile": f"https://github.com/{USER}", "repos": out}


def merged_count():
    total, page = 0, 1
    while True:
        pulls = get(f"/repos/{SITE_REPO}/pulls?state=closed&per_page=100&page={page}")
        total += sum(1 for p in pulls if p.get("merged_at")
                     and (p.get("head") or {}).get("ref") != BOT_BRANCH)
        if len(pulls) < 100:
            break
        page += 1
    if not total:
        raise SystemExit("no merged pull requests found; keeping the old files")
    return total


def write_if_changed(path, text):
    try:
        with open(path, encoding="utf-8") as f:
            if f.read() == text:
                print("no change to", path)
                return
    except FileNotFoundError:
        pass
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        f.write(text)
    os.replace(tmp, path)
    print("updated", path)


def main():
    args = [a for a in sys.argv[1:] if a != "--dry-run"]
    if len(args) != 2:
        raise SystemExit(__doc__)
    out_file, count_page = args
    text = json.dumps(build(), indent=2, ensure_ascii=False) + "\n"
    count = merged_count()
    with open(count_page, encoding="utf-8") as f:
        page, found = COUNT.subn(rf"\g<1>{count}\g<2>", f.read())
    if found != 1:
        raise SystemExit(f"{count_page} should have exactly one <span data-merged-count>")
    if "--dry-run" in sys.argv:
        print(text, end="")
        print("merged pull requests:", count)
        return
    write_if_changed(out_file, text)
    write_if_changed(count_page, page)


if __name__ == "__main__":
    main()
