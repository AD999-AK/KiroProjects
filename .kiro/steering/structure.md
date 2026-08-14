# Project Structure

## Application Files (project root)

```
weather-app/
├── index.html       # Page markup — inputs, error region, forecast table skeleton
├── app.js           # All client-side logic (single file, no modules)
├── style.css        # Minimal styles — layout, error region, forecast table
└── server.ps1       # PowerShell HTTP server (localhost:8080)
```

## Spec & Config

```
.kiro/
├── specs/
│   └── weather-app/
│       ├── requirements.md   # Functional requirements and acceptance criteria
│       ├── design.md         # Architecture, data models, correctness properties
│       ├── tasks.md          # Incremental implementation task list
│       └── .config.kiro      # Spec metadata (specType, workflowType)
├── steering/
│   ├── product.md            # Product summary
│   ├── tech.md               # Tech stack and common commands
│   └── structure.md          # This file
└── hooks/
    └── auto-git-add-commit.kiro.hook
```

## Conventions

- **All app logic lives in `app.js`** — no splitting into modules; keep it flat and readable
- **No build artifacts** — nothing to compile or bundle; the root is also the served directory
- **`server.ps1` serves from its own directory** — keep all app files co-located with the script
- **Test file** (`app.test.js`) lives at the project root alongside the source files
- **`node_modules/`** is gitignored — only added if/when `fast-check` is installed for testing
