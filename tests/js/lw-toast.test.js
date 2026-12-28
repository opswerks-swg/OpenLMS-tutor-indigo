/**
 * Tests for the course name limit of the theme toast (lw-toast.js).
 *
 * Run from the theme repo root, no dependencies:
 *   node tests/js/lw-toast.test.js
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SOURCE = path.join(
  __dirname, '..', '..', 'tutorindigo', 'templates', 'indigo', 'lms', 'static', 'js', 'lw-toast.js'
);

const window = {};
const document = { readyState: 'loading', addEventListener() {} };
vm.runInContext(fs.readFileSync(SOURCE, 'utf8'), vm.createContext({ window, document }));
const { shortName } = window.lwToast;

// [name, course name, expected]
const cases = [
  ['A short name is unchanged', 'Python Fundamentals', 'Python Fundamentals'],
  ['A name at the limit is unchanged', 'a'.repeat(40), 'a'.repeat(40)],
  ['A longer name is cut and ends with an ellipsis', 'a'.repeat(41), `${'a'.repeat(40)}\u2026`],
  ['No space is left before the ellipsis', `${'a'.repeat(39)} bcd`, `${'a'.repeat(39)}\u2026`],
  ['An emoji at the limit is not split', `${'a'.repeat(39)}\u{1F600}bc`, `${'a'.repeat(39)}\u{1F600}\u2026`],
  ['A missing name is empty', null, ''],
];

let failed = 0;
cases.forEach(([name, input, expected]) => {
  try {
    assert.strictEqual(shortName(input), expected);
    console.log(`  ok   ${name}`);
  } catch (error) {
    failed += 1;
    console.log(`  FAIL ${name}\n       ${error && error.message}`);
  }
});

console.log(`\n${cases.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
