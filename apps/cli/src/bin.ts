#!/usr/bin/env node
import { runCli } from './cli.js';

const res = await runCli(process.argv.slice(2));
if (res.stdout) process.stdout.write(res.stdout + '\n');
if (res.stderr) process.stderr.write(res.stderr + '\n');
process.exit(res.exitCode);
