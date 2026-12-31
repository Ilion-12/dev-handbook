---
title: "3. Git & GitHub: Commits, Pulls & Pull Requests"
description: "Track changes locally with Git, sync updates from GitHub, and propose edits cleanly with a pull request."
order: 4
stage: "Learn Now"
track: "core"
duration: "25 min"
goal: "You will create a local branch, record a commit, push your branch to GitHub, and open a pull request."
prerequisites:
  - "Completed Setup, Files, Terminal & Your First Program"
  - "Git installed (git --version) and a free GitHub account"
nextLesson:
  title: "4. Reading Errors, Debugging & Your First Test"
  href: "/start-here/debugging-and-testing"
relatedRefs:
  - title: "Git Essentials & Branching Cheatsheet"
    href: "/reference/git-cheatsheet"
  - title: "GitHub CLI (gh) Daily Workflows"
    href: "/reference/github-cli-guide"
  - title: "I'm Stuck: Git push rejected"
    href: "/stuck/git-push-rejected"
keywords:
  - git
  - github
  - commit
  - branch
  - pull request
  - pull
  - push
  - version control
---

## Branch, commit, and push your change

Run these shared Git commands inside a cloned repository to safely edit `README.md` without risking `main`:

```bash
# 1. Start from the latest main (Local + GitHub)
git switch main
git pull origin main

# 2. Create a side branch on your computer (Local)
git switch -c docs/add-setup-note

# 3. Stage and record your edit as a snapshot (Local)
git status -sb
git add README.md
git commit -m "docs: add local setup instructions"

# 4. Push your branch to GitHub (Local -> GitHub)
git push -u origin docs/add-setup-note
```

**What `git status -sb` looks like before and after staging:**

```text
# Before git add README.md (red M = modified, not staged yet)
## docs/add-setup-note
 M README.md

# After git add README.md (green M = staged for your next commit)
## docs/add-setup-note
M  README.md
```

**Expected push output:** Git prints `* [new branch] docs/add-setup-note -> docs/add-setup-note` and gives you a direct link to open a pull request.

## Practice creating and editing a repo in your chosen shell

Use the **Terminal shell** switch above to copy the right folder-creation and file-writing commands for your OS:

<div class="shell-block" data-shell-block>
  <div class="shell-block-head">
    <div class="shell-block-meta">
      <strong data-shell-active-label>Windows PowerShell</strong>
      <span>Initialize a local practice repo and write README.md</span>
    </div>
    <button type="button" class="shell-copy-btn" data-shell-copy aria-label="Copy shell command">Copy</button>
  </div>
  <pre data-shell-pane="powershell"><code>mkdir git-practice; Set-Location git-practice
git init -b main
Set-Content -Path README.md -Value "# My Practice Repo"
git add README.md
git commit -m "chore: initialize practice repository"</code></pre>
  <pre data-shell-pane="bash" hidden><code>mkdir -p git-practice && cd git-practice
git init -b main
printf "# My Practice Repo\n" > README.md
git add README.md
git commit -m "chore: initialize practice repository"</code></pre>
</div>

Now create a feature branch, append one line to `README.md`, commit it, and view your commit graph:

<div class="shell-block" data-shell-block>
  <div class="shell-block-head">
    <div class="shell-block-meta">
      <strong data-shell-active-label>Windows PowerShell</strong>
      <span>Edit on a feature branch and check git log</span>
    </div>
    <button type="button" class="shell-copy-btn" data-shell-copy aria-label="Copy shell command">Copy</button>
  </div>
  <pre data-shell-pane="powershell"><code>git switch -c docs/add-goals
Add-Content -Path README.md -Value "Goal: Practice branches and pull requests."
git add README.md
git commit -m "docs: add learning goals to README"
git log --oneline --decorate -n 2</code></pre>
  <pre data-shell-pane="bash" hidden><code>git switch -c docs/add-goals
printf "Goal: Practice branches and pull requests.\n" >> README.md
git add README.md
git commit -m "docs: add learning goals to README"
git log --oneline --decorate -n 2</code></pre>
</div>

**Expected `git log` output:**

```text
a4f91c2 (HEAD -> docs/add-goals) docs: add learning goals to README
9e210b8 (main) chore: initialize practice repository
```

## Push your branch to GitHub and open a pull request

Once your branch is on GitHub, propose merging it into `main` using either the GitHub website (**Compare & pull request**) or the GitHub CLI:

```bash
gh pr create --fill
```

Here is what each term means and where it happens:

| Term | Where it runs | Plain-English meaning |
| :--- | :--- | :--- |
| **Commit** | Local Git | A named snapshot of your staged files (`git commit`). |
| **Branch** | Local Git | An isolated timeline (like `docs/add-setup-note`) so `main` stays clean while you experiment. |
| **Push / Pull** | Local ↔ GitHub | Uploads your local commits (`git push`) or downloads updates from GitHub (`git pull`). |
| **Pull Request (PR)** | On GitHub | A review page proposing to merge your feature branch into `main`. |

<details>
<summary>First time using Git on this computer? Set your name and email once</summary>

```bash
# Works in both PowerShell and Bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

</details>

## Common mistake: forgetting to stage edits before committing

If you edit `README.md` and run `git commit -m "..."` without `git add README.md`, Git prints `nothing added to commit` and saves nothing. Always check `git status -sb` right before committing.

> Hit `rejected — non-fast-forward` when pushing? Never force-push `main` — follow [I'm Stuck: Git push rejected](/stuck/git-push-rejected).

## Try a small variation

Inside your `git-practice` repo, switch back to `main` (`git switch main`), confirm `README.md` only has one line on `main`, then switch back to `docs/add-goals` and watch your second line return cleanly.

<details>
<summary>Hint (try before peeking at the solution)</summary>

Run `git switch main`, check the file contents (`Get-Content README.md` in PowerShell or `cat README.md` in Bash), then run `git switch docs/add-goals` and inspect it again.

</details>

<details>
<summary>Solution</summary>

<div class="shell-block" data-shell-block>
  <div class="shell-block-head">
    <div class="shell-block-meta">
      <strong data-shell-active-label>Windows PowerShell</strong>
      <span>Compare README.md across branches</span>
    </div>
    <button type="button" class="shell-copy-btn" data-shell-copy aria-label="Copy shell command">Copy</button>
  </div>
  <pre data-shell-pane="powershell"><code>git switch main
Get-Content README.md
git switch docs/add-goals
Get-Content README.md</code></pre>
  <pre data-shell-pane="bash" hidden><code>git switch main
cat README.md
git switch docs/add-goals
cat README.md</code></pre>
</div>

**Expected output:** `main` prints only `# My Practice Repo`; `docs/add-goals` prints both lines.

</details>

## Where to go deeper

- [GitHub Skills — Introduction to GitHub](https://skills.github.com/) — Best interactive sandbox for practicing branches, PRs, and merges.
- [MIT Missing Semester (2026) — Version Control and Git](https://missing.csail.mit.edu/2026/version-control/) — Best explanation of Git's commit graph under the hood.
- [Reference: Git Essentials & Branching Cheatsheet](/reference/git-cheatsheet) — Keep handy for daily commands and safe undo steps.
