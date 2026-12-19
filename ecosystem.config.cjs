// PM2 alternative to Docker:
//   npm ci && npm run build && pm2 start ecosystem.config.cjs && pm2 save
const path = require("node:path");

module.exports = {
  apps: [
    {
      name: "radio-site",
      cwd: path.join(__dirname, ".next/standalone"),
      script: "server.js",
      // Load secrets from the project's .env at start (Node >= 20).
      node_args: `--env-file=${path.join(__dirname, ".env")}`,
      // SQLite + in-memory rate limits assume a single process.
      instances: 1,
      exec_mode: "fork",
      max_memory_restart: "512M",
      env: { NODE_ENV: "production", PORT: "3000", HOSTNAME: "127.0.0.1" },
    },
  ],
};
