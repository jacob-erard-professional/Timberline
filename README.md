# Timberline

A snowy-night iMessage client for your own BlueBubbles server. Runs on Kubuntu (and other Debian-based systems) and Windows.

## Install

- **Kubuntu:** `sudo apt install ./timberline_0.5.1_amd64.deb`
- **Windows:** run `Timberline Setup 0.5.1.exe`. It isn't code-signed, so SmartScreen will warn: More info, then Run anyway.

Then enter the server address and password shown in BlueBubbles Server on your Mac. Closing the window keeps the app
in the tray so notifications still arrive. Quit from the tray icon.

Replies, tapbacks, edits, undo send, typing, read receipts, and new group chats need BlueBubbles' Private API turned on.
Everything else works without it.

BlueBubbles sends its password with every request. Over anything but your home network, use Tailscale or an https address.

## Keyboard shortcuts

| Keys | Does |
|---|---|
| Ctrl+L or Ctrl+F | Search conversations |
| Ctrl+T or Ctrl+N | New message |
| Ctrl+[ / Ctrl+] | Open the conversation above / below |
| Ctrl+, | Settings |

## Looks

The **gear** above the conversation list (or Ctrl+,) opens Settings. Pick one of 58 themes for the whole app from its folder
(Nature, Space, Cute, Cozy, Retro, Dark, Holidays) or by searching. Each brings its own background, message style and floating effect, and
you can swap any of them.

To give one person their own background, message style and effect, click their name at the top of the conversation and choose
**Change Look…**. You can add your own photos in both places; they stay on this computer.

### Space photos

The Space themes use real photos from NASA's image library:

| Theme | Photo | Credit |
|---|---|---|
| Sombrero Galaxy | Messier 104, Hubble (PIA15226) | NASA/STScI/AURA |
| Moon Base | Earthset from Artemis II's lunar flyby (art002e021278) | NASA |
| Mars Sunset | Sunset in Gale Crater, Curiosity (PIA19400) | NASA/JPL-Caltech/MSSS/Texas A&M Univ. |
| Saturn | Backlit Saturn, Cassini (PIA14934) | NASA/JPL-Caltech/Space Science Institute |
| Crab Nebula | Hubble mosaic of the Crab Nebula | NASA, ESA, J. Hester and A. Loll (Arizona State University) |
| Milky Way | The Milky Way over the aurora, from the ISS (iss072e574663) | NASA/Don Pettit |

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
Themes, backgrounds, message styles and effects are listed in `looks.js`. The first seven themes' colors are in `themes.css`.
The rest are data in `palettes.js`, painted with the pieces in `art.js`; to add one, add an entry there.
