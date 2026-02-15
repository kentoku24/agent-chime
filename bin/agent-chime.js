#!/usr/bin/env node
import { Command } from 'commander';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';

const program = new Command();

function expandHome(p) {
  if (!p) return p;
  if (p === '~') return os.homedir();
  if (p.startsWith('~/')) return path.join(os.homedir(), p.slice(2));
  return p;
}

function defaultConfigPath() {
  const xdg = process.env.XDG_CONFIG_HOME;
  const base = xdg ? xdg : path.join(os.homedir(), '.config');
  return path.join(base, 'agent-chime', 'config.json');
}

function defaultCacheDir() {
  const xdg = process.env.XDG_CACHE_HOME;
  const base = xdg ? xdg : path.join(os.homedir(), '.cache');
  return path.join(base, 'agent-chime', 'musicbox');
}

async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true });
}

async function readConfig(configPath) {
  const p = expandHome(configPath ?? defaultConfigPath());
  try {
    const raw = await fs.readFile(p, 'utf8');
    const cfg = JSON.parse(raw);
    return { path: p, cfg };
  } catch (e) {
    if (e && (e.code === 'ENOENT' || e.code === 'ENOTDIR')) {
      return {
        path: p,
        cfg: {
          version: 1,
          volume: 0.8,
          events: {},
          musicbox: {
            enabled: true,
            rateLimitMs: 1500,
            userAgent: 'agent-chime/0.x (+https://github.com/kentoku24/agent-chime)',
            cacheDir: defaultCacheDir()
          },
          run: {
            approvalRegex: []
          }
        }
      };
    }
    throw e;
  }
}

async function writeConfig(p, cfg) {
  const dir = path.dirname(p);
  await ensureDir(dir);
  await fs.writeFile(p, JSON.stringify(cfg, null, 2) + '\n', 'utf8');
}

function logVerbose(opts, ...args) {
  if (opts.verbose) console.error(...args);
}

function resolveMusicboxCachePath(cacheDir, id) {
  // Best-effort: accept exact file match id.ext under cacheDir
  // We avoid heavy glob deps; scan directory.
  const dir = expandHome(cacheDir);
  if (!existsSync(dir)) return null;
  // Synchronous small scan via fs.promises in caller.
  return dir;
}

async function pickCachedFile(cacheDir, id) {
  const dir = resolveMusicboxCachePath(cacheDir, id);
  if (!dir) return null;
  const entries = await fs.readdir(dir);
  const prefix = `${id}.`;
  const hit = entries.find((n) => n === id || n.startsWith(prefix));
  if (!hit) return null;
  return path.join(dir, hit);
}

async function resolveSoundRef(cfg, soundRef, opts) {
  const cacheDir = cfg?.musicbox?.cacheDir ?? defaultCacheDir();

  if (soundRef.startsWith('musicbox:')) {
    const id = soundRef.slice('musicbox:'.length);
    const p = await pickCachedFile(cacheDir, id);
    if (!p) throw new Error(`Cached file not found for ${soundRef} in ${expandHome(cacheDir)}`);
    logVerbose(opts, `[resolve] ${soundRef} -> ${p}`);
    return p;
  }

  const p = expandHome(soundRef);
  logVerbose(opts, `[resolve] ${soundRef} -> ${p}`);
  return p;
}

