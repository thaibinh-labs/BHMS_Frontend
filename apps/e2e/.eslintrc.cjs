module.exports = {
  extends: 'plugin:playwright/recommended',
  rules: {
    // Live suites skip themselves, with a reason, when their dataset isn't configured.
    'playwright/no-skipped-test': ['warn', { allowConditional: true }],
  },
};
