import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from 'src/app.module';
import { Role } from 'src/modules/user/types/user.enums';
import { UserService } from 'src/modules/user/user.service';

/**
 * Sets the role of a user, e.g. to make the first admin after registering:
 *
 *   npm run set-role -- <username> <admin|user>
 */
function parseArgs(args: string[]): { username: string; role: Role } {
  const roles: string[] = Object.values(Role);
  const [username, role] = args;

  if (args.length !== 2 || !roles.includes(role)) {
    throw new Error(`Usage: npm run set-role -- <username> <${roles.join('|')}>`);
  }
  return { username: username.toLowerCase(), role: role as Role };
}

async function bootstrap() {
  const { username, role } = parseArgs(process.argv.slice(2));
  const logger = new Logger('SetRole');

  const app = await NestFactory.createApplicationContext(AppModule);
  await app.init();

  try {
    const userService = app.get(UserService);
    const user = await userService.findByUsername(username);

    if (user) {
      await userService.setRole(user.id, role);
      logger.log(`${username} is now ${role === Role.admin ? 'an admin' : 'a user'}.`);
    } else {
      logger.error(`No user has the username ${username}.`);
      process.exitCode = 1;
    }
  } catch (error) {
    logger.error('Setting the role failed', error);
    process.exitCode = 1;
  } finally {
    await app.close();
  }
}

bootstrap();
