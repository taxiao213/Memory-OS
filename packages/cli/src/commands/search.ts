import { Command } from 'commander';
import { MemoryManager, Memory } from '@memory-os/core';
import chalk from 'chalk';

export const searchCommand = new Command('search')
  .description('Search memories')
  .argument('<query>', 'Search query')
  .option('-t, --tags <tags>', 'Filter by tags', '')
  .option('--from <date>', 'Filter from date', '')
  .option('--to <date>', 'Filter to date', '')
  .action(async (query, options) => {
    try {
      const memoryManager = new MemoryManager(process.cwd());
      
      const filters: any = {};
      if (options.tags) {
        filters.tags = options.tags.split(',').map((t: string) => t.trim());
      }
      if (options.from) {
        filters.dateFrom = options.from;
      }
      if (options.to) {
        filters.dateTo = options.to;
      }
      
      const results = await memoryManager.search({
        query,
        filters,
      });
      
      if (results.length === 0) {
        console.log(chalk.yellow('No memories found matching your search.'));
        return;
      }
      
      console.log(chalk.bold(`\n🔍 Search Results (${results.length})\n`));
      
      results.forEach((memory: Memory, index: number) => {
        console.log(chalk.cyan(`${index + 1}. ${memory.title}`));
        console.log(chalk.dim(`   Date: ${memory.date}`));
        console.log(chalk.dim(`   Tags: ${memory.tags.join(', ') || 'none'}`));
        console.log(chalk.dim(`   Preview: ${memory.content.substring(0, 150)}...`));
        console.log();
      });
    } catch (error) {
      console.error(chalk.red('Error searching memories:'), error);
      process.exit(1);
    }
  });
