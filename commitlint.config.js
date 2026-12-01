/**
 * Commit message rules: Conventional Commits.
 *
 * Scopes are free-form so new features can name themselves, but the type
 * list is fixed by the conventional config.
 *
 * @type {import('@commitlint/types').UserConfig}
 */
export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'body-max-line-length': [1, 'always', 100],
  },
};
