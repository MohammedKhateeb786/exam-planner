const { join } = require('path');

/**
 * Puppeteer config — store Chromium inside the project directory so Render's
 * build cache persists it between deploys (the default ~/.cache path is wiped).
 */
module.exports = {
  cacheDirectory: join(__dirname, '.cache', 'puppeteer'),
};
