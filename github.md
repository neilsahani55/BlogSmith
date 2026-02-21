# Publishing Blogsmith AI to GitHub

This guide explains exactly how to upload this project to your GitHub account and keep it clean and secure.

Repository details you provided:
- **Name**: `BlogSmith`
- **Owner**: `neilsahani55`
- **Remote URL**: `https://github.com/neilsahani55/BlogSmith.git`

---

## 1. Files to Include vs. Exclude

### Always include

Include all source and configuration files:
- `package.json`, `package-lock.json`
- `tsconfig.json`, `next.config.ts`, `tailwind.config.ts`, `postcss.config.mjs`
- `.eslintrc.json`, `.gitignore`, `components.json`, `apphosting.yaml`
- `README.md`, `github.md`, `structure.txt`
- `src/**` (everything inside the `src` folder)

These are required for other people (and future you) to install, run, and understand the project.

### Always exclude (already covered by .gitignore)

These should **not** be committed:
- `node_modules/`
- `.next/`
- `build/`, `out/`
- `*.tsbuildinfo`
- Any `.env*` files:
  - `.env.local`
  - `.env.development`, `.env.production`, etc.
- Local logs:
  - `firebase-debug.log`, `firestore-debug.log`
  - Any temporary log files (`npm-debug.log*`, `yarn-error.log*`, etc.)

The `.gitignore` file in this project already ignores these, as long as you do not manually force-add them with `git add -f`.

### Sensitive runtime artifacts

Do **not** commit:
- `.env.local` – contains your real API keys.
- `prompt-feedback-log.json` – local feedback log written at runtime (if present).

If any of these appear in `git status`, remove them from the index:

```bash
git rm --cached .env.local prompt-feedback-log.json
```

and ensure they are listed in `.gitignore`.

---

## 2. One-Time Setup on GitHub

1. Sign in to GitHub (`https://github.com`).
2. Click the **+** button in the top bar → **New repository**.
3. Create the repository:
   - **Repository name**: `BlogSmith`
   - **Description**: something like *AI-powered text and screenshot to image-prompt generator*.
   - **Visibility**: Public or Private (your choice).
   - Do **not** initialize with a README, `.gitignore`, or LICENSE (we already have those locally).
4. Click **Create repository**.

You will now see instructions from GitHub on how to add an existing project. We’ll follow that flow next.

---

## 3. Local Git Initialization

In your local machine, open a terminal in the project folder:

```bash
cd c:\Users\Graphic\Documents\ai_image_prompt
```

Initialize Git (only once for this project):

```bash
git init
git branch -M main
```

Set your identity (global or per-project, if not already configured):

```bash
git config user.name "Neel Sahani"
git config user.email "neilsahani55@gmail.com"
```

Add the GitHub remote:

```bash
git remote add origin https://github.com/neilsahani55/BlogSmith.git
```

You can verify the remote with:

```bash
git remote -v
```

---

## 4. First Commit: What to Add

Check what Git sees:

```bash
git status
```

You should see untracked files like:
- `package.json`, `README.md`, `github.md`, `structure.txt`
- `src/…`
- Configuration files (`tsconfig.json`, `next.config.ts`, etc.)

Before adding files, make sure:
- `.env.local` exists but is **not** tracked.
- `prompt-feedback-log.json` (if it exists) is not tracked.

If they appear under “Untracked files” and you don’t want to commit them:

```bash
echo .env.local >> .gitignore
echo prompt-feedback-log.json >> .gitignore
git rm --cached .env.local prompt-feedback-log.json 2> NUL || true
```

Now stage the safe files:

```bash
git add .
```

Double-check staged changes:

```bash
git status
```

Ensure no `.env*` or runtime log files are in the “Changes to be committed” list.

Create the first commit:

```bash
git commit -m "Initial commit: Blogsmith AI project"
```

---

## 5. Push to GitHub

Push the `main` branch to your remote repository:

```bash
git push -u origin main
```

If prompted, log in using:
- A **personal access token (PAT)** (recommended) or
- GitHub Desktop / Git Credential Manager UI.

Once done, reload `https://github.com/neilsahani55/BlogSmith` in your browser and you should see:
- `README.md` as the main documentation.
- The `src` folder and configuration files.
- No `.env.local`, `node_modules`, or `.next`.

---

## 6. Ongoing Development Workflow

When you make changes:

1. Check status:
   ```bash
   git status
   ```
2. Run tests and checks (optional but recommended):
   ```bash
   npm run lint
   npm run typecheck
   npm run build
   ```
3. Stage and commit:
   ```bash
   git add .
   git commit -m "Describe your change here"
   ```
4. Push:
   ```bash
   git push
   ```

---

## 7. Tagging Releases (Optional)

If you want to cut a stable version:

```bash
git tag -a v1.0.0 -m "First public release"
git push origin v1.0.0
```

You’ll then see the tag under the **Releases** section on GitHub.

---

## 8. Summary

- Use `.gitignore` to keep secrets and build artifacts out of Git.
- Commit:
  - All `src` files, configs, `README.md`, `github.md`, `structure.txt`, and `LICENSE`.
- Do **not** commit:
  - `.env.local`, `prompt-feedback-log.json`, `node_modules`, `.next`, build outputs.
- Use the provided remote URL:
  - `https://github.com/neilsahani55/BlogSmith.git`

Following these steps will give you a clean, professional GitHub repository for your project. 
