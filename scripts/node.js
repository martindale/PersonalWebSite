#!/usr/bin/env node
'use strict';

const path = require('path');

const projectRoot = path.join(__dirname, '..');

process.env.FABRIC_HUB_APP_ROOT = process.env.FABRIC_HUB_APP_ROOT || projectRoot;
process.env.FABRIC_HUB_USER_DATA = process.env.FABRIC_HUB_USER_DATA || projectRoot;
process.env.FABRIC_BITCOIN_ENABLE = process.env.FABRIC_BITCOIN_ENABLE || 'false';

if (!process.env.PORT) process.env.PORT = '3040';
if (!process.env.FABRIC_PORT) process.env.FABRIC_PORT = '18777';

const WebsiteService = require('../services/website.js');

async function main () {
  const hub = new WebsiteService();
  await hub.start();
  const link = hub.http && typeof hub.http.link === 'string'
    ? hub.http.link
    : `http://localhost:${hub.settings && hub.settings.http ? hub.settings.http.port : 3040}`;
  console.log('Hub (baseline) with portfolio UI at ' + link + '  (GET /health)');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
