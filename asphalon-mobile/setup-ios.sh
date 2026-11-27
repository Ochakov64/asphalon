#!/bin/bash

echo "🚀 Asphalon Mobile iOS Setup Script"
echo "===================================="
echo ""

# Step 1: Set Xcode as active developer tools
echo "Step 1: Setting Xcode as active developer tools..."
echo "You may be prompted for your Mac password."
sudo xcode-select --switch /Applications/Xcode.app/Contents/Developer

if [ $? -ne 0 ]; then
    echo "❌ Error setting Xcode. Make sure full Xcode is installed in /Applications/Xcode.app"
    exit 1
fi

echo "✅ Xcode path set"
echo ""

# Step 2: Accept Xcode license
echo "Step 2: Accepting Xcode license..."
sudo xcodebuild -license accept

echo "✅ License accepted"
echo ""

# Step 3: Install CLI tools
echo "Step 3: Installing Xcode command-line tools..."
sudo xcode-select --install 2>/dev/null || echo "(Already installed or skipped)"

echo "✅ CLI tools ready"
echo ""

# Step 4: Clean iOS build artifacts
echo "Step 4: Cleaning previous build artifacts..."
cd "$(dirname "$0")/ios"

if [ -d "Pods" ]; then
    echo "  Removing Pods..."
    rm -rf Pods
fi

if [ -f "Podfile.lock" ]; then
    echo "  Removing Podfile.lock..."
    rm -f Podfile.lock
fi

if [ -d "build" ]; then
    echo "  Removing build directory..."
    rm -rf build
fi

echo "✅ Cleaned"
echo ""

# Step 5: Install CocoaPods dependencies
echo "Step 5: Installing iOS dependencies (this may take 5-10 minutes)..."
echo "Running: pod install --repo-update"
echo ""

pod install --repo-update

if [ $? -ne 0 ]; then
    echo ""
    echo "❌ Pod install failed. Common fixes:"
    echo "   1. Make sure full Xcode is installed: /Applications/Xcode.app"
    echo "   2. Run: sudo xcode-select --reset"
    echo "   3. Run: pod repo update"
    exit 1
fi

echo ""
echo "✅ Pods installed successfully!"
echo ""

# Step 6: Verify workspace exists
cd ..

if [ -f "ios/AsphalonMobile.xcworkspace/contents.xcworkspacedata" ]; then
    echo "✅ Xcode workspace ready!"
else
    echo "❌ Workspace not found. Something went wrong with pod install."
    exit 1
fi

echo ""
echo "=========================================="
echo "✅ Setup Complete!"
echo "=========================================="
echo ""
echo "Next steps:"
echo ""
echo "1. Open Xcode:"
echo "   open ios/AsphalonMobile.xcworkspace"
echo ""
echo "2. Select simulator:"
echo "   - Top-middle dropdown → iPhone 15 Pro"
echo ""
echo "3. Run the app:"
echo "   - Press Cmd+R (or Product → Run)"
echo ""
echo "=========================================="
