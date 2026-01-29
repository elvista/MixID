const axios = require('axios');
const fs = require('fs');
const crypto = require('crypto');
const FormData = require('form-data');

class Fingerprinter {
  constructor() {
    this.acrcloudConfig = {
      host: process.env.ACRCLOUD_HOST,
      accessKey: process.env.ACRCLOUD_ACCESS_KEY,
      accessSecret: process.env.ACRCLOUD_ACCESS_SECRET
    };
    this.auddToken = process.env.AUDD_API_TOKEN;
    this.rapidApiKey = process.env.RAPIDAPI_KEY;
    this.spotifyToken = null;
    this.cache = new Map();
    this.cacheHits = 0;
    this.cacheMisses = 0;
    
    this.serviceReliability = {
      'ACRCloud': { weight: 1.0, baseConfidence: 0.85, successCount: 0, totalCount: 0 },
      'AudD': { weight: 0.85, baseConfidence: 0.75, successCount: 0, totalCount: 0 },
      'Shazam': { weight: 0.75, baseConfidence: 0.65, successCount: 0, totalCount: 0 }
    };
    
    this.learningMetrics = {
      successfulStrategies: new Map(),
      genrePatterns: new Map(),
      timeOfDayPatterns: new Map()
    };
  }

  getCacheKey(audioFilePath) {
    try {
      const stats = fs.statSync(audioFilePath);
      return `${audioFilePath}-${stats.size}-${stats.mtimeMs}`;
    } catch (error) {
      return audioFilePath;
    }
  }

  clearCache() {
    this.cache.clear();
    this.cacheHits = 0;
    this.cacheMisses = 0;
  }

  getCacheStats() {
    return {
      size: this.cache.size,
      hits: this.cacheHits,
      misses: this.cacheMisses,
      hitRate: this.cacheMisses > 0 ? (this.cacheHits / (this.cacheHits + this.cacheMisses) * 100).toFixed(1) + '%' : '0%'
    };
  }

  async identifyWithConfidence(audioFilePath, options = {}) {
    if (!fs.existsSync(audioFilePath)) {
      throw new Error('Audio file not found');
    }

    const cacheKey = this.getCacheKey(audioFilePath);
    if (this.cache.has(cacheKey)) {
      this.cacheHits++;
      return this.cache.get(cacheKey);
    }
    this.cacheMisses++;

    const result = await this.identifyParallel(audioFilePath, options);

    if (result) {
      this.cache.set(cacheKey, result);
    }

    return result;
  }

