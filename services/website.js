'use strict';

const path = require('path');
const express = require('express');
const merge = require('lodash.merge');
const Hub = require('@fabric/hub');

const projectRoot = path.join(__dirname, '..');

const DEFAULT_HTTP_PORT = 3040;
const DEFAULT_FABRIC_P2P_PORT = 18777;

/**
 * Serves /components/... from the project `components` tree while the Hub HTTP
 * static root is `assets/` (see FABRIC_HUB_APP_ROOT in scripts/node.js).
 */
function createServeComponents () {
  const componentsPath = path.join(projectRoot, 'components');
  const handler = express.static(componentsPath, {
    index: false,
    fallthrough: true,
    dotfiles: 'ignore',
    maxAge: 0
  });
  return (req, res, next) => {
    if (!req.path) {
      return next();
    }
    if (req.path !== '/components' && !req.path.startsWith('/components/')) {
      return next();
    }
    const previousUrl = req.url;
    const subPath = req.path === '/components' || req.path === '/components/'
      ? '/'
      : req.path.replace(/^\/components\/?/, '/');
    const query = previousUrl && previousUrl.indexOf('?') >= 0
      ? previousUrl.slice(previousUrl.indexOf('?'))
      : '';
    const normalized = (subPath.startsWith('/') ? subPath : '/' + subPath) + query;
    req.url = normalized;
    return handler(req, res, (err) => {
      req.url = previousUrl;
      if (err) {
        return next(err);
      }
      return next();
    });
  };
}

class WebsiteService extends Hub {
  /**
   * Hub baseline with the portfolio and calculator served from this repo
   * (`assets/`, `components/`). Requires FABRIC_HUB_APP_ROOT to point at the
   * project root so the embedded HTTPServer static tree matches that layout.
   * @param {Object} [options] Merged on top of portfolio-safe defaults
   * (e.g. Bitcoin and optional peering/payjoin off for a static UI).
   */
  constructor (options = {}) {
    const httpPortRaw = Number.parseInt(
      String(process.env.PORT || process.env.FABRIC_HUB_PORT || String(DEFAULT_HTTP_PORT)),
      10
    );
    const httpPort = Number.isInteger(httpPortRaw) && httpPortRaw > 0 && httpPortRaw < 65536
      ? httpPortRaw
      : DEFAULT_HTTP_PORT;

    const p2pPortRaw = Number.parseInt(String(process.env.FABRIC_PORT || String(DEFAULT_FABRIC_P2P_PORT)), 10);
    const p2pPort = Number.isInteger(p2pPortRaw) && p2pPortRaw > 0 && p2pPortRaw < 65536
      ? p2pPortRaw
      : DEFAULT_FABRIC_P2P_PORT;

    const base = {
      title: 'CrazyWorld',
      alias: 'psite',
      port: p2pPort,
      bitcoin: { enable: false },
      peering: { enable: false },
      payjoin: { enable: false },
      distributed: { enable: false },
      challenge: { enable: false },
      email: { enable: false },
      peers: [],
      http: {
        hostname: process.env.FABRIC_HUB_HOSTNAME || 'localhost',
        interface: process.env.FABRIC_HUB_INTERFACE || '0.0.0.0',
        port: httpPort
      }
    };
    const settings = merge(base, options);
    super(settings);

    this.http.express.use(createServeComponents());
    this.http._addRoute('get', '/health', (req, res) => {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ ok: true, service: 'psite', hub: true }));
    });
  }
}

module.exports = WebsiteService;
