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
      const outputPath = path.join('temp', `youtube-${Date.now()}.mp3`);
      
      await youtubedl(url, {
        extractAudio: true,
        audioFormat: 'mp3',
        audioQuality: 0,
        output: outputPath,
        noPlaylist: true,
        preferFreeFormats: true
      });
      
      const metadata = await youtubedl(url, {
        dumpSingleJson: true,
        noPlaylist: true,
        noWarnings: true,
        preferFreeFormats: true
      });
      
      const videoTitle = metadata.title || 'YouTube Video';
      
      return { filePath: outputPath, title: videoTitle };
    } catch (error) {
      console.error('YouTube download error:', error.message);
      throw new Error('Failed to download from YouTube. Please check the URL and try again.');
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

  async downloadAudio(url, type) {
    if (type === 'youtube') {
      return await this.downloadYouTube(url);
    } else if (type === 'soundcloud') {
      return await this.downloadSoundCloud(url);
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
        filters.push('highpass=f=100');
        filters.push('lowpass=f=8000');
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
