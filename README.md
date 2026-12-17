# Timberline

A snowy-night iMessage client for your own BlueBubbles server. Runs on Kubuntu (and other Debian-based systems) and Windows.

## Install

- **Kubuntu:** `sudo apt install ./timberline_0.2.0_amd64.deb`
- **Windows:** run `Timberline Setup 0.2.0.exe`. It isn't code-signed, so SmartScreen will warn: More info, then Run anyway.

Then enter the server address and password shown in BlueBubbles Server on your Mac. Closing the window keeps the app
in the tray so notifications still arrive. Quit from the tray icon.

Replies, tapbacks, edits, undo send, typing, read receipts, and new group chats need BlueBubbles' Private API turned on.
Everything else works without it.

BlueBubbles sends its password with every request. Over anything but your home network, use Tailscale or an https address.

## Looks

Click a person's name at the top of a conversation and choose **Change Look…** to set their background and message style, or
use **Appearance** at the bottom of the list for everyone else. Add your own photos there too; they stay on this computer.

## Develop

| Command | What it does |
|---|---|
| `npm start` | Run the app |
| `npm run mock` | Fake server on `localhost:4321`, password `demo` |
| `npm test` | Unit tests |
| `npm run smoke` | Drive the real app against the fake server and save screenshots |
| `npm run dist:linux` / `npm run dist:win` | Build the installers into `dist/` |

`src/main` holds the window, saved login, and server connection. `src/renderer` is the interface. The page never sees the
server password: attachments load through a private `bb://` address that the main process fills in.
Built-in backgrounds and message styles are listed in `looks.js`, and the styles are drawn in `themes.css`.