  async identifyParallel(audioFilePath, options = {}) {
    const timeout = options.timeout || 15000;
    const useParallel = options.parallel === true; // Changed to sequential fallback by default

    const withTimeout = (promise, ms, serviceName) => {
      return Promise.race([
        promise,
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error(`${serviceName} timeout`)), ms)
        )
      ]);
    };

    const services = [
      {
        name: 'ACRCloud',
        fn: () => this.identifyWithACRCloud(audioFilePath),
        priority: 1
      },
      {
        name: 'AudD',
        fn: () => this.identifyWithAudD(audioFilePath),
        priority: 2
      },
      {
        name: 'Shazam',
        fn: () => this.identifyWithShazam(audioFilePath),
        priority: 3
      }
    ];

    if (useParallel) {
      const results = await Promise.allSettled(
        services.map(service =>
          withTimeout(service.fn(), timeout, service.name)
            .then(result => ({ ...result, serviceName: service.name }))
            .catch(error => null)
        )
      );

      const successful = results
        .filter(r => r.status === 'fulfilled' && r.value)
        .map(r => r.value);

      if (successful.length === 0) {
        return null;
      }

      if (successful.length > 1) {
        return this.findConsensus(successful);
      }

      return successful[0];
    } else {
      for (const service of services) {
        try {
          const result = await withTimeout(service.fn(), timeout, service.name);
          if (result) {
            return { ...result, serviceName: service.name };
          }
        } catch (error) {}
      }
      return null;
    }
  }

  findConsensus(results) {
    if (!results || results.length === 0) return null;
    if (results.length === 1) return results[0];

    const groups = [];
    
    for (const result of results) {
      let foundGroup = false;
      
      for (const group of groups) {
        if (this.isSameSong(result, group[0])) {
          group.push(result);
          foundGroup = true;
          break;
        }
      }
      
      if (!foundGroup) {
        groups.push([result]);
      }
    }

    groups.sort((a, b) => b.length - a.length);
    const bestGroup = groups[0];

    const best = bestGroup.reduce((prev, current) => 
      (current.confidence || 0) > (prev.confidence || 0) ? current : prev
    );

    if (bestGroup.length > 1) {
      best.confidence = Math.min((best.confidence || 0.5) + (bestGroup.length * 0.15), 1.0);
      best.consensus = bestGroup.length;
      best.services = bestGroup.map(r => r.serviceName || r.service).join(', ');
    }

    return best;
  }

  isSameSong(result1, result2) {
    if (!result1 || !result2) return false;
    
    const normalize = str => {
      if (!str) return '';
      return str
        .toLowerCase()
        .replace(/\(.*?\)/g, '')
        .replace(/\[.*?\]/g, '')
        .replace(/feat\.|ft\.|featuring/gi, '')
        .replace(/&/g, 'and')
        .replace(/[^a-z0-9]/g, '')
        .trim();
    };

    const artist1 = normalize(result1.artist);
    const artist2 = normalize(result2.artist);
    const title1 = normalize(result1.title);
    const title2 = normalize(result2.title);

    return artist1 === artist2 && title1 === title2;
  }

  calibrateConfidence(result) {
    if (!result || !result.service) return result;
    
    const reliability = this.serviceReliability[result.service];
    if (!reliability) return result;
    
    const rawConfidence = result.confidence || 0.5;
    const serviceSuccessRate = reliability.totalCount > 0 
      ? reliability.successCount / reliability.totalCount 
      : 0.75;
    
    const calibrated = (rawConfidence * reliability.weight * serviceSuccessRate) + 
                      ((1 - rawConfidence) * (1 - reliability.baseConfidence));
    
    return {
      ...result,
      confidence: Math.max(0.1, Math.min(calibrated, 1.0)),
      rawConfidence: rawConfidence,
      calibrated: true
    };
  }

  recordIdentificationResult(service, success, confidence, context = {}) {
    if (!service || !this.serviceReliability[service]) return;
    
    this.serviceReliability[service].totalCount++;
    if (success) {
      this.serviceReliability[service].successCount++;
    }
    
    if (context.strategy) {
      const key = context.strategy;
      const current = this.learningMetrics.successfulStrategies.get(key) || { 
        count: 0, 
        avgConfidence: 0,
        successCount: 0 
      };
      
      this.learningMetrics.successfulStrategies.set(key, {
        count: current.count + 1,
        avgConfidence: (current.avgConfidence * current.count + confidence) / (current.count + 1),
        successCount: success ? current.successCount + 1 : current.successCount
      });
    }
    
    if (context.genre) {
      const genreKey = context.genre.toLowerCase();
      const current = this.learningMetrics.genrePatterns.get(genreKey) || {
        count: 0,
        successRate: 0,
        bestService: service
      };
      
      this.learningMetrics.genrePatterns.set(genreKey, {
        count: current.count + 1,
        successRate: success 
          ? (current.successRate * current.count + 1) / (current.count + 1)
          : (current.successRate * current.count) / (current.count + 1),
        bestService: service
      });
    }
  }

  async verifyLowConfidence(audioFilePath, initialResult, audioProcessor) {
    if (!initialResult || initialResult.confidence > 0.65) {
      return initialResult;
    }
    
    console.log(`Low confidence (${Math.round(initialResult.confidence * 100)}%), attempting verification`);
    
    try {
      const enhancedChunk = await audioProcessor.extractChunkEnhanced(
        audioFilePath, 0, 30, { boost: 1.5 }
      );
      
      const secondResult = await this.identifyParallel(enhancedChunk, {
        timeout: 20000
      });
      
      if (fs.existsSync(enhancedChunk)) {
        try { fs.unlinkSync(enhancedChunk); } catch (err) {}
      }
      
      if (secondResult && this.isSameSong(initialResult, secondResult)) {
        const avgConfidence = (initialResult.confidence + secondResult.confidence) / 1.5;
        console.log(`Verification successful, confidence boosted to ${Math.round(avgConfidence * 100)}%`);
        
        return {
          ...initialResult,
          confidence: Math.min(avgConfidence, 1.0),
          verified: true,
          verificationMethod: 'two-pass'
        };
      } else if (secondResult && secondResult.confidence > initialResult.confidence + 0.15) {
        console.log(`Second attempt found better match: ${secondResult.artist} - ${secondResult.title}`);
        return {
          ...secondResult,
          verified: true,
          verificationMethod: 'two-pass-improved'
        };
      }
    } catch (error) {
      console.warn('Verification attempt failed:', error.message);
    }
    
    return initialResult;
  }

  adjustConfidenceByContext(result, context = {}) {
    if (!result) return result;
    
    let adjustedConfidence = result.confidence || 0.5;
    const adjustments = [];
    
    if (context.nearbyArtistMatch) {
      adjustedConfidence *= 1.15;
      adjustments.push('nearby-artist +15%');
    }
    
    if (context.albumContinuity) {
      adjustedConfidence *= 1.10;
      adjustments.push('album-continuity +10%');
    }
    
    if (context.genreConsistency) {
      adjustedConfidence *= 1.08;
      adjustments.push('genre-consistency +8%');
    }
    
    if (context.tempoConsistency) {
      adjustedConfidence *= 1.07;
      adjustments.push('tempo-consistency +7%');
    }
    
    if (context.repetitionDetected) {
      adjustedConfidence *= 0.90;
      adjustments.push('repetition-detected -10%');
    }
    
    if (context.suspiciouslyShort) {
      adjustedConfidence *= 0.85;
      adjustments.push('suspicious-duration -15%');
    }
    
    if (context.genre && this.learningMetrics.genrePatterns.has(context.genre.toLowerCase())) {
      const genreStats = this.learningMetrics.genrePatterns.get(context.genre.toLowerCase());
      if (genreStats.successRate > 0.8) {
        adjustedConfidence *= 1.05;
        adjustments.push('high-genre-success +5%');
      }
    }
    
    return {
      ...result,
      confidence: Math.max(0.1, Math.min(adjustedConfidence, 1.0)),
      confidenceAdjustments: adjustments.length > 0 ? adjustments : undefined,
      contextAdjusted: adjustments.length > 0
    };
  }

  getBestStrategy() {
    if (this.learningMetrics.successfulStrategies.size === 0) {
      return 'standard';
    }
    
    let bestStrategy = 'standard';
    let bestScore = 0;
    
    for (const [strategy, metrics] of this.learningMetrics.successfulStrategies) {
      const successRate = metrics.count > 0 ? metrics.successCount / metrics.count : 0;
      const score = metrics.avgConfidence * Math.log(metrics.count + 1) * successRate;
      
      if (score > bestScore) {
        bestScore = score;
        bestStrategy = strategy;
      }
    }
    
    return bestStrategy;
  }

  getLearningStats() {
    return {
      serviceReliability: Object.fromEntries(
        Object.entries(this.serviceReliability).map(([service, stats]) => [
          service,
          {
            successRate: stats.totalCount > 0 
              ? (stats.successCount / stats.totalCount * 100).toFixed(1) + '%'
              : 'N/A',
            totalAttempts: stats.totalCount
          }
        ])
      ),
      strategies: Object.fromEntries(this.learningMetrics.successfulStrategies),
      genres: Object.fromEntries(this.learningMetrics.genrePatterns)
    };
  }

  async identify(audioFilePath) {
    return this.identifyWithConfidence(audioFilePath);
  }

  async identifyWithACRCloud(audioFilePath) {
    const { host, accessKey, accessSecret } = this.acrcloudConfig;

    if (!host || !accessKey || !accessSecret) {
      throw new Error('ACRCloud credentials not configured');
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const stringToSign = `POST\n/v1/identify\n${accessKey}\naudio\n1\n${timestamp}`;
    const signature = crypto
      .createHmac('sha1', accessSecret)
      .update(Buffer.from(stringToSign, 'utf-8'))
      .digest()
      .toString('base64');

    const fileBuffer = fs.readFileSync(audioFilePath);
    const fileSize = fileBuffer.length;

    const formData = new FormData();
    formData.append('sample', fileBuffer, {
      filename: 'audio.mp3',
      contentType: 'audio/mpeg'
    });
    formData.append('access_key', accessKey);
    formData.append('data_type', 'audio');
    formData.append('signature_version', '1');
    formData.append('signature', signature);
    formData.append('sample_bytes', fileSize.toString());
    formData.append('timestamp', timestamp.toString());

    const response = await axios.post(`https://${host}/v1/identify`, formData, {
      headers: {
        ...formData.getHeaders(),
        'Content-Length': formData.getLengthSync()
      },
      maxBodyLength: Infinity,
      maxContentLength: Infinity,
      timeout: 30000
    });

    if (response.data.status.code === 0 && response.data.metadata?.music?.length > 0) {
      const track = response.data.metadata.music[0];
      const spotifyLink = await this.getSpotifyLink(track.artists?.[0]?.name, track.title);

      const confidence = track.score ? track.score / 100 : 0.8;

      return {
        artist: track.artists?.[0]?.name || 'Unknown Artist',
        title: track.title || 'Unknown Title',
        service: 'ACRCloud',
        spotifyLink: spotifyLink || null,
        album: track.album?.name || null,
        confidence: confidence,
        genre: track.genres?.[0]?.name || null,
        bpm: track.external_metadata?.deezer?.bpm || 
             track.external_metadata?.spotify?.tempo || null,
        key: track.external_metadata?.musicbrainz?.key || null
      };
    }

    return null;
  }

  async identifyWithAudD(audioFilePath) {
    if (!this.auddToken) {
      throw new Error('AudD API token not configured');
    }

    const fileBuffer = fs.readFileSync(audioFilePath);

    const formData = new FormData();
    formData.append('file', fileBuffer, {
      filename: 'audio.mp3',
      contentType: 'audio/mpeg'
    });
    formData.append('return', 'spotify');

    const response = await axios.post('https://api.audd.io/', formData, {
      params: { api_token: this.auddToken },
      headers: {
        ...formData.getHeaders(),
        'Content-Length': formData.getLengthSync()
      },
      maxBodyLength: Infinity,
      maxContentLength: Infinity,
      timeout: 30000
    });

    if (response.data.status === 'success' && response.data.result) {
      const result = response.data.result;
      return {
        artist: result.artist || 'Unknown Artist',
        title: result.title || 'Unknown Title',
        service: 'AudD',
        spotifyLink: result.spotify?.external_urls?.spotify || null,
        album: result.album || null,
        confidence: 0.7,
        genre: result.spotify?.genres?.[0] || null,
        bpm: result.spotify?.tempo || result.timecode_bpm || null,
        key: result.spotify?.key || null
      };
    }

    return null;
  }

  async identifyWithShazam(audioFilePath) {
    if (!this.rapidApiKey) {
      throw new Error('RapidAPI key not configured');
    }

    const audioData = fs.readFileSync(audioFilePath);
    const base64Audio = audioData.toString('base64');

    const response = await axios.post(
      'https://shazam.p.rapidapi.com/songs/v2/detect',
      base64Audio,
      {
        headers: {
          'content-type': 'text/plain',
          'X-RapidAPI-Key': this.rapidApiKey,
          'X-RapidAPI-Host': 'shazam.p.rapidapi.com'
        },
        maxBodyLength: Infinity,
        timeout: 30000
      }
    );

    if (response.data?.track) {
      const track = response.data.track;
      const artist = track.subtitle || 'Unknown Artist';
      const title = track.title || 'Unknown Title';
      const spotifyLink = await this.getSpotifyLink(artist, title);

      return {
        artist: artist,
        title: title,
        service: 'Shazam',
        spotifyLink: spotifyLink || null,
        album: null,
        confidence: 0.6,
        genre: track.genres?.primary || null,
        bpm: track.bpm || null,
        key: track.key || null
      };
    }

    return null;
  }

  async getSpotifyLink(artist, title) {
    try {
      const clientId = process.env.SPOTIFY_CLIENT_ID;
      const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
      
      if (!clientId || !clientSecret || 
          clientId === 'your_spotify_client_id' || 
          clientSecret === 'your_spotify_client_secret') {
        return null;
      }

      if (!this.spotifyToken) {
        const token = await this.getSpotifyToken();
        if (!token) {
          return null;
        }
      }

      const query = encodeURIComponent(`${artist} ${title}`);
      const response = await axios.get(
        `https://api.spotify.com/v1/search?q=${query}&type=track&limit=1`,
        {
          headers: {
            'Authorization': `Bearer ${this.spotifyToken}`
          },
          timeout: 10000
        }
      );

      if (response.data.tracks?.items?.length > 0) {
        return response.data.tracks.items[0].external_urls.spotify;
      }

      return null;
    } catch (error) {
      if (error.response?.status === 401) {
        this.spotifyToken = null;
      }
      return null;
    }
  }

  async getSpotifyToken() {
    try {
      const clientId = process.env.SPOTIFY_CLIENT_ID;
      const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;

      if (!clientId || !clientSecret || 
          clientId === 'your_spotify_client_id' || 
          clientSecret === 'your_spotify_client_secret') {
        return null;
      }

      const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

      const response = await axios.post(
        'https://accounts.spotify.com/api/token',
        'grant_type=client_credentials',
        {
          headers: {
            'Authorization': `Basic ${credentials}`,
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          timeout: 10000
        }
      );

      this.spotifyToken = response.data.access_token;
      return this.spotifyToken;
    } catch (error) {
      this.spotifyToken = null;
      return null;
    }
  }
}

module.exports = new Fingerprinter();
