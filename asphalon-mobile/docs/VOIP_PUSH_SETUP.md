# VoIP Push Setup Guide

## Part 1: Apple Developer Portal (Your Action Required)

### 1.1 Enable Capabilities
1. Go to **Apple Developer** → **Certificates, Identifiers & Profiles**
2. Select **Identifiers** → choose `com.asphalon.mobile`
3. Check the following capabilities:
   - ✅ **Push Notifications**
   - ✅ **Voice over IP**
   - ✅ **Background Modes** (will auto-select: voip, audio, fetch, remote-notification)

### 1.2 Create VoIP Services Certificate
1. Go to **Certificates** → **+** → select **VoIP Services Certificate**
2. Choose your App ID (`com.asphalon.mobile`)
3. Download the `.cer` file
4. Convert to `.p8`:
```bash
# Save the .cer as AppleVoIPCert.cer, then:
openssl x509 -in AppleVoIPCert.cer -inform DER -out temp.pem
openssl pkcs8 -topk8 -inform PEM -outform PEM -in temp.pem -nocrypt -out voip_key.p8
rm temp.pem
```

### 1.3 Get Your Key Details
From the certificate details page, note:
- **Key ID** (e.g., `ABC123DEF456`)
- **Team ID** (visible in top-right of Developer account, format: `ABCD123456`)

## Part 2: Sygnal Server Deployment (Your Server)

### 2.1 Upload Certificates
SSH to `matrix.example.com` and:
```bash
sudo mkdir -p /etc/sygnal
sudo cp voip_key.p8 /etc/sygnal/
sudo chmod 600 /etc/sygnal/voip_key.p8
```

### 2.2 Create Regular APNs Certificate (Optional but Recommended)
Follow the same process as 1.2 but select **Apple Push Notification service SSL (Sandbox & Production)** instead.

### 2.3 Deploy Sygnal with Docker

On your server, create `docker-compose.yml`:
```yaml
version: '3'
services:
  sygnal:
    image: matrixdotorg/sygnal:latest
    ports:
      - "127.0.0.1:8765:8765"
    volumes:
      - /etc/sygnal/sygnal.yaml:/etc/sygnal/sygnal.yaml:ro
      - /etc/sygnal/voip_key.p8:/etc/sygnal/voip_key.p8:ro
    environment:
      - SYGNAL_CONFIG=/etc/sygnal/sygnal.yaml
    restart: always
```

Create `/etc/sygnal/sygnal.yaml`:
```yaml
server:
  bind_address: '127.0.0.1'
  port: 8765
  access_log: true

apps:
  com.asphalon.mobile.voip:
    type: apns
    certfile: /etc/sygnal/voip_key.p8
    keyid: YOUR_KEY_ID
    teamid: YOUR_TEAM_ID
    bundleid: com.asphalon.mobile.voip
    use_sandbox: false
    
  com.asphalon.mobile:
    type: apns
    certfile: /etc/sygnal/apns_key.p8
    keyid: YOUR_APNS_KEY_ID
    teamid: YOUR_TEAM_ID
    bundleid: com.asphalon.mobile
    use_sandbox: false
```

Replace `YOUR_KEY_ID`, `YOUR_TEAM_ID`, etc. with actual values from Developer Portal.

Start it:
```bash
docker-compose up -d
```

### 2.4 Setup Nginx Reverse Proxy
Add to your nginx config for `sygnal.example.com`:
```nginx
server {
    listen 443 ssl http2;
    server_name sygnal.example.com;
    
    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;
    
    location / {
        proxy_pass http://127.0.0.1:8765;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Reload: `sudo systemctl reload nginx`

### 2.5 Verify Sygnal is Running
```bash
curl https://sygnal.example.com/_matrix/push/v1/notify -X POST -H "Content-Type: application/json" -d '{}'
```

Should return `400 Bad Request` (expected, just testing connectivity).

## Part 3: Xcode Project (Already Done)

- ✅ `Info.plist`: UIBackgroundModes added
- ✅ `AppDelegate.swift`: PushKit + APNs registration
- ✅ `VoIPBridge.swift`: Token emission to JS
- ✅ `usePushTokens.ts`: Hook to listen and register
- ✅ `registerPusher.ts`: Client-side pusher registration

## Part 4: Testing

1. **Build & deploy** with `xcodebuild archive`
2. **Install** on physical device via App Store or TestFlight
3. **Make a call** from web app while iOS app is backgrounded
4. **Verify**: iOS phone should wake with native CallKit UI

## Troubleshooting

### VoIP token not received
- Check `Console.app` → your device → filter `VoIPToken`
- Verify `Info.plist` has UIBackgroundModes: voip

### Sygnal not forwarding
- Check Sygnal logs: `docker-compose logs -f sygnal`
- Verify cert is valid: `openssl x509 -in voip_key.p8 -text -noout`
- Check Synapse push rules: `/_matrix/client/v3/user/{userId}/account_data/m.push_rules`

### Calls not ringing when killed
- Ensure Synapse push rules route `m.call.invite` to registered pusher
- Check device token is registered: client logs should show `VoIP pusher registered`
