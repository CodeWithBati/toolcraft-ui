# Dynamic Data for Non-Technical Users — Code Challenge

## The Problem

Low-code tools like Retool use template syntax (`{{input.value}}`) to bind dynamic data. This works well for developers but creates a wall for non-technical users — they don't think in variables and expressions. The goal is to find a simpler mental model.

## My Approach

I looked at patterns non-technical users already understand:

- **@mentions in Slack/Teams** — you type normal text, then pick a person from a menu. The person appears as an inline chip you can't accidentally break.
- **Mail merge in Google Docs** — you write a letter and insert field placeholders that get replaced with real data.
- **Tag inputs in email** — the "To" field mixes typed text with contact pills in one seamless input.

The common thread: **users never write code**. They type natural text and use simple menus to insert references to live data. The references are visually distinct (colored pills) but sit inline with the text so the whole thing reads as one sentence.

## How It Works

The prototype has two areas:

**Left — Preview + Inputs**
A live preview shows the final output. Below it are the input fields (Name, Age) where users enter data. As they type, the preview updates instantly.

**Right — Settings Panel**
Two sections let users configure behavior without code:

### 1. Text Content (Inline Editor)

A single `contentEditable` field where users type freely. Pressing **"+ Insert field"** drops a colored pill (e.g. `Name`, `Age`) into the text at the end. The pill sits inline — the whole thing reads as one continuous string like `Hello, [Name]!`.

- **Backspace deletes pills naturally** — no separate remove step, it behaves exactly like deleting a character.
- **Click a pill** to open a format popover. Format options are context-aware:
  - **Text fields** (Name): UPPERCASE, lowercase, Capitalize
  - **Number fields** (Age): Bold, Blue/Green/Red color, Highlighted, Large — visual styles that make sense for numbers like age
- **Combining values** happens naturally — just insert multiple pills with text between them: `Hello, [Name], you are [Age] years old!`

### 2. Per-Field Visibility Rules

Instead of one global show/hide toggle, conditions target individual fields:

- Click **"+ Add condition"** to create a rule like: *Show **Name** when it **is filled in***
- Each field can have at most one condition — once Name has a rule, it's removed from the dropdown so there are no duplicates
- When a condition evaluates to false, that field's value is cleanly removed from the output (not struck through or faded — just gone)
- Multiple conditions coexist: you can hide Name when empty AND hide Age when less than 18, independently

Available conditions: *is filled in*, *is empty*, *equals*, *is greater than*, *is less than*.

## Why This Is Better

| Traditional (Retool-style) | This Prototype |
|---|---|
| `Hello, {{input1.value}}!` | Type `Hello, ` → click Insert → pick Name → type `!` |
| User must know variable names | User picks from a menu of labeled fields |
| Syntax errors break things | Pills are atomic — can't be half-deleted |
| Formatting requires code (`toUpperCase()`) | Click pill → pick from a dropdown |
| Conditional logic requires ternary expressions | Natural-language rule builder: "Show Name when it is filled in" |

The core insight: **replace syntax with selection**. Users never type a variable name, never write an expression, never see a curly brace. Every dynamic behavior is achieved through clicking, picking, and typing plain text.

## Running the Prototype

```bash
npm install
npm run dev
```

## Tech Stack

- React 19 + Vite
- No external UI libraries — plain CSS
- Single component (`App.jsx`) for simplicity
