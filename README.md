# Asphalon: build your own private messenger

Asphalon is a messenger for iOS and the web, built on the open [Matrix](https://matrix.org) chat protocol. It has:

- chat, voice calls and video calls
- a **built-in VPN browser**: a browser tab whose traffic goes through your own server

This repo has all the code, and this README walks you through running your own copy: your server, your app, your users.

<p>
  <img src="screenshots/01_login.png" width="200" alt="Login screen">
  <img src="screenshots/02_register.png" width="200" alt="Sign-up screen">
  <img src="screenshots/03_language_picker.png" width="200" alt="Language picker">
</p>

## Contents

- [How it fits together](#how-it-fits-together)
- [What's in this repo](#whats-in-this-repo)
- [Part 1: Host the server](#part-1--host-the-server)
- [Part 2: The built-in VPN browser](#part-2--the-built-in-vpn-browser)
- [Part 3: Build the iOS app](#part-3--build-the-ios-app)
- [Known limits](#known-limits)
- [License](#license)

## How it fits together

```mermaid
flowchart LR
  phone["iOS app"] -- "chat (HTTPS)" --> caddy["Caddy<br/>HTTPS"]
  web["Web app"] -- HTTPS --> caddy
  caddy --> synapse["Synapse<br/>Matrix server"] --> db[("PostgreSQL")]
  phone -- "call audio/video" --> turn["coturn<br/>call relay"]
  phone -- "VPN browser" --> proxy["microsocks<br/>SOCKS5 proxy"] --> net(("Internet"))
```

- **Matrix** is an open standard for chat. Accounts, rooms and messages live on a Matrix server, and any Matrix app can talk to it.
- **Synapse** is the Matrix server. It stores accounts and messages in **PostgreSQL**.
- **Caddy** sits in front. It gets free HTTPS certificates from Let's Encrypt and serves the web app.
- **coturn** relays call audio and video when two phones can't connect to each other directly, for example behind mobile-carrier NAT.
- **microsocks** is a tiny proxy server. The app's VPN browser sends its traffic through it.

## What's in this repo

| Folder | What it is |
|---|---|
| `asphalon-mobile/` | iOS app (React Native + TypeScript, native Swift for calls and the VPN browser) |
| `asphalon-client/` | Web app (React + Vite), a fork of [Cinny](https://github.com/cinnyapp/cinny) |
| `packages/asphalon-shared/` | Code shared by the iOS and web apps |
| `asphalon-server/telegram_import/` | Optional tool that imports Telegram chats into Matrix |
| `server/` | Everything you need to host it: `docker-compose.yml`, `Caddyfile`, `.env.example`, `microsocks.service` |

---

## Part 1: Host the server

### 1. Get a server and a domain

You need:

- **A Linux server with a public IP address** and [Docker](https://docs.docker.com/engine/install/) installed. The original Asphalon ran on a Google Cloud VM with Ubuntu 22.04.
- **A domain name.** Create two DNS **A records** pointing to the server's IP:
  - `matrix.example.com`: the Matrix server, used by the apps
  - `chat.example.com`: the web app

  (Replace `example.com` with your domain everywhere in this guide.)

Open these ports in your server's firewall. On Google Cloud that is **VPC network → Firewall**:

| Port | Protocol | Used by |
|---|---|---|
| 80, 443 | TCP | HTTPS (Caddy) |
| 3478 | TCP + UDP | call relay (coturn) |
| 49152–49172 | UDP | call relay media (coturn) |
| 1080 | TCP | VPN browser proxy (microsocks, Part 2) |

### 2. Get the code and fill in your settings

On the server:

```bash
git clone https://github.com/Ochakov64/asphalon.git
cd asphalon/server
cp .env.example .env
nano .env
```

Fill in `.env`:

- `MATRIX_DOMAIN`, `WEB_DOMAIN`: your two domain names
- `PUBLIC_IP`: the server's public IP (the call relay tells phones this address)
- `POSTGRES_PASSWORD`, `TURN_SECRET`: random strings. Make each with `openssl rand -hex 32`

### 3. Create the Matrix server config

```bash
docker compose run --rm synapse generate
```

This creates `server/synapse/homeserver.yaml` plus a signing key. Open the file (it's owned by the container user, so use `sudo nano synapse/homeserver.yaml`) and make two changes.

**a) Use PostgreSQL instead of SQLite.** Replace the `database:` block with this (use your `POSTGRES_PASSWORD`):

```yaml
database:
  name: psycopg2
  args:
    user: synapse
    password: "YOUR_POSTGRES_PASSWORD"
    dbname: synapse
    host: postgres
    cp_min: 5
    cp_max: 10
```

**b) Add these lines at the end** (use your domain and your `TURN_SECRET`):

```yaml
public_baseurl: "https://matrix.example.com/"

# The app signs people up with just a username and password.
enable_registration: true
enable_registration_without_verification: true

# Only your own users. Talking to other Matrix servers is switched off.
federation_domain_whitelist: []

# Calls: Synapse hands each app short-lived login details for the relay.
turn_uris:
  - "turn:matrix.example.com:3478?transport=udp"
  - "turn:matrix.example.com:3478?transport=tcp"
turn_shared_secret: "YOUR_TURN_SECRET"
turn_user_lifetime: 86400000
```

> Open sign-up means anyone who finds your server can make an account. That's fine to start with. Synapse's docs cover [captchas and registration tokens](https://element-hq.github.io/synapse/latest/usage/configuration/config_documentation.html#registration) if you need to lock it down.

### 4. Build the web app

The web app is static files that Caddy serves. Build them once (on the server, or on your computer and copy `asphalon-client/dist/` over). You need [Node.js 20+](https://nodejs.org).

First point the web app at your server. From the repo root:

```bash
sed -i 's/matrix\.example\.com/matrix.YOURDOMAIN.com/' asphalon-client/config.json
```

(On macOS use `sed -i ''` instead of `sed -i`.) Then build:

```bash
cd packages/asphalon-shared && npm install && npm run build && cd ../..
cd asphalon-client && npm install && npm run build && cd ..
```

### 5. Start everything

```bash
cd server
docker compose up -d
```

Check that it works:

```bash
curl https://matrix.example.com/_matrix/client/versions   # prints a list of versions
```

Then open `https://chat.example.com` in a browser and create an account.

### 6. Make yourself an admin

```bash
docker compose exec synapse register_new_matrix_user -c /data/homeserver.yaml -a http://localhost:8008
```

Admins see an **Admin** screen in the app (Settings) and the web app, where they can list, ban and promote users. It uses Synapse's [admin API](https://element-hq.github.io/synapse/latest/usage/administration/admin_api/).

---

## Part 2: The built-in VPN browser

### How it works

The app has a **Browser** tab. It looks like a normal mini browser, but every page, image and script it loads is fetched **through your own server**. Websites see your server's IP address instead of the phone's, and a network that blocks certain sites only sees a connection to your server.

```mermaid
flowchart LR
  tab["Browser tab<br/>(WKWebView)"] -- "SOCKS5, user + password" --> proxy["microsocks<br/>on your server"] --> site["website"]
  other["Rest of the phone"] --> site2["internet (direct)"]
```

How it's built:

1. `asphalon-mobile/src/app/screens/BrowserScreen.tsx` draws the tab (address bar, back/forward) and embeds a native view called `ProxiedWebView`.
2. That native view is `asphalon-mobile/ios/AsphalonMobile/ProxiedWebViewManager.swift`. It creates Apple's `WKWebView` (the engine behind Safari) and, before loading anything, gives it its own proxy:

   ```swift
   var proxy = ProxyConfiguration(socksv5Proxy: NWEndpoint.hostPort(host: host, port: port))
   proxy.applyCredential(username: proxyUser, password: proxyPassword)
   config.websiteDataStore.proxyConfigurations = [proxy]
   ```

   `proxyConfigurations` was added in **iOS 17**. It routes only this web view's traffic, so the app needs no VPN profile and no system permission prompt, and the rest of the phone is unaffected.
3. On the server, **microsocks** accepts the SOCKS5 connection, checks the username and password, and opens the real connection to the website.

### Set it up

**On the server** (the Matrix server is fine, or any other VM):

```bash
sudo apt update && sudo apt install -y build-essential git
git clone https://github.com/rofl0r/microsocks.git
cd microsocks && make && sudo cp microsocks /usr/local/bin/
```

Pick a password, put it in `server/microsocks.service` (replace `CHANGE_ME`), then:

```bash
sudo cp server/microsocks.service /etc/systemd/system/
sudo systemctl enable --now microsocks
```

Make sure TCP port **1080** is open in the firewall. Test it from your computer. It should print the server's IP, not yours:

```bash
curl -x socks5h://asphalon:YOUR_PASSWORD@YOUR_SERVER_IP:1080 https://ifconfig.me
```

**In the app**, set the same values at the top of `asphalon-mobile/ios/AsphalonMobile/ProxiedWebViewManager.swift`:

```swift
private let proxyHost = "YOUR_SERVER_IP"
private let proxyPort: UInt16 = 1080
private let proxyUser = "asphalon"
private let proxyPassword = "YOUR_PASSWORD"
```

### Limits of this design

- **iOS 17 or newer only.** On older iOS the code skips the proxy, and the browser connects directly.
- **SOCKS5 does not encrypt.** HTTPS websites stay encrypted end to end. But plain-HTTP pages, and the proxy username and password, cross the network between the phone and your server unencrypted.
- **The password is built into the app**, so anyone who has the app file can pull it out. Treat it as a speed bump against strangers using your proxy, not as a secret.

---

## Part 3: Build the iOS app

You need a Mac with [Xcode](https://developer.apple.com/xcode/) (iOS 17 SDK or newer), [Node.js 20+](https://nodejs.org), Ruby with Bundler (for CocoaPods), and an Apple developer account to run on a real phone.

### 1. Point the app at your server

From the repo root, replace the placeholder domain in the app code with yours:

```bash
grep -rl 'example\.com' asphalon-mobile/src asphalon-mobile/ios | xargs sed -i '' 's/matrix\.example\.com/matrix.YOURDOMAIN.com/g; s/sygnal\.example\.com/sygnal.YOURDOMAIN.com/g'
```

Also set your proxy details in `ProxiedWebViewManager.swift` ([Part 2](#set-it-up)). If you want your own contact address in the app, replace `support@example.com` in `LoginScreen.tsx` and `HelpScreen.tsx`.

### 2. Install

```bash
cd packages/asphalon-shared && npm install && npm run build && cd ../..
cd asphalon-mobile
npm install
cd ios && bundle install && bundle exec pod install && cd ..
```

### 3. Sign and run

1. Open `asphalon-mobile/ios/AsphalonMobile.xcworkspace` in Xcode (the **.xcworkspace**, not .xcodeproj).
2. Select the **AsphalonMobile** target → **Signing & Capabilities** → pick your **Team**, and change the **Bundle Identifier** from `com.asphalon.mobile` to your own (for example `com.yourname.messenger`).
3. Start the JavaScript bundler in a terminal: `npm start` (inside `asphalon-mobile`).
4. Plug in your iPhone, select it in Xcode, and press **Run**.

Sign in with the account you created in Part 1, or create a new one from the app.

### Optional: ring the phone for incoming calls

When the app is closed, iOS only shows an incoming call if your server sends a VoIP push through Apple. That needs a small push gateway called **Sygnal** and an Apple push key. Follow `asphalon-mobile/docs/VOIP_PUSH_SETUP.md` (or run `asphalon-mobile/scripts/deploy-sygnal.sh` on the server). Then change the app IDs `com.asphalon.mobile` / `com.asphalon.mobile.voip` in `asphalon-mobile/src/app/push/registerPusher.ts` to your bundle identifier.

---

## Known limits

- **iOS messages are not end-to-end encrypted yet.** The iOS app tries to start Matrix encryption (`src/app/crypto/initE2EE.ts`), but the Rust crypto module (WebAssembly) is not bundled for React Native, so it falls back to sending messages unencrypted. They still travel over HTTPS, but the server can read them. The web app (Cinny) does encrypt.
- **Calls** are encrypted by WebRTC itself (DTLS-SRTP), whether they go direct or through the relay.
- **The VPN browser** has the limits listed in [Part 2](#limits-of-this-design).
- **iOS only.** The VPN browser and call push code are iOS Swift. An `android/` folder exists, but this guide covers iOS only.

## License

The web app in `asphalon-client/` is a fork of [Cinny](https://github.com/cinnyapp/cinny) and stays under the **GNU AGPL-3.0** (`asphalon-client/LICENSE`).
