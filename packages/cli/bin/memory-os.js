#!/usr/bin/env node

import { program } from 'commander';
import { addCommand } from './commands/add.js';
import { listCommand } from './commands/list.js';
import { searchCommand } from './commands/search.js';
import { syncCommand } from './commands/sync.js';
import { configCommand } from './commands/config.js';
import { version } from '../package.json';

program
  .name('memory-os')
  .description('A CLI for managing your personal memory system')
  .version(version);

// Add commands
program.addCommand(addCommand);
program.addCommand(listCommand);
program.addCommand(searchCommand);
program.addCommand(syncCommand);
program.addCommand(configCommand);

// Handle unknown commands
program.on('command:*', () => {
  console.error('Invalid command: %s\nSee --help for a list of available commands.', program.args.join(' '));
  process.exit(1);
});

program.parse();
