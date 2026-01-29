const ffmpeg = require('fluent-ffmpeg');
const fs = require('fs');
const path = require('path');
const youtubedl = require('youtube-dl-exec');
const axios = require('axios');
const scdl = require('soundcloud-downloader').default;

class AudioProcessor {
  getAudioDuration(filePath) {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(filePath, (err, metadata) => {
        if (err) {
          return reject(err);
        }
        resolve(metadata.format.duration);
      });
    });
  }

  extractChunk(filePath, startTime, duration) {
    return new Promise((resolve, reject) => {
      const outputPath = path.join('temp', `chunk-${Date.now()}-${startTime}.mp3`);

      ffmpeg(filePath)
        .setStartTime(startTime)
        .setDuration(duration)
        .audioCodec('libmp3lame')
        .audioBitrate('192k')
        .audioChannels(2)
        .audioFrequency(44100)
        .output(outputPath)
        .on('end', () => resolve(outputPath))
        .on('error', reject)
        .run();
    });
  }

  convertForFingerprinting(inputPath, format = 'mp3') {
    return new Promise((resolve, reject) => {
      const timestamp = Date.now();
      const outputPath = path.join('temp', `fingerprint-${timestamp}.${format}`);

      const command = ffmpeg(inputPath)
        .audioChannels(2)
        .audioFrequency(44100);

      if (format === 'wav') {
        command
          .audioCodec('pcm_s16le')
          .format('wav');
      } else {
        command
          .audioCodec('libmp3lame')
          .audioBitrate('192k');
      }

      command
        .output(outputPath)
        .on('end', () => resolve(outputPath))
        .on('error', reject)
        .run();
    });
  }

  async downloadYouTube(url) {
    try {
      console.log('Starting YouTube download:', url);
      const timestamp = Date.now();
      const tempDir = 'temp';
      
      // Ensure temp directory exists
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }
      
      // First, get metadata to check if video exists
      let metadata;
      try {
        console.log('Fetching YouTube metadata...');
        metadata = await youtubedl(url, {
          dumpSingleJson: true,
          noPlaylist: true,
          noWarnings: true,
          skipDownload: true,
          quiet: true
        });
        console.log('✓ YouTube metadata retrieved:', metadata.title);
      } catch (metadataError) {
        console.error('Failed to retrieve YouTube metadata:', metadataError.message);
        throw new Error('Cannot access this YouTube video. It may be private, age-restricted, or the URL is invalid.');
      }
      
      // Use simpler direct output path for MP3
      const outputPath = path.join(tempDir, `youtube-${timestamp}.mp3`);
      
      // Download and extract audio with more reliable options
      try {
        console.log('Starting audio download and extraction...');
        await youtubedl(url, {
          output: outputPath,
          extractAudio: true,
          audioFormat: 'mp3',
          audioQuality: 0,
          noPlaylist: true,
          format: 'bestaudio[ext=m4a]/bestaudio/best',
          noCheckCertificates: true,
          noWarnings: true,
          preferFreeFormats: true,
          addMetadata: true,
          embedThumbnail: false
        });
        
        console.log('✓ Download command completed');
      } catch (downloadError) {
        console.error('YouTube download command failed:', downloadError.message);
        console.error('Download error stack:', downloadError.stack);
        
        // More specific error message
        if (downloadError.message.includes('yt-dlp') || downloadError.message.includes('not found')) {
          throw new Error('yt-dlp is not installed or not in PATH. Install with: brew install yt-dlp');
        } else if (downloadError.message.includes('ffmpeg') || downloadError.message.includes('avconv')) {
          throw new Error('FFmpeg is not installed or not in PATH. Install with: brew install ffmpeg');
        } else {
          throw new Error(`Download failed: ${downloadError.message}`);
        }
      }
      
      // Wait a moment for file system to sync
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Find the downloaded file
      if (fs.existsSync(outputPath)) {
        console.log('✓ YouTube download complete:', outputPath);
        return { filePath: outputPath, title: metadata.title || 'YouTube Video' };
      }
      
      // Check for any files with our timestamp
      console.log('Expected file not found, searching for alternatives...');
      const files = fs.readdirSync(tempDir);
      const possibleFiles = files
        .filter(f => f.includes(`youtube-${timestamp}`))
        .map(f => path.join(tempDir, f));
      
      console.log('Found files:', possibleFiles);
      
      if (possibleFiles.length > 0) {
        const actualFile = possibleFiles[0];
        console.log('✓ Found downloaded file:', actualFile);
        
        // Convert to MP3 if needed
        if (!actualFile.endsWith('.mp3')) {
          console.log('Converting to MP3...');
          const mp3Path = await this.convertToMP3(actualFile);
          return { filePath: mp3Path, title: metadata.title || 'YouTube Video' };
        }
        
        return { filePath: actualFile, title: metadata.title || 'YouTube Video' };
      }
      
      throw new Error('Download completed but output file not found. This may be a permissions issue or disk space problem.');
      
    } catch (error) {
      console.error('YouTube download error:', error.message);
      console.error('Full error stack:', error.stack);
      
      // Return the original error or provide more context
      throw error;
    }
  }

  async downloadSoundCloud(url) {
    return new Promise(async (resolve, reject) => {
      let outputPath = null;
      try {
        let trackTitle = 'SoundCloud Track';
        try {
          const info = await scdl.getInfo(url);
          trackTitle = info.title || trackTitle;
        } catch (infoError) {
          console.warn('Could not get SoundCloud track info:', infoError.message);
        }
        
        outputPath = path.join('temp', `soundcloud-${Date.now()}.mp3`);
        const stream = await scdl.download(url);
        
        stream
          .pipe(fs.createWriteStream(outputPath))
          .on('finish', () => {
            this.convertToMP3(outputPath)
              .then(filePath => resolve({ filePath, title: trackTitle }))
              .catch((conversionError) => {
                if (fs.existsSync(outputPath)) {
                  try { fs.unlinkSync(outputPath); } catch (err) {}
                }
                reject(conversionError);
              });
          })
          .on('error', (error) => {
            if (outputPath && fs.existsSync(outputPath)) {
              try { fs.unlinkSync(outputPath); } catch (err) {}
            }
            reject(new Error('Failed to download from SoundCloud. Please check the URL and try again.'));
          });
      } catch (error) {
        if (outputPath && fs.existsSync(outputPath)) {
          try { fs.unlinkSync(outputPath); } catch (err) {}
        }
        reject(new Error('Failed to download from SoundCloud. Please check the URL and try again.'));
      }
    });
  }

  async downloadMixcloud(url) {
    try {
      console.log('Starting Mixcloud download:', url);
      const timestamp = Date.now();
      const outputTemplate = path.join('temp', `mixcloud-${timestamp}.%(ext)s`);
      
      // First, get metadata
      let metadata;
      try {
        metadata = await youtubedl(url, {
          dumpSingleJson: true,
          noPlaylist: true,
          noWarnings: true,
          skipDownload: true
        });
        console.log('Mixcloud metadata retrieved:', metadata.title);
      } catch (metadataError) {
        console.error('Failed to retrieve Mixcloud metadata:', metadataError.message);
        throw new Error('Cannot access this Mixcloud track. Please check the URL.');
      }
      
      // Download and extract audio
      try {
        await youtubedl(url, {
          extractAudio: true,
          audioFormat: 'mp3',
          audioQuality: 0,
          output: outputTemplate,
          noPlaylist: true,
          format: 'bestaudio/best',
          postprocessorArgs: [
            '-ar', '44100',
            '-ac', '2'
          ]
        });
      } catch (downloadError) {
        console.error('Mixcloud download failed:', downloadError.message);
        throw new Error('Failed to download from Mixcloud. The mix may be restricted or unavailable.');
      }
      
      // Find the downloaded file
      const expectedPath = path.join('temp', `mixcloud-${timestamp}.mp3`);
      
      if (!fs.existsSync(expectedPath)) {
        const possibleFiles = fs.readdirSync('temp')
          .filter(f => f.startsWith(`mixcloud-${timestamp}`))
          .map(f => path.join('temp', f));
        
        if (possibleFiles.length > 0) {
          const actualFile = possibleFiles[0];
          console.log(`Found downloaded file: ${actualFile}`);
          
          if (!actualFile.endsWith('.mp3')) {
            console.log('Converting to MP3...');
            const mp3Path = await this.convertToMP3(actualFile);
            return { filePath: mp3Path, title: metadata.title || 'Mixcloud Mix' };
          }
          
          return { filePath: actualFile, title: metadata.title || 'Mixcloud Mix' };
        }
        
        throw new Error('Downloaded file not found. Download may have failed.');
      }
      
      console.log('Mixcloud download complete:', expectedPath);
      return { filePath: expectedPath, title: metadata.title || 'Mixcloud Mix' };
      
    } catch (error) {
      console.error('Mixcloud download error:', error.message);
      console.error('Full error:', error);
      throw new Error(`Failed to download from Mixcloud: ${error.message}`);
    }
  }

  async downloadAudio(url, type) {
    if (type === 'youtube') {
      return await this.downloadYouTube(url);
    } else if (type === 'soundcloud') {
      return await this.downloadSoundCloud(url);
    } else if (type === 'mixcloud') {
      return await this.downloadMixcloud(url);
    } else {
      throw new Error('Unsupported audio source type');
    }
  }

  convertToMP3(inputPath) {
    return new Promise((resolve, reject) => {
      const outputPath = inputPath.replace(path.extname(inputPath), '.mp3');

      if (inputPath === outputPath) {
        return resolve(inputPath);
      }

      ffmpeg(inputPath)
        .audioCodec('libmp3lame')
        .audioBitrate('128k')
        .output(outputPath)
        .on('end', () => {
          if (fs.existsSync(inputPath)) {
            try {
              fs.unlinkSync(inputPath);
            } catch (err) {
              console.error('Error deleting original file:', err.message);
            }
          }
          resolve(outputPath);
        })
        .on('error', (error) => {
          if (fs.existsSync(outputPath)) {
            try { fs.unlinkSync(outputPath); } catch (err) {}
          }
          reject(error);
        })
        .run();
    });
  }

  async detectSilence(filePath, options = {}) {
    const threshold = options.threshold || -40;
    const minDuration = options.minDuration || 2;

    return new Promise((resolve, reject) => {
      const silences = [];
      let currentSilence = null;

      ffmpeg(filePath)
        .audioFilters(`silencedetect=n=${threshold}dB:d=${minDuration}`)
        .format('null')
        .on('stderr', (line) => {
          const startMatch = line.match(/silence_start: ([\d.]+)/);
          if (startMatch) {
            currentSilence = { start: parseFloat(startMatch[1]) };
          }

          const endMatch = line.match(/silence_end: ([\d.]+) \| silence_duration: ([\d.]+)/);
          if (endMatch && currentSilence) {
            currentSilence.end = parseFloat(endMatch[1]);
            currentSilence.duration = parseFloat(endMatch[2]);
            silences.push({ ...currentSilence });
            currentSilence = null;
          }
        })
        .on('end', () => resolve(silences))
        .on('error', (error) => {
          console.warn('Silence detection failed:', error.message);
          resolve([]);
        })
        .output('-')
        .run();
    });
  }

  async extractChunks(filePath, segments) {
    const chunkPromises = segments.map(segment =>
      this.extractChunk(filePath, segment.time, segment.duration)
        .catch(error => {
          console.error(`Error extracting chunk at ${segment.time}s:`, error.message);
          return null;
        })
    );

    const results = await Promise.allSettled(chunkPromises);
    return results
      .map((result, index) => ({
        ...segments[index],
        path: result.status === 'fulfilled' ? result.value : null
      }))
      .filter(result => result.path !== null);
  }

  async extractChunkWithRetry(filePath, startTime, durations = [30, 45, 20]) {
    for (const duration of durations) {
      try {
        const chunk = await this.extractChunk(filePath, startTime, duration);
        return { chunk, duration };
      } catch (error) {
        console.warn(`Failed to extract ${duration}s chunk at ${startTime}s:`, error.message);
      }
    }
    throw new Error(`Failed to extract chunk at ${startTime}s with any duration`);
  }

  async generateSmartSegments(filePath, duration, baseInterval = 120) {
    const segments = [];
    
    try {
      const silences = await this.detectSilence(filePath, { threshold: -35, minDuration: 1.5 });
      
      if (silences.length > 0) {
        console.log(`Detected ${silences.length} silence periods, using smart segmentation`);
        
        for (const silence of silences) {
          const beforeSilence = Math.max(0, silence.start - 15);
          if (beforeSilence >= 0 && beforeSilence < duration - 30) {
            segments.push({ time: beforeSilence, duration: 30, type: 'before-silence' });
          }
          
          const afterSilence = Math.min(silence.end + 5, duration - 30);
          if (afterSilence > 0 && afterSilence < duration - 30) {
            segments.push({ time: afterSilence, duration: 30, type: 'after-silence' });
          }
        }
        
        segments.sort((a, b) => a.time - b.time);
        const filled = [];
        let lastTime = 0;
        
        for (const segment of segments) {
          while (lastTime + baseInterval < segment.time) {
            lastTime += baseInterval;
            filled.push({ time: lastTime, duration: 30, type: 'interval' });
          }
          filled.push(segment);
          lastTime = segment.time;
        }
        
        while (lastTime + baseInterval < duration) {
          lastTime += baseInterval;
          filled.push({ time: lastTime, duration: 30, type: 'interval' });
        }
        
        return filled;
      }
    } catch (error) {
      console.warn('Smart segmentation failed, using regular intervals:', error.message);
    }
    
    for (let time = 0; time < duration; time += baseInterval) {
      segments.push({ time, duration: 30, type: 'interval' });
    }
    
    return segments;
  }

  async extractChunkEnhanced(filePath, startTime, duration, options = {}) {
    return new Promise((resolve, reject) => {
      const outputPath = path.join('temp', `chunk-enhanced-${Date.now()}-${startTime}.mp3`);
      
      const filters = [];
      
      if (options.removeNoise !== false) {
        // Advanced noise reduction using FFmpeg's afftdn (adaptive FFT denoising)
        // This removes background noise while preserving music quality
        filters.push('afftdn=nf=-25:tn=1');
        
        // Highpass filter to remove rumble and low-frequency noise
        filters.push('highpass=f=80');
        
        // Lowpass filter to remove high-frequency hiss
        filters.push('lowpass=f=16000');
        
        // Remove DC offset which can cause clicks and pops
        filters.push('highpass=f=20');
      }
      
      if (options.aggressiveNoise) {
        // More aggressive noise reduction for very noisy recordings
        filters.push('afftdn=nf=-20:tn=1:tr=1');
        filters.push('anlmdn=s=0.00001:p=0.002:r=0.002:m=15');
      }
      
      if (options.normalize !== false) {
        filters.push('dynaudnorm=f=150:g=15');
      }
      
      if (options.boost) {
        filters.push(`volume=${options.boost}`);
      }
      
      const command = ffmpeg(filePath)
        .setStartTime(startTime)
        .setDuration(duration)
        .audioCodec('libmp3lame')
        .audioBitrate('192k')
        .audioChannels(2)
        .audioFrequency(44100);
      
      if (filters.length > 0) {
        command.audioFilters(filters);
      }
      
      command
        .output(outputPath)
        .on('end', () => resolve(outputPath))
        .on('error', reject)
        .run();
    });
  }

  async applyNoiseReduction(inputPath, options = {}) {
    return new Promise((resolve, reject) => {
      const timestamp = Date.now();
      const outputPath = path.join('temp', `denoised-${timestamp}.mp3`);

      const filters = [];
      
      // Adaptive FFT denoising - removes background noise
      const noiseFloor = options.noiseFloor || -25;
      filters.push(`afftdn=nf=${noiseFloor}:tn=1:tr=1`);
      
      // High-pass filter to remove low-frequency rumble
      filters.push('highpass=f=80');
      
      // Low-pass filter to remove high-frequency hiss  
      filters.push('lowpass=f=16000');
      
      // Dynamic audio normalizer
      if (options.normalize !== false) {
        filters.push('dynaudnorm=f=150:g=15:p=0.95');
      }
      
      // Optional aggressive mode for very noisy sources
      if (options.aggressive) {
        filters.push('anlmdn=s=0.00001:p=0.002:r=0.002:m=15');
      }

      ffmpeg(inputPath)
        .audioFilters(filters)
        .audioCodec('libmp3lame')
        .audioBitrate('192k')
        .audioChannels(2)
        .audioFrequency(44100)
        .output(outputPath)
        .on('end', () => resolve(outputPath))
        .on('error', reject)
        .run();
    });
  }

  async extractMultiResolution(filePath, startTime, trackLength = 180) {
    const positions = [];
    
    if (startTime + 10 < trackLength) {
      positions.push({ offset: 10, duration: 20, type: 'post-intro' });
    }
    
    if (startTime + 30 < trackLength) {
      positions.push({ offset: 30, duration: 30, type: 'chorus' });
    }
    
    if (startTime + 60 < trackLength) {
      positions.push({ offset: 60, duration: 25, type: 'mid-track' });
    }
    
    if (trackLength > 120 && startTime + trackLength - 30 > 0) {
      positions.push({ offset: trackLength - 30, duration: 20, type: 'pre-outro' });
    }
    
    const extractions = await Promise.allSettled(
      positions.map(pos => 
        this.extractChunkEnhanced(filePath, startTime + pos.offset, pos.duration)
          .then(path => ({ ...pos, path }))
          .catch(error => {
            console.warn(`Failed to extract ${pos.type} at ${startTime + pos.offset}:`, error.message);
            return null;
          })
      )
    );
    
    return extractions
      .map(result => result.status === 'fulfilled' ? result.value : null)
      .filter(result => result !== null);
  }

  async extractWithSmartRetry(filePath, startTime, duration, totalDuration) {
    const strategies = [
      { offset: 0, duration: 30, enhance: false, label: 'standard' },
      { offset: 15, duration: 30, enhance: false, label: 'skip-intro' },
      { offset: 0, duration: 45, enhance: false, label: 'extended' },
      { offset: 10, duration: 20, enhance: true, boost: 1.5, label: 'focused-boost' },
      { offset: 30, duration: 30, enhance: true, label: 'chorus-enhanced' }
    ];
    
    const validStrategies = strategies.filter(s => 
      startTime + s.offset + s.duration <= totalDuration
    );
    
    const results = [];
    
    for (const strategy of validStrategies) {
      try {
        let chunkPath;
        
        if (strategy.enhance) {
          chunkPath = await this.extractChunkEnhanced(
            filePath, 
            startTime + strategy.offset, 
            strategy.duration,
            { boost: strategy.boost }
          );
        } else {
          chunkPath = await this.extractChunk(
            filePath, 
            startTime + strategy.offset, 
            strategy.duration
          );
        }
        
        results.push({
          path: chunkPath,
          strategy: strategy.label,
          offset: strategy.offset,
          duration: strategy.duration
        });
      } catch (error) {
        console.warn(`Strategy ${strategy.label} failed:`, error.message);
      }
    }
    
    return results;
  }

  async detectSpectralChanges(filePath, duration) {
    return new Promise((resolve) => {
      const changes = [];
      let currentTime = null;
      
      ffmpeg(filePath)
        .audioFilters('silencedetect=n=-30dB:d=0.5')
        .format('null')
        .on('stderr', (line) => {
          const startMatch = line.match(/silence_start: ([\d.]+)/);
          const endMatch = line.match(/silence_end: ([\d.]+)/);
          
          if (startMatch) {
            const time = parseFloat(startMatch[1]);
            if (time > 5) {
              changes.push({ time, type: 'silence-start' });
            }
          }
          
          if (endMatch) {
            const time = parseFloat(endMatch[1]);
            if (time > 5) {
              changes.push({ time, type: 'silence-end' });
            }
          }
        })
        .on('end', () => {
          const unique = changes
            .sort((a, b) => a.time - b.time)
            .filter((change, idx, arr) => 
              idx === 0 || change.time - arr[idx - 1].time > 10
            );
          
          console.log(`Detected ${unique.length} spectral changes`);
          resolve(unique);
        })
        .on('error', (error) => {
          console.warn('Spectral change detection failed:', error.message);
          resolve([]);
        })
        .output('-')
        .run();
    });
  }
}

module.exports = new AudioProcessor();