async function playFile(filePath, { volume, verbose }) {
  const afplay = '/usr/bin/afplay';
  if (!existsSync(afplay)) throw new Error('afplay not found (expected /usr/bin/afplay)');

  const args = [];
  if (typeof volume === 'number') {
    // afplay -v is 0..1
    args.push('-v', String(volume));
  }
  args.push(filePath);

  if (verbose) console.error(`[play] ${afplay} ${args.map((a) => JSON.stringify(a)).join(' ')}`);

  await new Promise((resolve, reject) => {
    const p = spawn(afplay, args, { stdio: 'inherit' });
    p.on('error', reject);
    p.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Playback failed (exit ${code})`));
    });
  });
}

program
  .name('agent-chime')
  .description('Custom chimes / sound cues for agent tools (Codex, Claude Code)')
  .option('--verbose', 'show detailed steps')
  .option('--quiet', 'minimal output (errors only)');

program
  .command('doctor')
  .description('Print environment diagnostics')
  .action(async () => {
    const opts = program.opts();
    const configPath = defaultConfigPath();
    const cacheDir = defaultCacheDir();
    const hasAfplay = existsSync('/usr/bin/afplay');

    const out = {
      os: `${process.platform} ${os.release()}`,
      node: process.version,
      playback: { backend: 'afplay', path: '/usr/bin/afplay', available: hasAfplay },
      paths: { config: configPath, cache: cacheDir }
    };

    if (opts.quiet) {
      process.stdout.write(hasAfplay ? '' : 'afplay missing\n');
      process.exit(hasAfplay ? 0 : 1);
    }

    console.log(JSON.stringify(out, null, 2));
  });

program
  .command('config')
  .description('Config helpers')
  .addCommand(
    new Command('path').description('Print config path').action(() => {
      console.log(defaultConfigPath());
    })
  )
  .addCommand(
    new Command('show').description('Show effective config').action(async () => {
      const opts = program.opts();
      const { path: p, cfg } = await readConfig(defaultConfigPath());
      logVerbose(opts, `[config] ${p}`);
      console.log(JSON.stringify({ configPath: p, config: cfg }, null, 2));
    })
  );

program
  .command('set')
  .description('Map an event to a sound')
  .requiredOption('--event <event>', 'event name')
  .requiredOption('--sound <soundRef>', 'sound reference (path or musicbox:<id>)')
  .action(async (cmd) => {
    const opts = program.opts();
    const { path: p, cfg } = await readConfig(defaultConfigPath());

    cfg.events = cfg.events ?? {};
    cfg.events[cmd.event] = { sound: cmd.sound };

    await writeConfig(p, cfg);

    if (!opts.quiet) {
      console.log(`set ${cmd.event} -> ${cmd.sound}`);
      logVerbose(opts, `[config] wrote ${p}`);
    }
  });

program
  .command('play')
  .description('Play a sound')
  .option('--event <event>', 'event name')
  .option('--sound <soundRef>', 'sound reference (path or musicbox:<id>)')
  .action(async (cmd) => {
    const opts = program.opts();
    const { cfg } = await readConfig(defaultConfigPath());

    let soundRef = cmd.sound;
    if (!soundRef && cmd.event) {
      const ev = cfg?.events?.[cmd.event];
      if (!ev?.sound) throw new Error(`No sound mapped for event: ${cmd.event}`);
      soundRef = ev.sound;
      logVerbose(opts, `[event] ${cmd.event} -> ${soundRef}`);
    }
    if (!soundRef) throw new Error('Provide --sound or --event');

    const filePath = await resolveSoundRef(cfg, soundRef, opts);
    const volume = typeof cfg?.volume === 'number' ? cfg.volume : undefined;
    await playFile(filePath, { volume, verbose: !!opts.verbose });
  });

program
  .command('clear-cache')
  .description('Remove cached downloads')
  .option('--all', 'delete all cached files')
  .option('--sound <id>', 'delete a single cached id (best-effort)')
  .option('--yes', 'do not prompt')
  .action(async (cmd) => {
    const opts = program.opts();
    const { cfg } = await readConfig(defaultConfigPath());
    const cacheDir = expandHome(cfg?.musicbox?.cacheDir ?? defaultCacheDir());

    if (!existsSync(cacheDir)) {
      if (!opts.quiet) console.log('cache empty');
      return;
    }

    if (!cmd.all && !cmd.sound) throw new Error('Provide --all or --sound <id>');

    if (cmd.all) {
      if (!opts.quiet) console.log(`delete cache: ${cacheDir}`);
      await fs.rm(cacheDir, { recursive: true, force: true });
      return;
    }

    const entries = await fs.readdir(cacheDir);
    const prefix = `${cmd.sound}.`;
    const targets = entries.filter((n) => n === cmd.sound || n.startsWith(prefix));

    if (targets.length === 0) {
      if (!opts.quiet) console.log('not found');
      return;
    }

    if (!opts.quiet) {
      console.log('delete:');
      for (const t of targets) console.log(`- ${path.join(cacheDir, t)}`);
    }

    for (const t of targets) {
      await fs.rm(path.join(cacheDir, t), { force: true });
    }
  });

program
  .command('uninstall')
  .description('Print exact steps to remove agent-chime')
  .action(() => {
    const cfg = defaultConfigPath();
    const cache = defaultCacheDir();
    console.log('To uninstall (npm):');
    console.log('  npm uninstall -g agent-chime');
    console.log('To remove config:');
    console.log(`  rm -f ${cfg}`);
    console.log('To remove cache:');
    console.log(`  rm -rf ${cache}`);
  });

program.parseAsync(process.argv).catch((err) => {
  const opts = program.opts?.() ?? {};
  const msg = opts.verbose ? (err?.stack || String(err)) : (err?.message || String(err));
  console.error(`agent-chime: ${msg}`);
  process.exit(1);
});
