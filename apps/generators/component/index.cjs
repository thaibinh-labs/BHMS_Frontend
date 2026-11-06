const path = require('path');
const fs = require('fs');
const prettier = require('prettier');

const appRoot = path.resolve(__dirname, '../..');

const features = fs
  .readdirSync(path.join(appRoot, 'src/features'), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

/**
 *
 * @type {import('plop').PlopGenerator}
 */
module.exports = {
  description: 'Component Generator',
  prompts: [
    {
      type: 'input',
      name: 'name',
      message: 'component name',
    },
    {
      type: 'list',
      name: 'feature',
      message: 'Which feature does this component belong to?',
      choices: ['components', ...features],
      when: () => features.length > 0,
    },
    {
      type: 'input',
      name: 'folder',
      message: 'folder in components',
      when: ({ feature }) => !feature || feature === 'components',
    },
  ],
  actions: (answers) => {
    const componentGeneratePath =
      !answers.feature || answers.feature === 'components'
        ? 'src/components/{{folder}}'
        : 'src/features/{{feature}}/components';

    return [
      ['index.ts', 'index.ts.hbs'],
      ['{{kebabCase name}}.tsx', 'component.tsx.hbs'],
      ['{{kebabCase name}}.stories.tsx', 'component.stories.tsx.hbs'],
    ].map(([filename, template]) => ({
      type: 'add',
      path: `${componentGeneratePath}/{{kebabCase name}}/${filename}`,
      templateFile: `generators/component/${template}`,
      transform: async (content) =>
        prettier.format(content, {
          ...(await prettier.resolveConfig(path.join(appRoot, '.prettierrc'))),
          filepath: filename,
        }),
    }));
  },
};
