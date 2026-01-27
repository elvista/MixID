#!/bin/bash

echo "🎵 MixtapeID Quick Start Setup"
echo "================================"
echo ""

# Fix npm permissions if needed
echo "1. Checking npm permissions..."
if [ -d ~/.npm ]; then
  sudo chown -R $(whoami) ~/.npm
  echo "✓ npm permissions fixed"
fi
echo ""

# Install dependencies
echo "2. Installing dependencies..."
npm install
echo ""

# Check for FFmpeg
echo "3. Checking for FFmpeg..."
if command -v ffmpeg &> /dev/null; then
  echo "✓ FFmpeg is installed"
  ffmpeg -version | head -n 1
else
  echo "✗ FFmpeg not found"
  echo "  Please install FFmpeg:"
  echo "  macOS: brew install ffmpeg"
  echo "  Ubuntu: sudo apt-get install ffmpeg"
  exit 1
fi
echo ""

# Create .env file if it doesn't exist
echo "4. Setting up environment file..."
if [ ! -f .env ]; then
  cp .env.example .env
  echo "✓ Created .env file"
  echo "  ⚠️  Please edit .env and add your API credentials"
else
  echo "✓ .env file already exists"
fi
echo ""

# Create necessary directories
echo "5. Creating directories..."
mkdir -p uploads temp
echo "✓ Created uploads and temp directories"
echo ""

echo "================================"
echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo "1. Edit .env file and add your API credentials"
echo "2. Run: npm start"
echo "3. Open: http://localhost:3000"
echo ""
echo "See SETUP.md for detailed instructions on getting API keys"
