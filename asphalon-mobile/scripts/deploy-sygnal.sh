#!/bin/bash
set -e

echo "🚀 Sygnal Deployment Helper"
echo ""
echo "This script will:"
echo "  1. Create /etc/sygnal directory"
echo "  2. Set up Docker Compose"
echo "  3. Configure nginx reverse proxy"
echo ""

# Collect user inputs
read -p "Do you have your VoIP cert (.p8 file)? (y/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Please follow Part 1 & 2.1 of VOIP_PUSH_SETUP.md first"
    exit 1
fi

read -p "Path to voip_key.p8: " voip_cert_path
if [ ! -f "$voip_cert_path" ]; then
    echo "❌ File not found: $voip_cert_path"
    exit 1
fi

read -p "VoIP Key ID (from Developer Portal): " key_id
read -p "VoIP Team ID (from Developer Portal): " team_id

# Optional APNs cert
read -p "Do you have an APNs cert (.p8 file)? (y/n) " -n 1 -r
echo
has_apns=false
if [[ $REPLY =~ ^[Yy]$ ]]; then
    read -p "Path to apns_key.p8: " apns_cert_path
    if [ -f "$apns_cert_path" ]; then
        has_apns=true
        read -p "APNs Key ID: " apns_key_id
        read -p "APNs Team ID: " apns_team_id
    fi
fi

# Create directories
echo ""
echo "📁 Creating directories..."
sudo mkdir -p /etc/sygnal
sudo chmod 755 /etc/sygnal

# Copy certs
echo "🔐 Copying certificates..."
sudo cp "$voip_cert_path" /etc/sygnal/voip_key.p8
sudo chmod 600 /etc/sygnal/voip_key.p8

if [ "$has_apns" = true ]; then
    sudo cp "$apns_cert_path" /etc/sygnal/apns_key.p8
    sudo chmod 600 /etc/sygnal/apns_key.p8
fi

# Create Sygnal config
echo "⚙️  Creating sygnal.yaml..."
cat << EOF | sudo tee /etc/sygnal/sygnal.yaml > /dev/null
server:
  bind_address: '127.0.0.1'
  port: 8765
  access_log: true

apps:
  com.asphalon.mobile.voip:
    type: apns
    certfile: /etc/sygnal/voip_key.p8
    keyid: $key_id
    teamid: $team_id
    bundleid: com.asphalon.mobile.voip
    use_sandbox: false
EOF

if [ "$has_apns" = true ]; then
    cat << EOF | sudo tee -a /etc/sygnal/sygnal.yaml > /dev/null

  com.asphalon.mobile:
    type: apns
    certfile: /etc/sygnal/apns_key.p8
    keyid: $apns_key_id
    teamid: $apns_team_id
    bundleid: com.asphalon.mobile
    use_sandbox: false
EOF
fi

# Create docker-compose.yml
echo "🐳 Creating docker-compose.yml..."
cat << 'EOF' | sudo tee /opt/sygnal/docker-compose.yml > /dev/null
version: '3'
services:
  sygnal:
    image: matrixdotorg/sygnal:latest
    ports:
      - "127.0.0.1:8765:8765"
    volumes:
      - /etc/sygnal/sygnal.yaml:/etc/sygnal/sygnal.yaml:ro
      - /etc/sygnal/voip_key.p8:/etc/sygnal/voip_key.p8:ro
      - /etc/sygnal/apns_key.p8:/etc/sygnal/apns_key.p8:ro
    environment:
      - SYGNAL_CONFIG=/etc/sygnal/sygnal.yaml
    restart: always
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
EOF

# Start Sygnal
echo ""
echo "🚀 Starting Sygnal..."
cd /opt/sygnal && sudo docker-compose up -d

echo ""
echo "⏳ Waiting for Sygnal to start..."
sleep 3

echo ""
echo "🧪 Testing connectivity..."
if curl -s https://sygnal.example.com/_matrix/push/v1/notify -X POST \
    -H "Content-Type: application/json" -d '{}' > /dev/null 2>&1; then
    echo "✅ Sygnal is reachable!"
else
    echo "⚠️  Sygnal may not be reachable yet. Check:"
    echo "   - docker-compose logs: cd /opt/sygnal && docker-compose logs -f"
    echo "   - nginx config: check sygnal.example.com reverse proxy"
fi

echo ""
echo "✅ Sygnal deployment complete!"
echo ""
echo "Next steps:"
echo "  1. Verify with: docker-compose logs -f"
echo "  2. Update Synapse push rules if needed"
echo "  3. Test from iOS app"
