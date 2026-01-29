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

# Check for yt-dlp
echo "4. Checking for yt-dlp (for YouTube/Mixcloud downloads)..."
if command -v yt-dlp &> /dev/null; then
  echo "✓ yt-dlp is installed"
  yt-dlp --version
else
  echo "⚠️  yt-dlp not found"
  echo "  YouTube/Mixcloud downloads will not work without yt-dlp"
  echo "  Install with:"
  echo "  macOS: brew install yt-dlp"
  echo "  Linux: pip install yt-dlp"
  echo "  Or: https://github.com/yt-dlp/yt-dlp/releases"
  echo ""
  echo "  Continue anyway? (y/n)"
  read -r response
  if [[ ! "$response" =~ ^[Yy]$ ]]; then
    exit 1
  fi
fi
echo ""

# Create .env file if it doesn't exist
echo "5. Setting up environment file..."
if [ ! -f .env ]; then
  cp .env.example .env
  echo "✓ Created .env file"
  echo "  ⚠️  Please edit .env and add your API credentials"
else
  echo "✓ .env file already exists"
fi
echo ""

# Create necessary directories
echo "6. Creating directories..."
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
