# Atelier for Raycast

Official thin MIT-licensed Raycast extension for **Atelier OS**. Capture tasks, memos, and bookmarks, search your primary workspace, inspect Today's Cockpit & Ideal Week frames, launch Focus Sprints with Aperture optical depth-of-field, and open your Content Pipeline, Reading Room, and Profile Stats directly from Raycast.

## Architecture & Privacy

- **Thin API Client:** All commands communicate exclusively with the stateless Atelier Cloud Gateway (`https://atelier.irakozehornet.com`) via OAuth 2.0 PKCE (`https://shop.irakozehornet.com`) or your local **Atelier Hub** loopback daemon (`http://127.0.0.1:47821`).
- **Zero Server Note Storage:** Atelier servers never persist user notes, tasks, bookmarks, highlights, or vault files. Captures are routed directly to your chosen primary workspace (Notion, Obsidian via Atelier Hub, Evernote, Logseq, Joplin, SiYuan, Apple Notes, Bear, Capacities, Craft, Todoist, or Google Calendar).
- **Privacy Policy:** `https://atelier.irakozehornet.com/privacy`
- **Support:** `https://atelier.irakozehornet.com/support`

## Commands

| Command | Module | Description |
|---|---|---|
| **Quick-Add Task** | Tasks & Calendar | Send natural-language tasks to your primary workspace |
| **Quick Memo** | Memos | Capture timestamped notes and tags |
| **Save Bookmark** | Bookmarks & Flows | Save URLs with collection and tags |
| **Search Workspace** | Universal Search | Search tasks, memos, books, bookmarks, content, and gallery |
| **Today's Cockpit & Ideal Week** | Home & Planner | View Daily Intention, Next Moves, and Ideal Week frames |
| **Start Focus Sprint / Aperture** | Focus & Aperture | Start a focus sprint timer and toggle Aperture presets |
| **Open Content Pipeline** | Content | Browse Idea, Script, Production, and Published pieces |
| **Open Reading Room** | Books & Reader | Inspect reading progress, highlights, and open the Reading Room |
| **Open Profile Stats** | Profile, Gallery & Hub | View studio streak, 7-day metrics, gallery boards, and local Hub vitals |
| **Configure Primary Workspace** | Settings | Switch workspaces, manage OAuth PKCE sign-in, or check Hub health |

## Store Reviewer Demo Mode

Enable **Reviewer Demo Mode** in Extension Preferences (or toggle it inside **Configure Primary Workspace**) to test every command offline with deterministic sample data without creating an account.

## Local Tests

```bash
node --test test/*.test.mjs
```
