import { Command } from 'commander';
import { MemoryManager, Memory } from '@memory-os/core';
import chalk from 'chalk';

export const listCommand = new Command('list')
  .description('List memories')
  .option('-n, --number <number>', 'Number of memories to show', '10')
  .option('-t, --tags <tags>', 'Filter by tags (comma-separated)', '')
  .option('-p, --project <project>', 'Filter by project', '')
  .option('--from <date>', 'Filter from date (YYYY-MM-DD)', '')
  .option('--to <date>', 'Filter to date (YYYY-MM-DD)', '')
  .action(async (options) => {
    try {
      const memoryManager = new MemoryManager(process.cwd());
      
      const filters: any = {};
      if (options.tags) {
        filters.tags = options.tags.split(',').map((t: string) => t.trim());
      }
      if (options.project) {
        filters.project = options.project;
      }
      if (options.from) {
        filters.dateFrom = options.from;
      }
      if (options.to) {
        filters.dateTo = options.to;
      }
      
      const memories = await memoryManager.getAll(filters);
      const limit = parseInt(options.number, 10);
      const recent = memories.slice(0, limit);
      
      if (recent.length === 0) {
        console.log(chalk.yellow('No memories found.'));
        return;
      }
      
      console.log(chalk.bold(`\n📝 Recent Memories (${recent.length}/${memories.length})\n`));
      
      recent.forEach((memory: Memory, index: number) => {
        console.log(chalk.cyan(`${index + 1}. ${memory.title}`));
        console.log(chalk.dim(`   Date: ${memory.date}`));
        console.log(chalk.dim(`   Tags: ${memory.tags.join(', ') || 'none'}`));
        if (memory.project) {
          console.log(chalk.dim(`   Project: ${memory.project}`));
        }
        console.log();
      });
    } catch (error) {
      console.error(chalk.red('Error listing memories:'), error);
      process.exit(1);
    }
  });
