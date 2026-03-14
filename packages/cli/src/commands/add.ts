import { Command } from 'commander';
import { MemoryManager } from '@memory-os/core';
import path from 'path';
import { fileURLToPath } from 'url';
import chalk from 'chalk';
import ora from 'ora';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const addCommand = new Command('add')
  .description('Add a new memory')
  .argument('<content>', 'Memory content')
  .option('-d, --date <date>', 'Memory date (YYYY-MM-DD)', new Date().toISOString().split('T')[0])
  .option('-t, --tags <tags>', 'Comma-separated tags', '')
  .option('-p, --project <project>', 'Project name', '')
  .option('--priority <priority>', 'Priority (low, medium, high)', 'medium')
  .option('--source <source>', 'AI source', '')
  .action(async (content, options) => {
    const spinner = ora('Adding memory...').start();
    
    try {
      const configPath = path.join(process.env.HOME || '', '.config', 'memory-os');
      const memoryManager = new MemoryManager(path.join(process.cwd(), 'memories'));
      
      const tags = options.tags ? options.tags.split(',').map((t: string) => t.trim()) : [];
      
      const memory = await memoryManager.create({
        date: options.date,
        title: content.split('\n')[0].substring(0, 100),
        content: content,
        tags,
        project: options.project || undefined,
        priority: options.priority as 'low' | 'medium' | 'high' | undefined,
        ai_source: options.source || undefined,
      });
      
      spinner.succeed(chalk.green('Memory added successfully!'));
      console.log(chalk.dim(`  ID: ${memory.id}`));
      console.log(chalk.dim(`  Date: ${memory.date}`));
      console.log(chalk.dim(`  Tags: ${memory.tags.join(', ') || 'none'}`));
    } catch (error) {
      spinner.fail(chalk.red('Failed to add memory'));
      console.error(error);
      process.exit(1);
    }
  });
