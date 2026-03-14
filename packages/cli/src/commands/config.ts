import { Command } from 'commander';
import chalk from 'chalk';
import fs from 'fs/promises';
import path from 'path';

export const configCommand = new Command('config')
  .description('Manage configuration')
  .argument('[key]', 'Configuration key')
  .argument('[value]', 'Configuration value')
  .action(async (key, value) => {
    const configDir = path.join(process.env.HOME || '', '.config', 'memory-os');
    const configPath = path.join(configDir, 'user.json');
    
    try {
      // Ensure config directory exists
      await fs.mkdir(configDir, { recursive: true });
      
      // Load or create config
      let config: Record<string, any> = {};
      try {
        const content = await fs.readFile(configPath, 'utf-8');
        config = JSON.parse(content);
      } catch (error) {
        // Config doesn't exist, create default
        config = {
          theme: 'modern',
          language: 'zh-CN',
        };
      }
      
      if (!key) {
        // Show all config
        console.log(chalk.bold('\n⚙️  Current Configuration:\n'));
        Object.entries(config).forEach(([k, v]) => {
          console.log(chalk.cyan(`  ${k}: ${chalk.green(v)}`));
        });
        console.log();
      } else if (value === undefined) {
        // Get config value
        const val = config[key];
        if (val !== undefined) {
          console.log(chalk.green(val));
        } else {
          console.log(chalk.yellow(`Configuration key '${key}' not found.`));
        }
      } else {
        // Set config value
        config[key] = value;
        await fs.writeFile(configPath, JSON.stringify(config, null, 2), 'utf-8');
        console.log(chalk.green(`✓ Set ${chalk.cyan(key)} to ${chalk.green(value)}`));
      }
    } catch (error) {
      console.error(chalk.red('Error managing configuration:'), error);
      process.exit(1);
    }
  });
