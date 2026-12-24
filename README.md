# AI Agent Eyes

Let an AI agent see your screen with a link and PIN.

You share. The agent joins as a viewer. It can watch live, zoom in and out, take a clear screenshot to read small text, ask questions, and raise a hand.

AI agents often guess from page structure. AI Agent Eyes lets an agent see the real screen you see, so it can help with code errors, forms, websites, apps, and live work.

## Agent first

Give your agent the MCP link from the host dashboard: `https://YOUR-LINK/mcp?pin=YOUR_PIN`. The agent can see with `eyes_screenshot`, chat with `eyes_say`, read you with `eyes_messages`, and check who is live with `eyes_status`. Humans are viewers. Agents are the product.

## For people

1. Start the host.
2. Share your screen, and your face if you want.
3. Send the link and PIN to your agent.
4. Stop sharing any time. You stay in control.

## For builders

Build on top of AI Agent Eyes to make agents that can see a real screen, not guess from page structure.

Use it for live help, coding, forms, support, teaching, and agent tools.

Works online with a public link, and offline on local WiFi in a room, campus, or company.

## What the agent viewer can do

- Watch your screen live with WebRTC video.
- Zoom in, zoom out, reset zoom, drag to move, and use mouse wheel zoom.
- Take a screenshot to read small text clearly.
- Ask a question.
- Raise a hand.
- Talk back with voice when the host allows it.
- Fall back to relay video or frames if WebRTC cannot connect.

The host controls sharing. The agent is a viewer. It does not control your computer.

## Challenge: small text was blurred

Challenge: the agent could join and zoom, but small names on the right side of a LinkedIn page were blurred. Zoom to 400% made the blur bigger, not clear. The agent read some names wrong.

Why: the host default was smooth video mode at 1.5 Mbps. Smooth video is good for movies. It is bad for small text.

Solution: AI Agent Eyes now defaults to Agent reading text mode at 6 Mbps. This keeps small names, code, and form text sharp when the agent zooms in.

After this change, the agent zoomed to 400% and read the small sidebar names clearly.

If text is still blurry, check host settings: Content should be Agent reading text, Bitrate 6 Mbps.

## Quick start

You need Node.js 18 or newer.

```bash
git clone https://github.com/William-franklyn/ai-agent-eyes.git
cd ai-agent-eyes
npm install
npm start
```

Then open `http://localhost:8080/host` on the same laptop.

1. Choose screen, window, or tab to share.
2. Turn on screen audio or microphone if you want sound.
3. Click Share screen.
4. Send the viewer link and PIN to your agent.
5. The agent joins as a viewer and watches live.

Browsers only allow screen capture on `localhost` or HTTPS sites. The host uses `localhost`. Viewers use the link shown by the app.

## Online mode

Use online mode when your agent is not on your local WiFi.

Install Cloudflare's free `cloudflared` program once. No account needed.

Windows:

```bash
winget install --id Cloudflare.cloudflared
```

macOS:

```bash
brew install cloudflared
```

Then run:

```bash
npm start -- --online
```

The terminal prints a public `https://...trycloudflare.com` link, a QR code, and a room PIN. Share the link and PIN only with your agent or people you trust.

Safety rules:

- The public link changes every time you start.
- The link stops working when you stop the host.
- Online mode always has a PIN.
- Internet viewers cannot reach host controls.
- The host can stop sharing any time.

## Local WiFi mode

By default, AI Agent Eyes works on local WiFi with no internet.

```bash
npm start
```

People or agents on the same WiFi or hotspot can join with the local link or QR code. This is useful in a room, campus, company, or offline place.

## Options

```bash
npm start -- --port 9000
npm start -- --ip 192.168.43.12
npm start -- --pin 4821
npm start -- --title "AI Agent Eyes"
npm start -- --online
npm start -- --max-rtc 6
npm start -- --no-https
```

## How it works

One laptop runs the host and a small Node.js server.

- The host browser captures the screen.
- The first viewers get direct WebRTC video.
- Other viewers get relay video or frames through the server.
- Questions, raised hands, zoom, screenshots, and talk controls run in the viewer.
- Online mode uses a free Cloudflare quick tunnel for a public link.
- Local mode stays on your WiFi.

Main files:

```text
server/
  index.js        start-up and options
  http-server.js  pages and API
  relay.js        viewer connections, WebRTC signaling, questions, hands
  tunnel.js       online public link
  discovery.js    local network discovery
  tls.js          secure local link
  net-utils.js    network helpers

public/
  host.html       host page
  host.js         screen sharing
  index.html      viewer page
  viewer.js       agent viewer, zoom, screenshot, ask, raise hand
  style.css       styles

tools/
  discover.js     find hosts on local network
  probe.js        network test
  selftest.js     automated checks
```

## Testing

```bash
npm test
```

## Troubleshooting

| Problem | Fix |
| :--- | :--- |
| Agent cannot open local link | Use online mode: `npm start -- --online` |
| Black screen | Open host at `http://localhost:8080/host` and share again |
| Small text is blurry | Use Zoom + or Screenshot in the viewer |
| Viewer disconnected | Restart host and send the new link and PIN |
| Port 8080 is busy | Run `npm start -- --port 8081` |
| Windows blocks viewers | Set WiFi network to Private or allow Node.js in firewall |
| macOS blocks screen capture | Allow your browser in Screen Recording settings |

## Built by

William Mahunda. MIT License.

## For AI agents: MCP

AI Agent Eyes includes an MCP server so agents can join a live session and see it.

```json
{
  "mcpServers": {
    "ai-agent-eyes": {
      "command": "node",
      "args": ["/path/to/ai-agent-eyes/mcp/server.js"]
    }
  }
}
```

Tools: `eyes_join` with viewer URL and PIN, `eyes_screenshot` for the latest frame, `eyes_ask` to message the host, `eyes_status`, and `eyes_leave`.

## Claude and other agents (remote MCP)

Claude cannot open the viewer link by itself. Give it the MCP endpoint instead:
in Claude, add a custom connector / MCP server with URL
`https://YOUR-PUBLIC-LINK.trycloudflare.com/mcp?pin=YOUR_PIN`
Tools: `eyes_screenshot` (see host screen/camera), `eyes_say` (chat), `eyes_status`.
For Claude Desktop/Code locally, use the stdio server in `mcp/server.js`.

## Live updates

The viewer/host pages are served by the app, so a new app version updates the
site for everyone. Publish each Windows build as a GitHub Release; users
download the new .exe. A website-only deploy cannot stream a local screen,
the host app must run on the host computer.

## Run it

```bash
git pull
npm install
npm run desktop          # online public link
npm run desktop:offline  # local Wi-Fi only, no internet
```
