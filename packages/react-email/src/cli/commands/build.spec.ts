import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { getNextConfigContents } from './build.js';

const loadNextConfig = (contents: string) => {
  const directory = fs.mkdtempSync(
    path.join(os.tmpdir(), 'build-next-config-'),
  );
  const configPath = path.join(directory, 'next.config.mjs');
  fs.writeFileSync(configPath, contents, 'utf8');
  try {
    const output = execFileSync(
      process.execPath,
      [
        '--input-type=module',
        '--eval',
        `import config from ${JSON.stringify(pathToFileURL(configPath).href)}; process.stdout.write(JSON.stringify(config));`,
      ],
      { encoding: 'utf8' },
    );
    return JSON.parse(output);
  } finally {
    fs.rmSync(directory, { recursive: true });
  }
};

test('keeps backslashes in the emails directory path', () => {
  const config = loadNextConfig(
    getNextConfigContents({
      emailsDirRelativePath: 'src\\emails',
      userProjectLocation: '/home/user/project',
      previewServerLocation: '/home/user/project/.react-email',
      rootDir: '/home/user/project',
    }),
  );

  expect(config.env.REACT_EMAIL_INTERNAL_EMAILS_DIR_RELATIVE_PATH).toBe(
    path.normalize('src\\emails'),
  );
  expect(config.env.REACT_EMAIL_INTERNAL_EMAILS_DIR_RELATIVE_PATH).not.toBe(
    'srcemails',
  );
});

test('keeps quotes in project paths', () => {
  const config = loadNextConfig(
    getNextConfigContents({
      emailsDirRelativePath: 'emails',
      userProjectLocation: "/home/bob/Bob's Projects/app",
      previewServerLocation: "/home/bob/Bob's Projects/app/.react-email",
      rootDir: "/home/bob/Bob's Projects",
      esbuildPluginsAbsolutePath: "/home/bob/Bob's Projects/app/plugins.ts",
    }),
  );

  expect(config.env.REACT_EMAIL_INTERNAL_USER_PROJECT_LOCATION).toBe(
    "/home/bob/Bob's Projects/app",
  );
  expect(config.env.REACT_EMAIL_INTERNAL_PREVIEW_SERVER_LOCATION).toBe(
    "/home/bob/Bob's Projects/app/.react-email",
  );
  expect(config.env.REACT_EMAIL_INTERNAL_EMAILS_DIR_ABSOLUTE_PATH).toBe(
    path.resolve("/home/bob/Bob's Projects/app", 'emails'),
  );
  expect(config.env.REACT_EMAIL_INTERNAL_ESBUILD_PLUGINS_PATH).toBe(
    "/home/bob/Bob's Projects/app/plugins.ts",
  );
  expect(config.outputFileTracingRoot).toBe("/home/bob/Bob's Projects");
});

test('converts Windows separators in absolute locations', () => {
  const config = loadNextConfig(
    getNextConfigContents({
      emailsDirRelativePath: 'emails',
      userProjectLocation: 'C:\\Users\\me\\app',
      previewServerLocation: 'C:\\Users\\me\\app\\.react-email',
      rootDir: 'C:/Users/me/app',
    }),
  );

  expect(config.env.REACT_EMAIL_INTERNAL_USER_PROJECT_LOCATION).toBe(
    'C:/Users/me/app',
  );
  expect(config.env.REACT_EMAIL_INTERNAL_PREVIEW_SERVER_LOCATION).toBe(
    'C:/Users/me/app/.react-email',
  );
});
